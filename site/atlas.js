/* Where does visualization live? — interactive atlas (v3).
   Positions, routes and evidence are precomputed in data/atlas-data.js (see build/). Nothing here
   moves a node: zoom and pan change the view, filters fade, selection highlights.
   Every figure shown is computed from the data at load; record text is inserted with textContent only. */
(() => {
"use strict";
const D = window.ATLAS_DATA;
const INK = "#1E1A16", PAPER = "#E5E2D9", PAPER2 = "#F2EFE7", VERM = "#E2431B", VERM_T = "#F0A386", SLATE = "#34334A";
const WW = D.world.w, WH = D.world.h;
const MINPX = 12;                                  // no reading text below this on screen

// ------------------------------------------------------------------ data indexes
const nodes = D.nodes, links = D.links;
const byId = new Map(nodes.map(n => [n.id, n]));
const jobsN = nodes.filter(n => n.kind === "job"), skillsN = nodes.filter(n => n.kind === "skill");
const linksOf = d3.group(links, l => l.s), linksTo = d3.group(links, l => l.t);
const HELD = Object.fromEntries(D.held.map(h => [h.id, h]));
const REC = id => D.jobs[id] || HELD[id];
const neighbours = new Map();
for (const j of jobsN) {
  const m = new Map();
  for (const l of linksOf.get(j.id) || []) for (const l2 of linksTo.get(l.t)) if (l2.s !== j.id) { if (!m.has(l2.s)) m.set(l2.s, []); m.get(l2.s).push(l.t); }
  neighbours.set(j.id, m);
}
const famLabel = c => (D.families[c] || {}).label || c;
const cityName = c => c === "NYC" ? "New York" : c;
const EVL = { "full text": "Full text", "recorded": "Recorded list", "recorded excerpt": "Recorded excerpt", "recorded (preferred)": "Recorded · preferred" };
const VSHORT = { verified_open_at_capture: "verified open at capture", verified_open: "verified open at the Phase-4 check", served_unconfirmed: "open status unconfirmed", prior_phase: "carried over, not re-verified", snippet_only: "search snippet only" };
const verified = id => ["verified_open_at_capture", "verified_open"].includes(REC(id).verification);
const short = (s, n) => s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
const strata = r => r.city === "Budapest" ? "Budapest · private employer" : r.stratum === "government" ? "New York · city agency" : "New York · private employer";
const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const word = n => n < 20 ? WORDS[n] : TENS[Math.floor(n / 10)] + (n % 10 ? "-" + WORDS[n % 10] : "");
const cap = s => s[0].toUpperCase() + s.slice(1);

// ------------------------------------------------------------------ figures (all computed, none typed in)
const jobsWith = ids => new Set(links.filter(l => ids.includes(l.t)).map(l => l.s));
const ST = (() => {
  const J = jobsN.map(n => REC(n.id));
  const knot = jobsWith(["s:powerbi", "s:tableau", "s:p_dash"]), arm = jobsWith(["s:gis", "s:p_spatial", "s:p_maps"]);
  const crown = jobsN.filter(n => n.deg >= 9);
  return { jobs: J.length, core: J.filter(r => r.level === "CORE").length, related: J.filter(r => r.level === "RELATED").length,
    nyc: J.filter(r => r.city === "NYC").length, gov: J.filter(r => r.stratum === "government").length, bud: J.filter(r => r.city === "Budapest").length,
    text: links.filter(l => l.ev === "text").length, rec: links.filter(l => l.ev !== "text").length, skills: skillsN.length, held: D.held.length,
    knot: knot.size, knotBud: [...knot].filter(i => REC(i).city === "Budapest").length,
    arm: arm.size, armGov: [...arm].filter(i => REC(i).stratum === "government").length,
    crown: crown.length, crownMin: d3.min(crown, n => n.deg), crownMax: d3.max(crown, n => n.deg),
    crownText: crown.every(n => (linksOf.get(n.id) || []).every(l => l.ev === "text")),
    crownNYT: crown.every(n => /New York Times/.test(REC(n.id).employer)),
    budText: links.filter(l => REC(l.s).city === "Budapest" && l.ev === "text").length,
    nycPreserved: J.filter(r => r.city === "NYC" && r.source.kind === "preserved").length,
    needsHuman: [...Object.values(D.jobs), ...D.held].filter(r => r.audit && (r.audit.changed || r.audit.borderline)) };
})();

// ------------------------------------------------------------------ geometry
const RU = 13;                                                       // uniform posting radius (world units)
const jrDoc = n => (5 + 4.6 * Math.sqrt(n.deg)) * 1.45;              // size by documented skills (documentation, not demand)
const sr = n => (2.6 + 1.9 * Math.sqrt(n.df)) * 1.27;
const ALLF = { city: "all", levels: ["CORE", "RELATED"], fams: Object.keys(D.families) };
const state = { city: "all", levels: new Set(ALLF.levels), fams: new Set(ALLF.fams), size: "uniform", selected: null, hover: null, t: d3.zoomIdentity, k0: 1 };
const jr = n => state.size === "uniform" ? RU : (n.deg ? jrDoc(n) : 7.25);
const filtered = () => state.city !== "all" || state.levels.size < 2 || state.fams.size < ALLF.fams.length;

// ------------------------------------------------------------------ DOM
const svg = d3.select("#map"), defs = d3.select("#defs"), world = d3.select("#world");
const gStr = d3.select("#strands"), gPoster = d3.select("#poster"), gGly = d3.select("#glyphs"), gLab = d3.select("#labels");
const $ = s => document.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
let BAR = 50, stageW = innerWidth, stageH = innerHeight - BAR;
function measureBar() { BAR = $("#bar").offsetHeight; document.documentElement.style.setProperty("--bar", BAR + "px"); stageW = innerWidth; stageH = innerHeight - BAR; }

{ const c = document.createElement("canvas"); c.width = c.height = 220; const x = c.getContext("2d"), im = x.createImageData(220, 220);
  let s = 7; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = 0; i < im.data.length; i += 4) { const v = 150 + rnd() * 105; im.data[i] = v; im.data[i + 1] = v * .97; im.data[i + 2] = v * .92; im.data[i + 3] = rnd() * 34; }
  x.putImageData(im, 0, 0); $("#grain").style.backgroundImage = `url(${c.toDataURL()})`; }
const hatch = (id, col) => { const p = defs.append("pattern").attr("id", id).attr("patternUnits", "userSpaceOnUse").attr("width", 3.2).attr("height", 3.2).attr("patternTransform", "rotate(45)");
  p.append("rect").attr("width", 3.2).attr("height", 3.2).attr("fill", PAPER2); p.append("rect").attr("width", 1.5).attr("height", 3.2).attr("fill", col); };
hatch("hC", VERM); hatch("hR", VERM_T);

// ------------------------------------------------------------------ strands (world space, non-scaling strokes)
links.forEach((l, i) => {
  const a = l.route[0], b = l.route[l.route.length - 1];
  const g = defs.append("linearGradient").attr("id", "g" + i).attr("gradientUnits", "userSpaceOnUse").attr("x1", a[0]).attr("y1", a[1]).attr("x2", b[0]).attr("y2", b[1]);
  g.append("stop").attr("offset", 0).attr("stop-color", VERM); g.append("stop").attr("offset", .45).attr("stop-color", "#7A3A26"); g.append("stop").attr("offset", 1).attr("stop-color", SLATE);
  l.i = i;
});
const polyline = pts => "M" + pts.map(p => p[0] + "," + p[1]).join("L");
const strandSel = gStr.selectAll("g.strand").data(links).join("g")
  .attr("class", l => "strand " + (l.ev === "text" ? "txt" : l.ev === "preferred" ? "rec pref" : "rec"))
  .attr("data-job", l => l.s).attr("data-skill", l => l.t).attr("data-evidence", l => l.ev);
strandSel.filter(l => l.ev === "text").each(function (l) {
  const n = l.route.length - 1, cut = [0, Math.round(n * .25), Math.round(n * .5), Math.round(n * .75), n];
  for (let s = 0; s < 4; s++) d3.select(this).append("path").attr("class", "seg s" + s).attr("d", polyline(l.route.slice(cut[s], cut[s + 1] + 1))).attr("stroke", `url(#g${l.i})`);
});
strandSel.filter(l => l.ev !== "text").append("path").attr("d", l => polyline(l.route)).attr("stroke", l => `url(#g${l.i})`);

// ------------------------------------------------------------------ glyphs (screen space; grow with √zoom)
const arc = d3.arc();
const glyphSel = gGly.selectAll("g.node").data(nodes, n => n.id).join("g")
  .attr("class", n => "node " + n.kind).attr("data-id", n => n.id).attr("tabindex", 0).attr("role", "button")
  .attr("aria-label", n => n.kind === "job" ? `${REC(n.id).title}, ${REC(n.id).employer}, ${cityName(REC(n.id).city)}, ${REC(n.id).level === "CORE" ? "core" : "related"} inclusion` : `Skill: ${n.label}, documented in ${n.df} postings`);
function drawGlyphs() {
  glyphSel.selectAll("*").remove();
  glyphSel.filter(n => n.kind === "job").each(function (n) {
    const g = d3.select(this), r = jr(n), R = REC(n.id), col = R.level === "CORE" ? VERM : VERM_T;
    g.append("circle").attr("class", "hit").attr("r", r + 7).attr("fill", "transparent");
    g.append("circle").attr("class", "sel").attr("r", r + 6);
    g.append("circle").attr("r", r + 3.6).attr("fill", PAPER);
    g.append("circle").attr("r", r + 2.6).attr("fill", "#F8F5EE");
    const ls = (linksOf.get(n.id) || []).map(l => { const p = l.route[Math.min(3, l.route.length - 1)]; return { l, th: Math.atan2(p[1] - n.y, p[0] - n.x) }; }).sort((a, b) => a.th - b.th);
    const k = ls.length;
    if (!k) g.append("circle").attr("r", r).attr("fill", col);
    else {
      const step = 2 * Math.PI / k; let sx = 0, sy = 0;
      ls.forEach((o, i) => { const off = o.th - i * step; sx += Math.cos(off); sy += Math.sin(off); });
      const base = Math.atan2(sy, sx), gap = k > 1 ? Math.min(.16, step * .12) : 0;
      ls.forEach((o, i) => { const c = base + i * step + Math.PI / 2;
        g.append("path").attr("d", arc({ innerRadius: r * .34, outerRadius: r, startAngle: c - step / 2 + gap / 2, endAngle: c + step / 2 - gap / 2, cornerRadius: .8 }))
          .attr("fill", o.l.ev === "text" ? col : `url(#${R.level === "CORE" ? "hC" : "hR"})`).attr("stroke", o.l.ev === "text" ? "none" : col).attr("stroke-width", .6); });
    }
    g.append("circle").attr("r", r + 1.6).attr("fill", "none").attr("stroke", col).attr("stroke-width", 1).attr("stroke-dasharray", verified(n.id) ? null : "2 2");
    if (R.city === "Budapest") g.append("circle").attr("r", Math.max(2, r * .26)).attr("fill", INK);
    else if (R.stratum === "government") g.append("circle").attr("r", Math.max(1.6, r * .2)).attr("fill", "none").attr("stroke", INK).attr("stroke-width", .8);
  });
  glyphSel.filter(n => n.kind === "skill").each(function (n) {
    const g = d3.select(this), r = sr(n);
    g.append("circle").attr("class", "hit").attr("r", r + 8).attr("fill", "transparent");
    g.append("circle").attr("class", "sel").attr("r", r + 7.5);
    g.append("circle").attr("r", r + 4.5).attr("fill", PAPER).attr("fill-opacity", .9);
    g.append("circle").attr("r", r).attr("fill", PAPER2).attr("stroke", INK).attr("stroke-width", .7);
    g.append("circle").attr("r", 1.25).attr("fill", INK);
    // one tick per citing posting (full text first); each tick belongs to its posting so filters can dim it
    const ls = linksTo.get(n.id).slice().sort((a, b) => (a.ev === "text" ? 0 : 1) - (b.ev === "text" ? 0 : 1) || a.s.localeCompare(b.s));
    ls.forEach((l, i) => { const th = -Math.PI / 2 + i / ls.length * 2 * Math.PI, full = l.ev === "text", r1 = r + .9, r2 = r + (full ? 4.2 : 3.4);
      g.append("line").attr("class", "tick").attr("data-job", l.s).attr("x1", r1 * Math.cos(th)).attr("y1", r1 * Math.sin(th)).attr("x2", r2 * Math.cos(th)).attr("y2", r2 * Math.sin(th))
        .attr("stroke", INK).attr("stroke-width", full ? .85 : .6).attr("stroke-opacity", full ? .95 : .55).attr("stroke-dasharray", full ? null : ".7 .7"); });
  });
  glyphSel.sort((a, b) => (a.kind === b.kind ? (a.kind === "job" ? (b.deg - a.deg) : 0) : a.kind === "job" ? -1 : 1));
  if (state.active) dimTicks();
}
drawGlyphs();

// ------------------------------------------------------------------ poster layer (world space). Text groups keep a minimum on-screen size.
const notes = [];                                 // {g, ax, ay, fs}: scaled about (ax, ay) so text never drops below MINPX
const NOTE = (ax, ay, fs, fade) => { const g = gPoster.append("g").attr("class", "pnote" + (fade ? " fades" : "")); notes.push({ g, ax, ay, fs }); return g; };
// the zoom scale at which every visible text in a note group reaches its floor (12 px; 11 px for small capitals)
const noteReq = g => { let r = 0; g.selectAll("text, tspan").each(function () { if (this.closest(".compact .sent") || (this.classList && this.classList.contains("sent") && gPoster.classed("compact"))) return;
  const fs = parseFloat(this.getAttribute("font-size")); if (!fs) return; const caps = /^[^a-z]*$/.test(this.textContent); r = Math.max(r, (caps ? 11.2 : 12.1) / fs); }); return r; };
const ptxt = (g, x, y, t, o = {}) => g.append("text").attr("class", o.six ? "six" : "sp").attr("x", x).attr("y", y).attr("font-size", o.fs || 12)
  .attr("font-style", o.it ? "italic" : null).attr("font-weight", o.w || null).attr("text-anchor", o.a || "start").attr("fill", o.c || INK)
  .attr("letter-spacing", o.ls || null).text(t);
const T = gPoster.append("g").attr("class", "title");
ptxt(T, 1862, 190, "Where does", { six: 1, fs: 172, a: "end" });
ptxt(T, 1862, 350, "visualization live?", { six: 1, fs: 172, a: "end" });
const dek = NOTE(1862, 400, 21, false);
ptxt(dek, 1862, 400, `${cap(word(ST.jobs))} job postings in Budapest and New York,`, { fs: 21, it: 1, a: "end" });
ptxt(dek, 1862, 427, "joined only by the visualization skills documented for each.", { fs: 21, it: 1, a: "end" });
ptxt(dek, 1862, 466, "Postings that document similar skills sit together.", { fs: 15, a: "end", c: "#3A332C" }).classed("sent", true);
ptxt(dek, 1862, 486, "Nothing is placed by city, employer or family.", { fs: 15, a: "end", c: "#3A332C" }).classed("sent", true);
const head = (g, x, y, t, a) => ptxt(g, x, y, t.toUpperCase(), { fs: 13.5, w: 500, ls: 1.8, a, c: VERM });
const line = (g, x, y, t, a) => ptxt(g, x, y, t, { fs: 15, it: 1, a }).classed("sent", true);
const nKnot = NOTE(470, 700, 15, true), nThreads = NOTE(70, 470, 15, true), nCrown = NOTE(1010, 48, 15, true), nLone = NOTE(84, 66, 14, true), nArm = NOTE(0, 0, 15, true);
function writeNotes() {
  const W = "", WS = filtered() ? " · whole sample" : "";
  for (const n of [nKnot, nThreads, nCrown, nLone]) n.selectAll("*").remove();
  head(nKnot, 470, 700, "The dashboard knot" + WS, "end");
  line(nKnot, 470, 720, `${W}${ST.knot} postings document Power BI, Tableau`, "end");
  line(nKnot, 470, 739, `or dashboard work, including all ${word(ST.knotBud)} from Budapest.`, "end");
  head(nThreads, 70, 470, "Dotted threads");
  line(nThreads, 70, 490, "A skill known only from a recorded skill list,");
  line(nThreads, 70, 509, "not from preserved full text. Every Budapest");
  line(nThreads, 70, 528, "posting is attached to the network this way.");
  head(nCrown, 1010, 48, "The newsroom crown" + WS);
  line(nCrown, 1010, 68, `${W}${cap(word(ST.crown))} New York Times graphics roles have`);
  line(nCrown, 1010, 87, `the most documented skills (${ST.crownMin}–${ST.crownMax}${ST.crownText ? ", all from full text" : ""}).`);
  const lone = jobsN.find(n => n.lone);
  if (lone) { ptxt(nLone, 84, 66, "One posting documents no visualization skill:", { fs: 14, it: 1 });
    ptxt(nLone, 84, 84, short(REC(lone.id).title, 54) + ",", { fs: 14 }).classed("sent", true);
    ptxt(nLone, 84, 102, REC(lone.id).employer + ". Unconnected here.", { fs: 14 }).classed("sent", true); }
  nArm.selectAll("*").remove();
  const arm = jobsN.filter(n => n.x > 780 && n.y > 600).sort((a, b) => a.x - b.x);
  const lowY = d3.max(arm, n => n.y + jrDoc(n)) + 26, xa = arm[0].x - 40, xb = arm[arm.length - 1].x + 20;
  const nA = notes.find(o => o.g === nArm); nA.ax = xa; nA.ay = lowY;
  nArm.append("path").attr("id", "armpath").attr("fill", "none").attr("d", d3.line().curve(d3.curveNatural)([[xa, lowY - 10], [(xa + xb) / 2, lowY + 8], [xb, lowY - 2]]));
  const tp = nArm.append("text").attr("class", "sp").attr("font-size", 15).attr("fill", INK).append("textPath").attr("href", "#armpath").attr("startOffset", "11%");
  tp.append("tspan").attr("font-size", 13.5).attr("font-weight", 500).attr("letter-spacing", 1.8).attr("fill", VERM).text(`THE SPATIAL ARM${WS.toUpperCase()}   `);
  tp.append("tspan").attr("class", "sent").attr("font-style", "italic").text(`${ST.armGov} of ${ST.arm} postings documenting GIS, maps or spatial analysis are NYC agencies`);
}
writeNotes();

// territories: named for where they sit (the layout uses no categories)
const TERR = [
  { id: "knot", name: "The dashboard knot", m: jobsN.filter(n => n.x < 780 && n.y > 600), side: "left" },
  { id: "crown", name: "The newsroom crown", m: jobsN.filter(n => n.y < 330 && n.x > 600), side: "top" },
  { id: "arm", name: "The spatial arm", m: jobsN.filter(n => n.x > 780 && n.y > 600), side: "bottom" },
  { id: "threads", name: "Dotted threads", m: jobsN.filter(n => !n.lone && n.x < 600 && n.y < 450 && (linksOf.get(n.id) || []).every(l => l.ev !== "text")), side: "left" }];

// ------------------------------------------------------------------ zoom
const zoom = d3.zoom().on("zoom", e => { state.t = e.transform; render(); });
svg.call(zoom).on("dblclick.zoom", null);
// at overview the legend and sample note sit in a band above the bar; the composition is fitted above it
const band = () => innerWidth >= 1150 ? 66 : 0;
function fitTransform() { const h = stageH - band(), k = Math.min(stageW / WW, h / WH); return d3.zoomIdentity.translate((stageW - WW * k) / 2, (h - WH * k) / 2).scale(k); }
function setExtent() { state.k0 = Math.min(stageW / WW, (stageH - band()) / WH); zoom.scaleExtent([state.k0 * .8, state.k0 * 10]).translateExtent([[-WW * .35, -WH * .35], [WW * 1.35, WH * 1.35]]); }
const Z = () => state.t.k / state.k0;
const sx = n => state.t.applyX(n.x), sy = n => state.t.applyY(n.y);
const gScale = () => Math.sqrt(state.t.k * state.k0);
const screenR = n => (n.kind === "job" ? jr(n) + 3.6 : sr(n) + 4.5) * gScale();
const overview = () => Z() < 1.3;

let raf = 0;
function render() {
  const t = state.t, z = Z(), g = gScale();
  world.attr("transform", t);
  glyphSel.attr("transform", n => `translate(${t.applyX(n.x)},${t.applyY(n.y)}) scale(${g})`);
  // hit areas never smaller than 16 px on screen
  glyphSel.select(".hit").attr("r", n => Math.max((n.kind === "job" ? jr(n) + 7 : sr(n) + 8), 16 / g));
  const sw = Math.min(1.5, Math.pow(t.k * state.k0, .25));
  gStr.selectAll(".s0").attr("stroke-width", 2.1 * sw); gStr.selectAll(".s1").attr("stroke-width", 1.55 * sw);
  gStr.selectAll(".s2").attr("stroke-width", 1.05 * sw); gStr.selectAll(".s3").attr("stroke-width", .62 * sw);
  gStr.selectAll(".rec path").attr("stroke-width", 1.3 * sw).attr("stroke-dasharray", l => `0.01 ${(l.ev === "preferred" ? 7 : 3.4) * sw}`);
  // narrow screens: keep the notes' headings, drop their sentences (they remain in the key) rather than shrink them
  gPoster.classed("compact", 12.1 / (15 * t.k) > 1.3);
  for (const o of notes) { const s = Math.max(1, noteReq(o.g) / t.k); o.g.attr("transform", s > 1.0001 ? `translate(${o.ax},${o.ay}) scale(${s}) translate(${-o.ax},${-o.ay})` : null); }
  const fade = (a, b) => Math.max(0, Math.min(1, 1 - (z - a) / (b - a)));
  const pn = fade(1.25, 1.55), pt = fade(1.6, 2.1);
  gPoster.selectAll(".fades").attr("opacity", pn).attr("display", pn ? null : "none");
  T.attr("opacity", pt).attr("display", pt ? null : "none"); dek.attr("opacity", pt).attr("display", pt ? null : "none");
  overlays();
  locatorUpdate();
  if (!raf) raf = requestAnimationFrame(() => { raf = 0; placeLabels(); });
}

// ------------------------------------------------------------------ overlays: legend + sample note at overview, context note when filtered
function overlays() {
  const wide = innerWidth >= 1150, ov = overview(), ins = !$("#inspector").hidden, key = !$("#key").hidden;
  $("#legend").hidden = !(wide && ov && !ins && !key && !filtered());
  $("#about").hidden = !(wide && ov && !key && !filtered());
  $("#context").hidden = !filtered() || key;
}

// ------------------------------------------------------------------ filters & focus
const activeDf = sid => (linksTo.get(sid) || []).filter(l => state.active.has(l.s)).length;
function isActiveJob(n) { const r = REC(n.id); return (state.city === "all" || r.city === state.city) && state.levels.has(r.level) && state.fams.has(r.family); }
function dimTicks() { gGly.selectAll("line.tick").classed("dim", function () { return !state.active.has(this.dataset.job); }); }
function applyFilters() {
  const act = new Set(jobsN.filter(isActiveJob).map(n => n.id));
  for (const s of skillsN) if ((linksTo.get(s.id) || []).some(l => act.has(l.s))) act.add(s.id);
  state.active = act;
  glyphSel.classed("off", n => !act.has(n.id));
  strandSel.classed("off", l => !act.has(l.s));
  dimTicks();
  const nj = jobsN.filter(n => act.has(n.id)).length;
  const st = $("#status"); st.textContent = "";
  st.append(el("b", null, `${nj} of ${ST.jobs}`), " postings shown", document.createElement("br"),
    filtered() ? "skill figures count these" : "proposals · none human-validated");
  writeContext(nj); writeNotes(); render(); setFocus(); locatorDraw();
  if (state.selected && byId.get(state.selected) && byId.get(state.selected).kind === "skill") select(state.selected, { keepView: true });
}
function writeContext(nj) {
  const c = $("#context"); c.textContent = "";
  if (!filtered()) return;
  const parts = [];
  if (state.city !== "all") parts.push(cityName(state.city) + " only");
  if (state.levels.size < 2) parts.push([...state.levels][0] === "CORE" ? "core inclusions" : "related inclusions");
  if (state.fams.size < ALLF.fams.length) parts.push(state.fams.size ? "families " + [...state.fams].join(", ") : "no family selected");
  const act = jobsN.filter(n => state.active.has(n.id)), ml = links.filter(l => state.active.has(l.s)), mt = ml.filter(l => l.ev === "text").length;
  const c1 = el("div", "c1"), c2 = el("div", "c2");
  c1.append(el("div", "eyebrow", parts.join(" · ")), el("div", "big", `${nj} of ${ST.jobs} postings shown`));
  c2.append(el("p", null, `Tall figures beside skills count these ${nj}; the whole-sample figure follows in small type. Positions never change. Links shown: ${ml.length} — ${mt} from preserved full text, ${ml.length - mt} from recorded lists.`));
  if (act.length && act.every(n => REC(n.id).city === "Budapest")) c2.append(el("p", "warn", "No Budapest description was preserved: every Budapest link comes from a recorded skill list. Fewer or weaker links reflect documentation, not what employers ask for."));
  else if (state.city === "NYC") c2.append(el("p", "warn", `${ST.nycPreserved} of the ${ST.nyc} New York postings have a preserved description; Budapest has none. Differences between the cities are not differences in demand.`));
  c.append(c1, c2);
}
function setFocus() {
  const f = state.hover || (state.selected && byId.has(state.selected) ? state.selected : null);
  svg.classed("focus", !!f);
  const on = new Set(), near = new Set(), son = new Set();
  if (f) {
    on.add(f); const n = byId.get(f);
    if (n.kind === "job") { for (const l of linksOf.get(f) || []) { on.add(l.t); son.add(l.i); } for (const o of neighbours.get(f).keys()) near.add(o); }
    else for (const l of linksTo.get(f) || []) { on.add(l.s); son.add(l.i); }
  }
  glyphSel.classed("on", n => on.has(n.id)).classed("near", n => near.has(n.id) && !on.has(n.id)).classed("selected", n => n.id === state.selected);
  strandSel.classed("on", l => son.has(l.i));
  placeLabels();
}

// ------------------------------------------------------------------ labels: semantic zoom, collision-checked, screen space
const ctx = document.createElement("canvas").getContext("2d"), wcache = new Map();
const mt = (txt, font) => { const k = font + "|" + txt; if (!wcache.has(k)) { ctx.font = font; const m = ctx.measureText(txt); wcache.set(k, { w: m.width, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent }); } return wcache.get(k); };
function uiRects() {
  const r = [];
  for (const s of ["#inspector", "#key", "#locator", "#results", "#legend", "#about", "#context", "#tip"]) { const e = $(s); if (e && !e.hidden) { const b = e.getBoundingClientRect(); if (b.width) r.push({ x0: b.left - 8, x1: b.right + 8, y0: b.top - 8, y1: b.bottom + 8 }); } }
  gPoster.selectAll(".pnote, .title").each(function () { if (this.getAttribute("display") === "none") return;
    d3.select(this).selectAll("text").each(function () { const b = this.getBoundingClientRect(); if (b.width) r.push({ x0: b.left - 5, x1: b.right + 5, y0: b.top - 4, y1: b.bottom + 4 }); }); });
  return r;
}
function placeLabels() {
  if (!state.active) return;
  const z = Z(), vw = stageW, vh = stageH, act = state.active, F = filtered();
  const CELL = 64, grid = new Map();
  const keys = b => { const out = []; for (let gx = Math.floor(b.x0 / CELL); gx <= Math.floor(b.x1 / CELL); gx++) for (let gy = Math.floor(b.y0 / CELL); gy <= Math.floor(b.y1 / CELL); gy++) out.push(gx + "," + gy); return out; };
  const add = b => { for (const k of keys(b)) { if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b); } };
  const hit = b => { for (const k of keys(b)) for (const o of grid.get(k) || []) if (!(b.x1 < o.x0 || b.x0 > o.x1 || b.y1 < o.y0 || b.y0 > o.y1)) return true; return false; };
  const inView = b => b.x0 > 8 && b.x1 < vw - 8 && b.y0 > 8 && b.y1 < vh - 8;
  uiRects().forEach(add);
  const onScreen = n => sx(n) > 4 && sx(n) < vw - 4 && sy(n) > 4 && sy(n) < vh - 4;
  const vis = nodes.filter(n => act.has(n.id) && sx(n) > -40 && sx(n) < vw + 40 && sy(n) > -40 && sy(n) < vh + 40);
  for (const n of vis) { const r = screenR(n), x = sx(n), y = sy(n); add({ x0: x - r, x1: x + r, y0: y - r, y1: y + r }); }
  const near = (b, x, y) => Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.y0 - y, 0, y - b.y1));
  const owns = (b, n) => { const d0 = near(b, sx(n), sy(n)); for (const o of vis) if (o !== n && o.kind === n.kind && near(b, sx(o), sy(o)) < d0 - 1) return false; return true; };
  const sel = state.selected && byId.has(state.selected) ? state.selected : null, selN = sel && byId.get(sel);
  const nb = selN && selN.kind === "job" ? neighbours.get(sel) : null;
  const selSkills = new Set(selN ? (selN.kind === "job" ? (linksOf.get(sel) || []).map(l => l.t) : [sel]) : []);
  const selJobs = new Set(selN && selN.kind === "skill" ? linksTo.get(sel).map(l => l.s) : []);
  const items = [];
  const ls = Math.max(.68, Math.min(1.15, state.k0 * Math.pow(z, .15)));
  const minDf = z < 1.3 ? (state.k0 < .8 ? 8 : 7) : z < 2.2 ? 4 : 1;
  for (const n of skillsN) {
    if (!act.has(n.id) || !onScreen(n)) continue;
    const df = F ? activeDf(n.id) : n.df;
    if (!(n.df >= minDf || selSkills.has(n.id) || state.hover === n.id)) continue;
    items.push({ n, kind: "skill", df, pr: (n.id === sel ? 2000 : selSkills.has(n.id) ? 900 : 500) + n.df });
  }
  if (z >= 1.35 && z < 3.4) for (const T2 of TERR) { const m = T2.m.filter(n => act.has(n.id)); if (m.length) items.push({ kind: "terr", T: T2, m, pr: 700 }); }
  // posting titles: the selection and its connections first; elsewhere only when well inside the network
  let general = 0;
  const jobCands = [];
  for (const n of jobsN) {
    if (!act.has(n.id) || !onScreen(n)) continue;
    let pr = -1;
    if (n.id === sel) pr = 3000;
    else if (nb && nb.has(n.id) && z >= 1.3) pr = 1200 + nb.get(n.id).length * 20;
    else if (selJobs.has(n.id) && z >= 1.5) pr = 1100;
    else if (z >= 3.2 && !sel) pr = 200 + (REC(n.id).level === "CORE" ? 40 : 0) + n.deg;
    else if (z >= 4.5) pr = 150 + n.deg;
    if (pr >= 0) jobCands.push({ n, kind: "job", pr });
  }
  jobCands.sort((a, b) => b.pr - a.pr || a.n.id.localeCompare(b.n.id));
  const capConn = 9, capGen = Math.round(8 + 3 * Math.min(4, z - 3));
  let conn = 0;
  for (const c of jobCands) { if (c.pr >= 3000) items.push(c); else if (c.pr >= 1100) { if (conn++ < capConn) items.push(c); } else if (general++ < capGen) items.push(c); }
  items.sort((a, b) => b.pr - a.pr || (a.n && b.n ? a.n.id.localeCompare(b.n.id) : 0));
  const out = [];
  for (const it of items) {
    if (it.kind === "skill") {
      const n = it.n, x = sx(n), y = sy(n), num = String(it.df), name = n.label.replace(" (ArcGIS, Carto, QGIS)", ""), of = F ? ` of ${n.df}` : "";
      const fsN = Math.max(18, (20 + 2.3 * n.df) * ls), fsT = Math.max(13, (n.df >= 12 ? 15.5 : 14) * Math.min(1.1, Math.max(.92, ls)));
      const mN = mt(num, `400 ${fsN}px "Six Caps"`), mT = mt(name, `italic 400 ${fsT}px Spectral`), mO = of ? mt(of, "italic 400 12px Spectral") : { w: 0, a: 0, d: 0 };
      const nw = mN.w, lw = mT.w + (of ? mO.w + 3 : 0), wT = nw + 5 + lw, hT = mN.a, r = screenR(n) + 3;
      const up = Math.max(mN.a, mT.a + 1), dn = Math.max(mN.d, mT.d - 1);
      let done = false;
      for (const d of z < 1.3 && n.df < 15 ? [0, 10, 22, 36] : [0, 10, 22, 36, 54, 78, 104]) { for (const [dx, dy, anc] of [[1, .35, "s"], [-1, .35, "e"], [1, -.25, "s"], [-1, -.25, "e"], [1, 1, "s"], [-1, 1, "e"], [1, -1, "s"], [-1, -1, "e"], [.4, -1.6, "s"], [-.4, -1.6, "e"], [.4, 1.6, "s"], [-.4, 1.6, "e"]]) {
        const ax = x + dx * (r + d), ay = y + dy * (r + d) + hT * .38, bx = anc === "s" ? ax : ax - wT, b = { x0: bx - 3, x1: bx + wT + 3, y0: ay - up - 3, y1: ay + dn + 3 };
        if (!inView(b) || hit(b) || !owns(b, n)) continue;
        add(b); out.push({ kind: "skill", id: n.id, bx, ay, nw, mTw: mT.w, fsN, fsT, num, name, of, anc, lead: d > 0 ? [x + dx * (screenR(n) - 2), y + dy * (screenR(n) - 2), anc === "s" ? bx - 2 : bx + wT + 2, ay - hT * .4] : null, hot: selSkills.has(n.id) || n.id === sel });
        done = true; break; } if (done) break; }
    } else if (it.kind === "job") {
      const n = it.n, R = REC(n.id), x = sx(n), y = sy(n), r = screenR(n) + 3, isSel = n.id === sel;
      const title = short(R.title, isSel ? 70 : z >= 4 ? 56 : 42), emp = (isSel || z >= 4.5) ? short(R.employer + (R.city === "Budapest" ? " · Budapest" : ""), 60) : null;
      const f1 = isSel ? 15 : 13, m1 = mt(title, `500 ${f1}px Spectral`), m2 = emp ? mt(emp, "italic 400 12.5px Spectral") : null, w = Math.max(m1.w, m2 ? m2.w : 0);
      const up = m1.a, dn = m2 ? 15 + m2.d : m1.d;
      let done = false;
      for (const d of isSel ? [0, 14, 30, 52, 80, 110, 150] : [0, 14, 30, 52]) { for (const [dx, dy, anc] of [[1, 0, "s"], [-1, 0, "e"], [.35, 1.2, "s"], [-.35, 1.2, "e"], [.35, -1.3, "s"], [-.35, -1.3, "e"], [1.1, .8, "s"], [-1.1, .8, "e"], [1.1, -.8, "s"], [-1.1, -.8, "e"], [0, 1.15, "m"], [0, -1.2, "m"]]) {
        const ax = x + dx * (r + d), ay = y + dy * (r + d) + (dy > .5 ? up : dy < -.5 ? -dn : (up - dn) / 2), bx = anc === "s" ? ax : anc === "m" ? ax - w / 2 : ax - w;
        const b = { x0: bx - 3, x1: bx + w + 3, y0: ay - up - 3, y1: ay + dn + 3 };
        if (!inView(b) || hit(b) || (!isSel && !owns(b, n))) continue;
        add(b); out.push({ kind: "job", id: n.id, bx, ay, w, title, emp, f1, anc, sel: isSel, conn: it.pr >= 1100 && !isSel, lead: d > 0 ? [x + dx * (screenR(n) - 2), y + dy * (screenR(n) - 2), anc === "s" ? bx - 2 : anc === "m" ? bx + w / 2 : bx + w + 2, anc === "m" ? (dy > 0 ? ay - up - 2 : ay + dn + 2) : ay - 4] : null });
        done = true; break; } if (done) break; }
    } else {
      const m = it.m, xs = m.map(sx), ys = m.map(sy), bb = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
      const txt = it.T.name.toUpperCase(), f = 12, mm = mt(txt, `500 ${f}px Spectral`), w = mm.w + txt.length * 1.8, cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2;
      const c = { left: [[bb.x0 - 40 - w, cy], [cx - w / 2, bb.y0 - 40], [cx - w / 2, bb.y1 + 50]], top: [[cx - w / 2, bb.y0 - 44], [bb.x0 - 40 - w, cy], [bb.x1 + 40, cy]],
        bottom: [[cx - w / 2, bb.y1 + 54], [cx - w / 2, bb.y0 - 40], [bb.x1 + 40, cy]] }[it.T.side];
      for (const [bx, ay] of c) { const b = { x0: bx - 3, x1: bx + w + 3, y0: ay - mm.a - 3, y1: ay + mm.d + 3 }; if (!inView(b) || hit(b)) continue; add(b); out.push({ kind: "terr", bx, ay, txt, f, id: it.T.id }); break; }
    }
  }
  gLab.selectAll("*").remove();
  for (const o of out) {
    const g = gLab.append("g").attr("class", "lab" + (o.conn ? " conn" : "")).attr("data-kind", o.kind).attr("data-id", o.id || "");
    if (o.lead) g.append("line").attr("x1", o.lead[0]).attr("y1", o.lead[1]).attr("x2", o.lead[2]).attr("y2", o.lead[3]).attr("stroke", INK).attr("stroke-width", .75).attr("stroke-opacity", .85);
    if (o.kind === "skill") {
      const wName = o.mTw + (o.of ? mt(o.of, "italic 400 12px Spectral").w + 3 : 0);
      const numX = o.anc === "s" ? o.bx : o.bx + wName + 5, nameX = o.anc === "s" ? o.bx + o.nw + 5 : o.bx;
      g.append("text").attr("class", "six halo").attr("x", numX).attr("y", o.ay).attr("font-size", o.fsN).attr("fill", o.hot ? VERM : INK).text(o.num);
      g.append("text").attr("class", "halo").attr("x", nameX).attr("y", o.ay - 1).attr("font-size", o.fsT).attr("font-style", "italic").attr("fill", INK).text(o.name);
      if (o.of) g.append("text").attr("class", "halo of").attr("x", nameX + o.mTw + 3).attr("y", o.ay - 1).attr("font-size", 12).attr("font-style", "italic").attr("fill", "#6B6157").text(o.of);
    } else if (o.kind === "job") {
      const ax = o.anc === "s" ? o.bx : o.anc === "m" ? o.bx + o.w / 2 : o.bx + o.w, an = o.anc === "s" ? "start" : o.anc === "m" ? "middle" : "end";
      g.append("text").attr("class", "halo").attr("x", ax).attr("y", o.ay).attr("text-anchor", an).attr("font-size", o.f1).attr("font-weight", 500).attr("fill", o.sel ? VERM : INK).text(o.title);
      if (o.emp) g.append("text").attr("class", "halo").attr("x", ax).attr("y", o.ay + 15).attr("text-anchor", an).attr("font-size", 12.5).attr("font-style", "italic").attr("fill", "#5A5148").text(o.emp);
    } else g.append("text").attr("class", "halo").attr("x", o.bx).attr("y", o.ay).attr("font-size", o.f).attr("font-weight", 500).attr("letter-spacing", 1.8).attr("fill", VERM).text(o.txt);
  }
}

// ------------------------------------------------------------------ tooltip
const tip = $("#tip");
function showTip(n, ev) {
  tip.textContent = "";
  if (n.kind === "job") {
    const R = REC(n.id), ls = linksOf.get(n.id) || [], ft = ls.filter(l => l.ev === "text").length;
    tip.append(el("div", "t", R.title), el("div", "e", `${R.employer} · ${cityName(R.city)}`),
      el("div", "m", `${R.level === "CORE" ? "Core" : "Related"} inclusion · ${VSHORT[R.verification]}`),
      el("div", "m", ls.length ? `${ls.length} documented skill${ls.length > 1 ? "s" : ""} (${ft} full text, ${ls.length - ft} recorded)` : "No visualization skill documented"),
      el("div", "c", "Click for the evidence"));
  } else {
    const ls = linksTo.get(n.id), bud = ls.filter(l => REC(l.s).city === "Budapest").length;
    tip.append(el("div", "t", n.label), el("div", "m", `Documented in ${n.df} of ${ST.jobs} postings: ${n.dfFull} full text, ${n.df - n.dfFull} recorded`),
      el("div", "m", `New York ${n.df - bud} · Budapest ${bud}`));
    if (filtered()) tip.append(el("div", "m", `In the postings shown: ${activeDf(n.id)}`));
    tip.append(el("div", "c", "Click to list them"));
  }
  tip.hidden = false; moveTip(ev);
}
function moveTip(ev) {
  const b = tip.getBoundingClientRect(); let x = ev.clientX + 18, y = ev.clientY + 18;
  if (x + b.width > innerWidth - 8) x = ev.clientX - b.width - 18; if (y + b.height > innerHeight - BAR - 8) y = ev.clientY - b.height - 18;
  tip.style.left = Math.max(8, x) + "px"; tip.style.top = Math.max(8, y) + "px";
}
let hoverT = 0;
glyphSel.on("pointerenter", (ev, n) => { clearTimeout(hoverT); state.hover = n.id; setFocus(); showTip(n, ev); })
  .on("pointermove", ev => moveTip(ev))
  .on("pointerleave", () => { tip.hidden = true; hoverT = setTimeout(() => { state.hover = null; setFocus(); }, 60); })
  .on("click", (ev, n) => { ev.stopPropagation(); tip.hidden = true; select(n.id, { fly: false }); })
  .on("keydown", (ev, n) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); select(n.id, { fly: true, focusCard: true }); } })
  .on("focus", (ev, n) => { state.hover = n.id; setFocus(); ensureVisible(n); })
  .on("blur", () => { state.hover = null; setFocus(); });
svg.on("click", ev => { if (ev.target.closest(".node")) return; select(null); });

// ------------------------------------------------------------------ selection & record
const ins = $("#inspector"), insBody = $("#ins-body");
const narrow = () => innerWidth < 900;
function visibleArea() {
  if (ins.hidden) return { x0: 0, x1: stageW, y0: 0, y1: stageH };
  const b = ins.getBoundingClientRect();
  return narrow() ? { x0: 0, x1: stageW, y0: 0, y1: Math.max(120, b.top) } : { x0: 0, x1: b.left - 14, y0: 0, y1: stageH };
}
function flyTo(n, zTarget) {
  const a = visibleArea(), k = Math.max(state.t.k, state.k0 * (zTarget || 2.4));
  svg.transition().duration(750).ease(d3.easeCubicInOut).call(zoom.transform, d3.zoomIdentity.translate((a.x0 + a.x1) / 2 - n.x * k, (a.y0 + a.y1) / 2 - n.y * k).scale(k));
}
function ensureVisible(n) {
  const a = visibleArea(), x = sx(n), y = sy(n), pad = 70;
  let dx = 0, dy = 0; if (x > a.x1 - pad) dx = a.x1 - pad - x; if (x < a.x0 + pad) dx = a.x0 + pad - x; if (y > a.y1 - pad) dy = a.y1 - pad - y; if (y < a.y0 + pad) dy = a.y0 + pad - y;
  if (dx || dy) svg.transition().duration(450).ease(d3.easeCubicOut).call(zoom.translateBy, dx / state.t.k, dy / state.t.k);
}
let lastFocus = null;
// record links in the address bar only when opened from disk or a local server (hosted viewers allow only plain #names)
const LOCAL = location.protocol === "file:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
function select(id, opt = {}) {
  state.selected = id;
  document.body.classList.toggle("ins-open", !!id);
  if (!id) {
    ins.hidden = true; if (LOCAL) try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    setFocus(); overlays(); locatorUpdate();
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true }); lastFocus = null; return;
  }
  if (document.activeElement && document.activeElement.closest && document.activeElement.closest(".node")) lastFocus = document.activeElement;
  const n = byId.get(id);
  ins.hidden = false; insBody.textContent = ""; if (!opt.keepView) ins.scrollTop = 0;
  if (n && n.kind === "skill") skillCard(n); else jobCard(id);
  if (LOCAL) try { history.replaceState(null, "", "#" + (n && n.kind === "skill" ? "skill=" : "job=") + encodeURIComponent(id)); } catch (e) {}
  setFocus(); overlays(); locatorUpdate();
  if (n && !opt.keepView) { if (opt.fly) flyTo(n); else ensureVisible(n); }
  if (opt.focusCard) ins.querySelector("h2").focus({ preventScroll: true });
}
$("#ins-close").addEventListener("click", () => select(null));

const sec = (title, cls) => { const s = el("section", "sec" + (cls ? " " + cls : "")); if (title) s.append(el("h3", null, title)); insBody.append(s); return s; };
function jobLink(id, meta) {
  const R = REC(id), li = el("li"), b = el("button", "lnk", R.title); b.type = "button";
  b.addEventListener("click", () => select(id, { fly: true }));
  li.append(b, el("span", "m", meta)); return li;
}
function chip(sid, s) {
  const n = byId.get(sid), b = el("button", "chip " + (s.source === "full text" ? "text" : "rec"), n ? n.label : s.label); b.type = "button";
  b.title = `${EVL[s.source] || s.source}${n ? ` — documented in ${n.df} postings` : ""}`;
  if (n) b.addEventListener("click", () => select(sid, { fly: true })); else b.disabled = true;
  return b;
}
function safeLink(url, text) { if (!/^https?:\/\//i.test(url || "")) return el("span", null, url || "—"); const a = el("a", null, text || url); a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer"; return a; }
function dl(pairs) { const d = el("dl"); for (const [k, v] of pairs) { if (v == null || v === "") continue; d.append(el("dt", null, k)); const dd = el("dd"); if (v instanceof Node) dd.append(v); else dd.textContent = v; d.append(dd); } return d; }
function details(summary, open) { const d = el("details"); const s = el("summary", null, summary); d.append(s); if (open) d.open = true; insBody.append(d); return d; }

function jobCard(id) {
  const R = REC(id), S = R.source, n = byId.get(id), held = !!HELD[id], ls = n ? (linksOf.get(id) || []) : [];
  // 1 — who
  const hd = el("header", "rec-head");
  hd.append(el("div", "eyebrow", held ? "Held for review · not on the map" : strata(R)));
  const h2 = el("h2", null, R.title); h2.tabIndex = -1; hd.append(h2, el("p", "emp", `${R.employer} — ${cityName(R.city)}`));
  insBody.append(hd);
  // 2 — why it belongs
  const why = sec(held ? "Why it is held" : "Why it is here");
  if (held) why.append(el("p", "lead", "Held: the evidence does not yet show this job producing visualizations."));
  else why.append(el("p", "lead", R.level === "CORE" ? "Visualization is central to this job." : "Making visualizations is one of this job's duties."));
  const A0 = R.audit || {};
  why.append(el("p", "reason", held && A0.changed ? `Atlas v1 had included it (${A0.from}) on this reading: ${R.review_rule}. The v3 audit found that reading does not meet the strict rule — see Status.` : cap(R.review_rule.replace(/^'|'$/g, "")) + "."));
  // 3 — the evidence
  const q = el("blockquote", "ev-quote" + (S.kind === "preserved" ? "" : " rec"));
  q.append(el("span", "q", S.kind === "preserved" ? `“${R.evidence}”` : R.evidence));
  if (R.evidence.length > 170) q.classList.add("long");
  why.append(q, el("p", "ev-cap", S.kind === "preserved" ? "Quoted from the job description preserved at capture." : "Recorded by hand at collection — a note, not a quotation; the page itself was not preserved."));
  if (S.kind === "preserved" && S.evidence_range) { const b = el("button", "txtbtn", "See it in the full description ↓"); b.type = "button"; b.addEventListener("click", () => openText("inc")); why.append(b); }
  // 4 — status
  const st = sec("Status", "status");
  const row = el("div", "chips");
  if (!held) row.append(el("span", "badge " + (R.level === "CORE" ? "core" : "rel"), R.level === "CORE" ? "Core inclusion" : "Related inclusion"));
  else row.append(el("span", "badge hold", "Held for review"));
  row.append(el("span", "badge " + (verified(id) ? "ok" : "warn"), cap(VSHORT[R.verification])));
  row.append(el("span", "badge ev " + (S.kind === "preserved" ? "ok" : "warn"), S.kind === "preserved" ? "Full description preserved" : "Recorded evidence only"));
  st.append(row);
  st.append(el("p", "note", "A research proposal: classified with model assistance and not yet validated by a person."));
  const A = R.audit || {};
  if (A.changed) { const p = el("div", "audit"); p.append(el("b", null, `Changed in the v3 research audit: ${A.from} → ${A.to}. `), A.reason, el("span", "hum", " Needs human approval.")); st.append(p); }
  if (A.borderline) { const p = el("div", "audit"); p.append(el("b", null, "Borderline — needs human approval. "), A.borderline); st.append(p); }
  if (A.evidence_corrected) { const p = el("div", "audit soft"); p.append(el("b", null, "Evidence corrected in v3. "), A.evidence_corrected.reason); st.append(p); }
  if (R.flags.geography_pending) st.append(el("p", "note", "Geography still pending review."));
  if (R.flags.classification_changed_vs_rev3) st.append(el("p", "note", `Classification differs from rev3 (rev3: ${R.rev3_level} · ${R.rev3_family}).`));
  if (held) return provenance(R, S, true);
  // 5 — skills and connections
  const sk = sec(`Documented skills · ${ls.length}`);
  if (!ls.length) sk.append(el("p", null, "No visualization skill is documented for this posting. It is included for its duties and stays unconnected."));
  else {
    const cw = el("div", "chips skills");
    for (const l of ls.slice().sort((a, b) => (a.ev === "text" ? 0 : 1) - (b.ev === "text" ? 0 : 1) || byId.get(a.t).label.localeCompare(byId.get(b.t).label))) cw.append(chip(l.t, { source: l.source, label: byId.get(l.t).label }));
    sk.append(cw, el("p", "note", "Solid: stated in the preserved description. Outlined: from a recorded list. The number shows how fully the posting was documented, not how much the job demands."));
  }
  const nbm = n ? [...neighbours.get(id).entries()].sort((a, b) => b[1].length - a[1].length || REC(a[0]).title.localeCompare(REC(b[0]).title)) : [];
  if (n) {
    const cs = sec(`Connected roles · ${nbm.length}`);
    if (nbm.length) {
      cs.append(el("p", "note", "Postings that document at least one of the same skills, most shared first."));
      const cl = el("ul", "conn"), N = 6;
      nbm.forEach(([oid, s], i) => { const li = jobLink(oid, `${REC(oid).employer} · ${cityName(REC(oid).city)} — shares ${s.map(x => byId.get(x).label).join(", ")}`); if (i >= N) li.hidden = true; cl.append(li); });
      cs.append(cl);
      if (nbm.length > N) { const b = el("button", "txtbtn", `Show all ${nbm.length}`); b.type = "button"; b.addEventListener("click", () => { cl.querySelectorAll("li").forEach(li => li.hidden = false); b.remove(); }); cs.append(b); }
    } else cs.append(el("p", "note", "None."));
  }
  // 6 — provenance
  const snip = R.skills.filter(s => s.snippet || !s.link);
  if (snip.length) {
    const d = details("How each skill was documented");
    const ul = el("ul", "snips");
    for (const s of R.skills) { const li = el("li"); li.append(el("b", null, s.label), el("span", "evl", ` — ${(EVL[s.source] || s.source).toLowerCase()}${s.link ? "" : " · documented, not used as a link"}`));
      if (s.snippet) { li.append(el("div", "sn", s.snippet)); if (s.range) { const b = el("button", "txtbtn sm", "show in description"); b.type = "button"; b.addEventListener("click", () => openText(s.id)); li.append(b); } }
      ul.append(li); }
    d.append(ul);
  }
  provenance(R, S, false);
}
function provenance(R, S, held) {
  const d = details("Provenance and method");
  d.append(dl([["Inclusion rule", R.level === "CORE" ? "Core: the title names visualization, graphics, dashboards or BI; or the lead duty or role summary is visualization; or three or more duties produce it." : R.level === "RELATED" ? "Related: one or two duties produce visualization; the role as a whole is something else." : "Held: requirement-only, ambiguous or unreadable evidence; not counted."],
    ["Reviewer's reading", R.review_rule], ["Reviewer's note", R.review_note], ["Family (proposed)", `${famLabel(R.family)} (${R.family})`],
    ["Earlier layers", `rev3 ${R.rev3_level} · ${R.rev3_family}; atlas v1 ${R.v1_level}${R.v1_level !== "HOLD" ? " · " + R.v1_family : ""}`],
    ["Verification", R.verification_label], ["Captured", R.capture_date], ["Location", R.geo_detail], ["Evidence type", R.evidence_kind],
    ["Original link", safeLink(R.source_url)], ["Channel", R.source_channel + (S.source_name ? ` — ${S.source_name}` : "")],
    ["Original title", S.original_title], ["Open status", S.open_status ? `${S.open_status} — ${S.open_evidence}` : null], ["Captured at", S.capture_timestamp],
    ["Record", S.record_id || R.id], ["File", S.file], ["Content hash", S.content_hash], ["File SHA-256", S.file_sha256 ? S.file_sha256.slice(0, 16) + "…" : null],
    ["Recorded excerpt", S.jd_excerpt], ["Evidence span", S.evidence_span], ["Section", S.evidence_section], ["Recorded reason", S.inclusion_reason],
    ["Filters", S.fp_filters], ["Recorded skills", S.skills_recorded], ["Review note (Phase 4)", S.human_review]]));
  if (S.kind === "preserved") { const f = details("Full description (preserved)"); f.id = "ft-details"; const box = el("div", "fulltext"); box.id = "fulltext"; f.append(box);
    f.addEventListener("toggle", () => { if (f.open) fillText(); }); }
}
function fillText() {
  const R = REC(state.selected), S = R.source, box = $("#fulltext"); if (!box || box.childNodes.length) return;
  const ranges = [];
  if (S.evidence_range) ranges.push({ a: S.evidence_range[0], b: S.evidence_range[1], key: "inc" });
  for (const s of R.skills) if (s.range) ranges.push({ a: s.range[0], b: s.range[1], key: s.id });
  const cuts = [...new Set([0, S.text.length, ...ranges.flatMap(r => [r.a, r.b])])].sort((x, y) => x - y);
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i], b = cuts[i + 1], seg = S.text.slice(a, b), cov = ranges.filter(r => r.a <= a && r.b >= b);
    if (!cov.length) { box.append(document.createTextNode(seg)); continue; }
    const m = el("mark", cov.some(r => r.key === "inc") ? "inc" : null, seg); m.dataset.keys = cov.map(r => r.key).join(" ");
    m.title = cov.map(r => r.key === "inc" ? "inclusion evidence" : "skill: " + ((byId.get("s:" + r.key) || {}).label || r.key)).join(" · ");
    box.append(m);
  }
}
function openText(focus) {
  const f = $("#ft-details"); if (!f) return; f.open = true; fillText();
  const box = $("#fulltext"), m = [...box.querySelectorAll("mark")].find(x => x.dataset.keys.split(" ").includes(focus));
  box.querySelectorAll(".flash").forEach(x => x.classList.remove("flash"));
  if (m) { m.classList.add("flash"); m.scrollIntoView({ block: "center", behavior: "smooth" }); } else f.scrollIntoView({ behavior: "smooth" });
}
function skillCard(n) {
  const ls = linksTo.get(n.id), bud = ls.filter(l => REC(l.s).city === "Budapest"), F = filtered(), a = activeDf(n.id);
  const hd = el("header", "rec-head"); hd.append(el("div", "eyebrow", "Skill · " + ((D.skillsAll.find(s => "s:" + s.id === n.id) || {}).group || "")));
  const h2 = el("h2", null, n.label); h2.tabIndex = -1; hd.append(h2); insBody.append(hd);
  const s1 = sec(null);
  const big = el("div", "bigrow"); big.append(el("span", "bignum", String(F ? a : n.df)), el("span", "bigcap", F ? `of the ${state.active ? jobsN.filter(j => state.active.has(j.id)).length : 0} postings shown document it — ${n.df} of ${ST.jobs} in the whole sample` : `of ${ST.jobs} postings document it`));
  s1.append(big);
  s1.append(el("p", null, `${n.dfFull} in a preserved full description, ${n.df - n.dfFull} only in a recorded list. New York ${n.df - bud.length} · Budapest ${bud.length}.`));
  s1.append(el("p", "note", "A count of documented mentions, not of demand: the two cities were documented differently and the samples are not sized to their markets."));
  for (const [h, arr] of [["Stated in a preserved description", ls.filter(l => l.ev === "text")], ["From a recorded list or excerpt", ls.filter(l => l.ev !== "text")]]) {
    if (!arr.length) continue;
    const s = sec(`${h} · ${arr.length}`), ul = el("ul", "conn");
    arr.slice().sort((x, y) => (state.active.has(y.s) - state.active.has(x.s)) || REC(x.s).title.localeCompare(REC(y.s).title)).forEach(l => {
      const li = jobLink(l.s, `${REC(l.s).employer} · ${cityName(REC(l.s).city)} · ${REC(l.s).level === "CORE" ? "core" : "related"}${l.ev === "preferred" ? " · listed as preferred" : ""}`);
      if (!state.active.has(l.s)) li.classList.add("filtered-out"); ul.append(li); });
    s.append(ul);
  }
}

// ------------------------------------------------------------------ search
const qIn = $("#q"), res = $("#results");
const norm = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const index = [...jobsN.map(n => ({ id: n.id, kind: "posting", t: REC(n.id).title, m: `${REC(n.id).employer} · ${cityName(REC(n.id).city)}`, h: norm(`${REC(n.id).title} ${REC(n.id).employer} ${cityName(REC(n.id).city)} ${n.id}`) })),
  ...skillsN.map(n => ({ id: n.id, kind: "skill", t: n.label, m: `documented in ${n.df} postings`, h: norm(n.label + " " + n.skill) })),
  ...D.held.map(h => ({ id: h.id, kind: "held", t: h.title, m: `${h.employer} · held for review, not on the map`, h: norm(`${h.title} ${h.employer} ${h.id}`) }))];
let hits = [], cur = -1;
function runSearch() {
  const q = norm(qIn.value.trim()); res.textContent = ""; cur = -1;
  if (!q) { res.hidden = true; qIn.setAttribute("aria-expanded", "false"); placeLabels(); return; }
  const toks = q.split(/\s+/);
  hits = index.filter(it => toks.every(t => it.h.includes(t))).map(it => ({ ...it, sc: (norm(it.t).startsWith(q) ? 3 : 0) + (it.kind === "skill" ? 1 : 0) + (it.kind === "held" ? -2 : 0) + (norm(it.t).includes(q) ? 1 : 0) }))
    .sort((a, b) => b.sc - a.sc || a.t.localeCompare(b.t)).slice(0, 12);
  if (!hits.length) res.append(el("div", "none", `Nothing among the ${ST.jobs} postings, ${ST.skills} skills or ${ST.held} held records matches.`));
  hits.forEach((h, i) => { const b = el("button", "r"); b.type = "button"; b.setAttribute("role", "option"); b.id = "r" + i;
    b.append(el("span", "k", h.kind), el("span", "t", h.t), el("span", "m", h.m));
    b.addEventListener("mousedown", e => { e.preventDefault(); choose(i); }); res.append(b); });
  res.hidden = false; qIn.setAttribute("aria-expanded", "true"); placeLabels();
}
function choose(i) { const h = hits[i]; if (!h) return; res.hidden = true; qIn.blur();
  if (byId.has(h.id) && !state.active.has(h.id)) resetFilters();
  select(h.id, { fly: true }); }
function mark() { res.querySelectorAll(".r").forEach((b, i) => b.setAttribute("aria-selected", i === cur)); if (cur >= 0) { qIn.setAttribute("aria-activedescendant", "r" + cur); res.children[cur].scrollIntoView({ block: "nearest" }); } }
qIn.addEventListener("input", runSearch);
qIn.addEventListener("focus", () => { if (qIn.value) runSearch(); });
qIn.addEventListener("blur", () => setTimeout(() => { res.hidden = true; placeLabels(); }, 120));
qIn.addEventListener("keydown", e => {
  if (e.key === "ArrowDown") { cur = Math.min(hits.length - 1, cur + 1); mark(); e.preventDefault(); }
  else if (e.key === "ArrowUp") { cur = Math.max(0, cur - 1); mark(); e.preventDefault(); }
  else if (e.key === "Enter") { choose(cur < 0 ? 0 : cur); e.preventDefault(); }
  else if (e.key === "Escape") { qIn.value = ""; res.hidden = true; qIn.blur(); }
});

// ------------------------------------------------------------------ controls
const fams = $("#fams");
for (const [code, f] of Object.entries(D.families)) {
  const b = el("button", "on", code); b.type = "button"; b.dataset.fam = code; b.title = `${f.label} (proposed family)`; b.setAttribute("aria-pressed", "true");
  b.setAttribute("aria-label", `${f.label}, proposed family`); fams.append(b);
}
document.querySelectorAll("[data-city]").forEach(b => b.addEventListener("click", () => { state.city = b.dataset.city;
  document.querySelectorAll("[data-city]").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); }); applyFilters(); }));
document.querySelectorAll("[data-level],[data-fam]").forEach(b => b.addEventListener("click", () => {
  const set = b.dataset.level ? state.levels : state.fams, v = b.dataset.level || b.dataset.fam;
  set.has(v) ? set.delete(v) : set.add(v); b.classList.toggle("on", set.has(v)); b.setAttribute("aria-pressed", String(set.has(v))); applyFilters(); }));
document.querySelectorAll("[data-size]").forEach(b => b.addEventListener("click", () => { state.size = b.dataset.size;
  document.querySelectorAll("[data-size]").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); }); drawGlyphs(); render(); setFocus(); }));
function resetFilters() {
  state.city = "all"; state.levels = new Set(ALLF.levels); state.fams = new Set(ALLF.fams);
  document.querySelectorAll("[data-city]").forEach(x => { x.classList.toggle("on", x.dataset.city === "all"); x.setAttribute("aria-pressed", String(x.dataset.city === "all")); });
  document.querySelectorAll("[data-level],[data-fam]").forEach(x => { x.classList.add("on"); x.setAttribute("aria-pressed", "true"); });
  applyFilters();
}
function resetAll() {
  resetFilters(); select(null); qIn.value = ""; res.hidden = true; $("#key").hidden = true; $("#btn-key").setAttribute("aria-expanded", "false");
  if (state.size !== "uniform") { state.size = "uniform"; document.querySelectorAll("[data-size]").forEach(x => x.classList.toggle("on", x.dataset.size === "uniform")); drawGlyphs(); }
  svg.transition().duration(700).ease(d3.easeCubicInOut).call(zoom.transform, fitTransform());
}
$("#btn-reset").addEventListener("click", resetAll);
const toggleKey = open => { const k = $("#key"); k.hidden = !open; $("#btn-key").setAttribute("aria-expanded", String(open)); overlays(); placeLabels(); locatorUpdate(); if (open) k.querySelector("h3").focus({ preventScroll: true }); };
$("#btn-key").addEventListener("click", () => toggleKey($("#key").hidden));
$("#key-close").addEventListener("click", () => toggleKey(false));
document.addEventListener("keydown", e => {
  const typing = /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName);
  if (typing) return;
  if (e.key === "/") { e.preventDefault(); qIn.focus(); }
  else if (e.key === "Escape") { if (!$("#key").hidden) toggleKey(false); else select(null); }
  else if (e.key === "+" || e.key === "=") svg.transition().duration(300).call(zoom.scaleBy, 1.5);
  else if (e.key === "-" || e.key === "_") svg.transition().duration(300).call(zoom.scaleBy, 1 / 1.5);
  else if (e.key === "0") svg.transition().duration(500).call(zoom.transform, fitTransform());
});

// ------------------------------------------------------------------ key (with the decisions awaiting a person)
{
  const kb = $("#key-body"), s = (w, h, f) => { const v = d3.create("svg").attr("width", w).attr("height", h).attr("aria-hidden", "true"); f(v); return v.node(); };
  const H = t => { const h = el("h3", null, t); h.tabIndex = -1; kb.append(h); };
  const grid = el("div", "kg");
  const row = (glyph, title, text) => { const t = el("div"); t.append(el("b", null, title), " ", text); grid.append(glyph, t); };
  H("Reading the network"); kb.append(grid);
  row(s(56, 44, v => { const g = v.append("g").attr("transform", "translate(28,22)"), r = 13, st = Math.PI / 2;
    for (let i = 0; i < 4; i++) g.append("path").attr("d", arc({ innerRadius: r * .34, outerRadius: r, startAngle: i * st + .08, endAngle: (i + 1) * st - .08 })).attr("fill", i === 3 ? "url(#hC)" : VERM).attr("stroke", i === 3 ? VERM : "none").attr("stroke-width", .6);
    g.append("circle").attr("r", r + 1.6).attr("fill", "none").attr("stroke", VERM); }), "A posting.",
    "One petal per documented skill, turned toward it: solid = stated in the preserved description, hatched = from a recorded list. Deep = core, pale = related inclusion. Broken rim: not verified open at capture. Ink core: Budapest; ring core: New York City agency. All postings are the same size; “Size: Documented” scales them by documented skills — documentation, not demand.");
  row(s(56, 40, v => { const g = v.append("g").attr("transform", "translate(28,20)"), r = 9; g.append("circle").attr("r", r).attr("fill", PAPER2).attr("stroke", INK).attr("stroke-width", .7); g.append("circle").attr("r", 1.25).attr("fill", INK);
    for (let i = 0; i < 10; i++) { const th = -Math.PI / 2 + i / 10 * 2 * Math.PI, f = i < 7; g.append("line").attr("x1", (r + 1) * Math.cos(th)).attr("y1", (r + 1) * Math.sin(th)).attr("x2", (r + (f ? 4.5 : 3.6)) * Math.cos(th)).attr("y2", (r + (f ? 4.5 : 3.6)) * Math.sin(th)).attr("stroke", INK).attr("stroke-width", f ? .9 : .6).attr("stroke-dasharray", f ? null : ".7 .7"); } }),
    "A skill.", "One tick per posting documenting it (broken tick: recorded list). The tall figure is that number of postings — or, when a filter is on, the number among the postings shown, followed by the whole-sample figure.");
  row(s(56, 28, v => { v.append("path").attr("d", "M4,10L52,7L52,10.6Z").attr("fill", "#7A3A26").attr("fill-opacity", .75); v.append("line").attr("x1", 4).attr("x2", 52).attr("y1", 21).attr("y2", 21).attr("stroke", "#7A3A26").attr("stroke-width", 1.3).attr("stroke-linecap", "round").attr("stroke-dasharray", "0.01 3.4"); }),
    "A link.", `One documented mention: ${ST.text} in preserved full text (tapered strand), ${ST.rec} from recorded lists or excerpts (dotted thread, visibly weaker). Bundled for legibility; none added or removed.`);
  H("Position");
  kb.append(el("p", null, "Positions come from the links alone (a spectral embedding of the job–skill graph): postings that document similar skills sit together. City, employer and family play no part, so families do not form islands. The shape is turned and glyphs nudged apart for legibility; filters never move anything. Territory names describe where things fall, not categories."));
  H("Evidence coverage — before comparing cities");
  kb.append(el("p", null, `All ${word(ST.bud)} Budapest postings were documented through recorded skill lists or excerpts (${ST.budText} full-text links); ${ST.nycPreserved} of the ${ST.nyc} New York postings have their full description preserved. How many skills a posting shows reflects how it was documented — not what employers in either city ask for.`));
  H("Status of the sample");
  kb.append(el("p", null, `${ST.jobs} provisional inclusions under strict Option A — a posting counts only if a duty statement shows it producing visualization: ${ST.core} core, ${ST.related} related. ${cap(word(ST.held))} more are held for review and are not drawn. All classifications are model-assisted; none has been validated by a person, and no posting has been re-checked as open since capture. New York ${ST.nyc} (${ST.gov} city agencies, kept as a separate source stratum) and Budapest ${ST.bud} reflect what could be found and checked, not the size of either labour market.`));
  H(`Decisions awaiting a person · ${ST.needsHuman.length}`);
  kb.append(el("p", "note", "Model-assisted audit, not human decisions. Click to open the record."));
  const ul = el("ul", "conn");
  for (const r of ST.needsHuman) { const li = el("li"), b = el("button", "lnk", r.title); b.type = "button"; b.addEventListener("click", () => { toggleKey(false); select(r.id, { fly: true }); });
    li.append(b, el("span", "m", r.audit.changed ? `${r.audit.from} → ${r.audit.to} (v3 audit)` : `kept ${r.level} · borderline`)); ul.append(li); }
  kb.append(ul);
  H(`Held for review · ${ST.held}`);
  kb.append(el("p", "note", "Not counted and not on the map: the evidence is a requirement, ambiguous or unreadable."));
  const hl = el("ul", "conn");
  for (const h of D.held) { const li = el("li"), b = el("button", "lnk", h.title); b.type = "button"; b.addEventListener("click", () => { toggleKey(false); select(h.id); });
    li.append(b, el("span", "m", `${h.employer} · ${cityName(h.city)} — ${h.review_rule}`)); hl.append(li); }
  kb.append(hl);
  H("Using it");
  const p = el("p"); p.append("Scroll, pinch or ", el("kbd", null, "+"), " ", el("kbd", null, "−"), " to zoom; drag to pan; ", el("kbd", null, "0"), " fits the view. Hover for a summary; click a posting or skill for its evidence. ", el("kbd", null, "/"), " search · ", el("kbd", null, "Tab"), " moves between nodes · ", el("kbd", null, "Enter"), " opens · ", el("kbd", null, "Esc"), " closes. Labels follow the zoom: territories and major skills first, then smaller skills, then — chiefly around a selection — posting titles.");
  kb.append(p);
}
// legend + sample note (overview overlays)
{
  const lg = $("#legend"), s = (w, h, f) => { const v = d3.create("svg").attr("width", w).attr("height", h).attr("aria-hidden", "true"); f(v); return v.node(); };
  const item = (g, html) => { const d = el("div", "li"); d.append(g); const t = el("span"); html(t); d.append(t); lg.append(d); };
  item(s(34, 34, v => { const g = v.append("g").attr("transform", "translate(17,17)"), r = 12, st = Math.PI / 2;
    for (let i = 0; i < 4; i++) g.append("path").attr("d", arc({ innerRadius: r * .34, outerRadius: r, startAngle: i * st + .08, endAngle: (i + 1) * st - .08 })).attr("fill", i === 3 ? "url(#hC)" : VERM).attr("stroke", i === 3 ? VERM : "none").attr("stroke-width", .6);
    g.append("circle").attr("r", r + 1.6).attr("fill", "none").attr("stroke", VERM); }), t => t.append(el("b", null, "Posting"), " · a petal per documented skill: solid full text, hatched recorded list"));
  item(s(34, 34, v => { [[8, VERM, null], [26, VERM_T, null]].forEach(([x, f]) => v.append("circle").attr("cx", x).attr("cy", 17).attr("r", 6.5).attr("fill", f)); }), t => t.append("deep ", el("b", null, "core"), " · pale ", el("b", null, "related"), " · broken rim: not verified open · ink core: Budapest"));
  item(s(34, 34, v => { const g = v.append("g").attr("transform", "translate(17,17)"), r = 8; g.append("circle").attr("r", r).attr("fill", PAPER2).attr("stroke", INK).attr("stroke-width", .7); g.append("circle").attr("r", 1.2).attr("fill", INK);
    for (let i = 0; i < 9; i++) { const th = i / 9 * 2 * Math.PI; g.append("line").attr("x1", (r + 1) * Math.cos(th)).attr("y1", (r + 1) * Math.sin(th)).attr("x2", (r + 4) * Math.cos(th)).attr("y2", (r + 4) * Math.sin(th)).attr("stroke", INK).attr("stroke-width", .8); } }),
    t => t.append(el("b", null, "Skill"), " · tall figure = postings documenting it"));
  item(s(34, 34, v => { v.append("path").attr("d", "M2,13L32,11L32,13.6Z").attr("fill", "#7A3A26"); v.append("line").attr("x1", 2).attr("x2", 32).attr("y1", 24).attr("y2", 24).attr("stroke", "#7A3A26").attr("stroke-width", 1.4).attr("stroke-linecap", "round").attr("stroke-dasharray", "0.01 3.4"); }),
    t => t.append(el("b", null, `${ST.text}`), " links from full text · ", el("b", null, `${ST.rec}`), " from recorded lists"));
  const ab = $("#about");
  ab.append(el("p", null, `${ST.jobs} provisional inclusions (${ST.core} core, ${ST.related} related) · ${ST.held} held · model-assisted, not validated by a person.`),
    el("p", null, `New York ${ST.nyc} · Budapest ${ST.bud}: what could be checked, not market size. Budapest links are all from recorded lists.`));
}

// ------------------------------------------------------------------ locator
const loc = $("#locator"), locSvg = d3.select("#loc-svg").attr("viewBox", `0 0 ${WW} ${WH}`).attr("preserveAspectRatio", "xMidYMid meet");
const locG = locSvg.append("g"), locRect = locSvg.append("rect").attr("fill", "none").attr("stroke", VERM).attr("stroke-width", 9);
function locatorDraw() {
  locG.selectAll("*").remove(); const act = state.active;
  locG.selectAll("line").data(links).join("line").attr("x1", l => byId.get(l.s).x).attr("y1", l => byId.get(l.s).y).attr("x2", l => byId.get(l.t).x).attr("y2", l => byId.get(l.t).y)
    .attr("stroke", INK).attr("stroke-width", 2).attr("stroke-opacity", l => act.has(l.s) ? .35 : .06);
  locG.selectAll("circle").data(nodes).join("circle").attr("cx", n => n.x).attr("cy", n => n.y).attr("r", n => n.kind === "job" ? 14 : 7)
    .attr("fill", n => n.kind === "job" ? VERM : INK).attr("opacity", n => act.has(n.id) ? 1 : .15);
}
function locatorUpdate() {
  const show = Z() > 1.25 && $("#key").hidden && !narrow(); loc.hidden = !show; if (!show) return;
  const t = state.t; locRect.attr("x", -t.x / t.k).attr("y", -t.y / t.k).attr("width", stageW / t.k).attr("height", stageH / t.k);
}
loc.addEventListener("click", e => { const b = loc.getBoundingClientRect(), s = Math.min(b.width / WW, b.height / WH), ox = (b.width - WW * s) / 2, oy = (b.height - WH * s) / 2;
  const wx = (e.clientX - b.left - ox) / s, wy = (e.clientY - b.top - oy) / s, k = state.t.k;
  svg.transition().duration(500).ease(d3.easeCubicInOut).call(zoom.transform, d3.zoomIdentity.translate(stageW / 2 - wx * k, stageH / 2 - wy * k).scale(k)); });

// ------------------------------------------------------------------ start
function resize() {
  const wasFit = Math.abs(Z() - 1) < 1e-6;
  measureBar(); setExtent();
  if (wasFit) svg.call(zoom.transform, fitTransform()); else render();
}
window.addEventListener("resize", () => { clearTimeout(resize.t); resize.t = setTimeout(resize, 80); });
new ResizeObserver(() => { const h = $("#bar").offsetHeight; if (h !== BAR && state.active) resize(); }).observe($("#bar"));
Promise.all(['400 40px "Six Caps"', "italic 400 14px Spectral", "400 14px Spectral", "500 14px Spectral", "italic 300 14px Spectral"].map(f => document.fonts.load(f))).catch(() => {}).then(() => {
  wcache.clear(); measureBar(); setExtent();
  state.active = new Set(nodes.map(n => n.id));
  svg.call(zoom.transform, fitTransform());
  applyFilters(); locatorDraw();
  const h = decodeURIComponent(location.hash.slice(1)), m = h.match(/^(job|skill)=(.+)$/);
  if (m && (byId.has(m[2]) || HELD[m[2]])) select(m[2], { fly: true });
  document.documentElement.dataset.ready = "1";
});
window.__atlas = { state, zoom, svg, byId, select, Z, fitTransform, ST, filtered };
})();
