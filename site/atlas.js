/* The Data Visualization Job Landscape — Budapest & New York City. Interactive atlas (v3).
   Positions, routes and evidence are precomputed in data/atlas-data.js (see build/). Nothing here
   moves a node: zoom and pan change the view, filters fade, selection highlights.
   Every figure shown is computed from the data at load; record text is inserted with textContent only. */
(() => {
"use strict";
const D = window.ATLAS_DATA;
// Time, place and advertised pay come from a separate research layer (research/context/build_context.py → data/context-data.js).
const CX = window.ATLAS_CONTEXT || { records: {}, summary: null, costs: {}, boroughs: [] };
const CR = id => (CX.records || {})[id] || { time: {}, place: {}, pay: {} };
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], MONL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const dShort = d => d ? `${+d.slice(8, 10)} ${MON[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}` : "";
const dLong = d => d ? `${+d.slice(8, 10)} ${MONL[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}` : "";
const hasPay = id => (CR(id).pay || {}).status === "disclosed";
const INK = "#1B1F26", PAPER = "#DCE6EE", PAPER2 = "#F1F5F9", VERM = "#D7262E", VERM_T = "#F3A9A6", SLATE = "#2C3A4E";
const VERM_TX = "#B3141E";                         // the same vermilion, deepened for small text (4.6:1 on paper; marks keep VERM)
const RM = matchMedia("(prefers-reduced-motion: reduce)"), dur = ms => RM.matches ? 0 : ms;
const FSHORT = { BIR: "Dashboards", DAI: "Analysis", EDV: "Editorial", IVD: "Interactive" };   // plain button names for the proposed families
const WW = D.world.w, WH = D.world.h;
const MINPX = 12;                                  // no reading text below this on screen

// ------------------------------------------------------------------ data indexes
const nodes = D.nodes, links = D.links;
const byId = new Map(nodes.map(n => [n.id, n]));
const jobsN = nodes.filter(n => n.kind === "job"), skillsN = nodes.filter(n => n.kind === "skill");
const linksOf = d3.group(links, l => l.s), linksTo = d3.group(links, l => l.t);
const HELD = Object.fromEntries(D.held.map(h => [h.id, h]));
const REC = id => D.jobs[id] || HELD[id];
// display tidy-up only (the data file is unchanged): a stray space before a comma in one employer's title
for (const r of Object.values(D.jobs)) r.title = r.title.replace(/\s+,/g, ",");
const neighbours = new Map();
for (const j of jobsN) {
  const m = new Map();
  for (const l of linksOf.get(j.id) || []) for (const l2 of linksTo.get(l.t)) if (l2.s !== j.id) { if (!m.has(l2.s)) m.set(l2.s, []); m.get(l2.s).push(l.t); }
  neighbours.set(j.id, m);
}
// ------------------------------------------------------------------ closest roles (documented overlap only)
// Two postings are compared only on the visualization skills documented for both. Each skill is weighted by how
// rare it is in the sample (idf = ln(postings / postings naming it)), so sharing Svelte says more than sharing Power BI.
// Score = cosine overlap of the two weighted skill sets (0–1; 1 = exactly the same documented skills).
// Ties are listed other-city first, then other role type, then by title. Nothing here is inferred beyond the links.
const TOPK = 5, RARE = 4;
const IDF = new Map(skillsN.map(s => [s.id, Math.log(jobsN.length / s.df)]));
const NORM = new Map(jobsN.map(j => [j.id, Math.hypot(...(linksOf.get(j.id) || []).map(l => IDF.get(l.t)))]));
const SIMS = new Map();
for (const j of jobsN) {
  const R0 = REC(j.id);
  const arr = [...neighbours.get(j.id).entries()].map(([o, sh]) => {
    const R1 = REC(o), s = sh.reduce((a, t) => a + IDF.get(t) ** 2, 0) / (NORM.get(j.id) * NORM.get(o));
    return { id: o, sim: s, shared: sh, cross: R1.city !== R0.city, otherRole: R1.family !== R0.family, same: s > 1 - 1e-9 };
  });
  arr.sort((a, b) => b.sim - a.sim || (b.cross - a.cross) || (b.otherRole - a.otherRole) || REC(a.id).title.localeCompare(REC(b.id).title));
  SIMS.set(j.id, arr);
}
const closest = id => (SIMS.get(id) || []).slice(0, TOPK);
// A tie is meaningful when it rests on two or more documented skills, or on a rare one (named in RARE or fewer postings).
// Sharing one widely named skill (Power BI, Dashboard development…) is a weak tie: it is still listed by rank, but never
// presented as a match in the other city and never traced with a travelling line.
const DFM = new Map(skillsN.map(s => [s.id, s.df]));
const strongTie = c => c.shared.length >= 2 || c.shared.some(t => DFM.get(t) <= RARE);
// the closest posting in the other city with a meaningful tie, when it falls outside the first five (none is manufactured)
const crossExtra = id => { const all = SIMS.get(id) || [], i = all.findIndex(c => c.cross && strongTie(c)); return i >= TOPK ? { c: all[i], rank: i + 1 } : null; };
const litNear = id => { const x = crossExtra(id); return x ? [...closest(id), x.c] : closest(id); };
const famLabel = c => (D.families[c] || {}).label || c;
const famShort = c => FSHORT[c] || c;
// "RELATED/IVD" → "Related (Interactive)"; "HOLD" → "Held"
const plainLevel = s => { const [lv, f] = String(s || "").split("/"); const w = { CORE: "Core", RELATED: "Related", HOLD: "Held" }[lv] || lv; return f ? `${w} (${famShort(f)})` : w; };
const cityName = c => c === "NYC" ? "New York" : c;
const EVL = { "full text": "Saved description", "recorded": "Recorded list", "recorded excerpt": "Recorded excerpt", "recorded (preferred)": "Recorded list · preferred" };
// open status, as the original collection records support it (see research/OPEN_STATUS_VERIFICATION.md)
const VSHORT = { verified_open_at_capture: "verified open at capture", verified_open: "open when collected (page read)", captured_live_feed: "captured November 2026", served_unconfirmed: "open status not confirmed", prior_phase: "open status not confirmed", snippet_only: "seen only as a listing" };
const VLONG = { verified_open_at_capture: "Listed on the employer's live job board when collected", verified_open: "Page read and listed as open when collected",
  captured_live_feed: "Captured from the City of New York's live jobs feed; open status not established", served_unconfirmed: "Page available when collected; open status not confirmed",
  prior_phase: "Collected in an earlier round; open status not confirmed", snippet_only: "Seen only as a search listing; open status not confirmed" };
// source channel codes from the collection → plain names
const channel = c => { const m = /^([A-Za-z_ ]+)\((.+)\)$/.exec(c || ""); if (c === "socrata") return "City of New York jobs listings"; if (c === "greenhouse") return "The New York Times careers site (Greenhouse)";
  if (!m) return c || ""; const [, k, v] = m; return /mirror/i.test(k) ? `${v} (job site)` : /ATS/i.test(k) ? `Employer application site (${v})` : /site/i.test(k) ? `Employer website (${v})` : `${v} (job board)`; };
// location notes from geocoding → plain text
const place = (g, r) => { let m; if ((m = /^Location field states the city\. \((.+)\)$/.exec(g || ""))) return `${m[1]}, New York (stated in the posting)`;
  if ((m = /^Street address resolved to a borough\. \((.+)\)$/.exec(g || ""))) return `${m[1]}, New York (from the posting's address)`;
  if (/pending/i.test(g || "")) return `New York City (${r.employer} operates only within the city; no street address given)`; return g; };
// shorthand in the reading of the evidence → words
const reading = t => (t || "").replace(/>=\s*3/g, "three or more").replace(/\b2 duty statements\b/g, "two duty statements").replace(/\b3 duty statements\b/g, "three duty statements")
  .replace(/\b2 duties\b/g, "two duties").replace(/\b2nd duty\b/g, "a second duty").replace(/\bincl\./g, "including");
const verified = id => ["verified_open_at_capture", "verified_open"].includes(REC(id).verification);
const short = (s, n) => s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
const strata = r => r.city === "Budapest" ? "Budapest · private employer" : r.stratum === "government" ? "New York · city agency" : "New York · private employer";
const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const word = n => n < 20 ? WORDS[n] : TENS[Math.floor(n / 10)] + (n % 10 ? "-" + WORDS[n % 10] : "");
const cap = s => s[0].toUpperCase() + s.slice(1);

// ------------------------------------------------------------------ figures (all computed, none typed in)
const ST = (() => {
  const J = jobsN.map(n => REC(n.id));
  return { jobs: J.length, core: J.filter(r => r.level === "CORE").length, related: J.filter(r => r.level === "RELATED").length,
    nyc: J.filter(r => r.city === "NYC").length, gov: J.filter(r => r.stratum === "government").length, bud: J.filter(r => r.city === "Budapest").length,
    text: links.filter(l => l.ev === "text").length, rec: links.filter(l => l.ev !== "text").length, skills: skillsN.length, held: D.held.length,
    budText: links.filter(l => REC(l.s).city === "Budapest" && l.ev === "text").length,
    nycPreserved: J.filter(r => r.city === "NYC" && r.source.kind === "preserved").length,
    decided: J.filter(r => r.classified_by === "researcher decision").length,
    nyt: J.filter(r => r.city === "NYC" && /New York Times/.test(r.employer)).length,
    budChannels: new Set(J.filter(r => r.city === "Budapest").map(r => r.source_channel)).size,
    day: (() => { const ds = [...new Set(J.map(r => r.capture_date).filter(Boolean))]; return ds.length === 1 ? dLong(ds[0]) : ""; })(),
    payN: J.filter(r => hasPay(r.id)).length, payGov: J.filter(r => hasPay(r.id) && r.stratum === "government").length, payNyt: J.filter(r => hasPay(r.id) && /New York Times/.test(r.employer)).length,
    month: (() => { const ds = J.map(r => r.capture_date).filter(Boolean).sort(); if (!ds.length) return "";
      const f = d => new Date(d.slice(0, 7) + "-01T00:00:00").toLocaleString("en-GB", { month: "long", year: "numeric" }); return f(ds[0]) === f(ds[ds.length - 1]) ? f(ds[0]) : `${f(ds[0])} – ${f(ds[ds.length - 1])}`; })(),
  };
})();

// ------------------------------------------------------------------ geometry
const RU = 13;                                                       // uniform posting radius (world units)
const jrDoc = n => (5 + 4.6 * Math.sqrt(n.deg)) * 1.45;              // size by documented skills (documentation, not demand)
const sr = n => (2.6 + 1.9 * Math.sqrt(n.df)) * 1.27;
const ALLF = { city: "all", levels: ["CORE", "RELATED"], fams: Object.keys(D.families) };
const state = { city: "all", levels: new Set(ALLF.levels), fams: new Set(ALLF.fams), size: "uniform", selected: null, hover: null, t: d3.zoomIdentity, k0: 1, pay: "all" };
const jr = n => state.size === "uniform" ? RU : (n.deg ? jrDoc(n) : 7.25);
const filtered = () => state.city !== "all" || state.levels.size < 2 || state.fams.size < ALLF.fams.length || state.pay !== "all";

// ------------------------------------------------------------------ DOM
const svg = d3.select("#map"), defs = d3.select("#defs"), world = d3.select("#world");
const gStr = d3.select("#strands"), gPoster = d3.select("#poster"), gGly = d3.select("#glyphs"), gLab = d3.select("#labels");
const $ = s => document.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
let BAR = 50, stageW = innerWidth, stageH = innerHeight - BAR;
function measureBar() { BAR = $("#bar").offsetHeight; document.documentElement.style.setProperty("--bar", BAR + "px"); stageW = innerWidth; stageH = innerHeight - BAR; }

{ const c = document.createElement("canvas"); c.width = c.height = 220; const x = c.getContext("2d"), im = x.createImageData(220, 220);
  let s = 7; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = 0; i < im.data.length; i += 4) { const v = 150 + rnd() * 105; im.data[i] = v * .93; im.data[i + 1] = v * .97; im.data[i + 2] = v; im.data[i + 3] = rnd() * 34; }
  x.putImageData(im, 0, 0); $("#grain").style.backgroundImage = `url(${c.toDataURL()})`; }
const hatch = (id, col) => { const p = defs.append("pattern").attr("id", id).attr("patternUnits", "userSpaceOnUse").attr("width", 3.2).attr("height", 3.2).attr("patternTransform", "rotate(45)");
  p.append("rect").attr("width", 3.2).attr("height", 3.2).attr("fill", PAPER2); p.append("rect").attr("width", 1.5).attr("height", 3.2).attr("fill", col); };
hatch("hC", VERM); hatch("hR", VERM_T);

// ------------------------------------------------------------------ strands (world space, non-scaling strokes)
links.forEach((l, i) => {
  const a = l.route[0], b = l.route[l.route.length - 1];
  const g = defs.append("linearGradient").attr("id", "g" + i).attr("gradientUnits", "userSpaceOnUse").attr("x1", a[0]).attr("y1", a[1]).attr("x2", b[0]).attr("y2", b[1]);
  g.append("stop").attr("offset", 0).attr("stop-color", VERM); g.append("stop").attr("offset", .45).attr("stop-color", "#7E2433"); g.append("stop").attr("offset", 1).attr("stop-color", SLATE);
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
    const g = d3.select(this), r = jr(n), R = REC(n.id), core = R.level === "CORE", col = core ? VERM : VERM_T;
    g.append("circle").attr("class", "hit").attr("r", r + 7).attr("fill", "transparent");
    g.append("circle").attr("class", "sel").attr("r", r + 6);
    g.append("circle").attr("r", r + 3.6).attr("fill", PAPER);
    // petals: one per documented skill, turned toward it (geometry unchanged)
    const ls = (linksOf.get(n.id) || []).map(l => { const p = l.route[Math.min(3, l.route.length - 1)]; return { l, th: Math.atan2(p[1] - n.y, p[0] - n.x) }; }).sort((a, b) => a.th - b.th);
    const k = ls.length; let petals = [];
    if (k) {
      const step = 2 * Math.PI / k; let sx = 0, sy = 0;
      ls.forEach((o, i) => { const off = o.th - i * step; sx += Math.cos(off); sy += Math.sin(off); });
      const base = Math.atan2(sy, sx), gap = k > 1 ? Math.min(.16, step * .12) : 0;
      petals = ls.map((o, i) => { const c = base + i * step + Math.PI / 2;
        return { text: o.l.ev === "text", d: arc({ innerRadius: r * .34, outerRadius: r, startAngle: c - step / 2 + gap / 2, endAngle: c + step / 2 - gap / 2, cornerRadius: .8 }) }; });
    }
    // Progressive complexity. Both layers share the radial form; they differ only in what is legible at their size.
    //  overview (gl-ov): solid petals; level by fill (Related: pale + a full-strength vermilion rim, so it holds against the paper);
    //                    city by a large ink centre. No evidence texture, no verification rim.
    //  detail   (gl-det, fades in with zoom): the full glyph — hatched recorded petals, broken rim if not verified,
    //                    ink centre for Budapest, ring centre for NYC agencies.
    const draw = (cls, detail) => {
      const h = g.append("g").attr("class", cls);
      h.append("circle").attr("r", r + 2.6).attr("fill", "#F8FAFC");
      if (!k) h.append("circle").attr("r", r).attr("fill", col);
      for (const p of petals) { const solid = !detail || p.text;
        h.append("path").attr("d", p.d).attr("fill", solid ? col : `url(#${core ? "hC" : "hR"})`).attr("stroke", solid ? "none" : col).attr("stroke-width", .6); }
      h.append("circle").attr("r", r + 1.6).attr("fill", "none").attr("stroke", VERM)
        .attr("stroke-width", detail ? (core ? 1 : 1.3) : (core ? 1.2 : 2.2)).attr("stroke-dasharray", detail && !verified(n.id) ? "2 2" : null);
      if (R.city === "Budapest") h.append("circle").attr("r", detail ? Math.max(2.4, r * .3) : r * .42).attr("fill", INK);
      else if (detail && R.stratum === "government") h.append("circle").attr("r", Math.max(1.6, r * .2)).attr("fill", "none").attr("stroke", INK).attr("stroke-width", .8);
    };
    draw("gl-ov", false); draw("gl-det", true);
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
const noteReq = g => { let r = 0; g.selectAll("text, tspan").each(function () { if (this.closest(".compact .sent") || (this.classList && this.classList.contains("sent") && gPoster.classed("compact")) || getComputedStyle(this).display === "none") return;
  const fs = parseFloat(this.getAttribute("font-size")); if (!fs) return; const caps = /^[^a-z]*$/.test(this.textContent); r = Math.max(r, (caps ? 11.2 : 12.1) / fs); }); return r; };
const ptxt = (g, x, y, t, o = {}) => g.append("text").attr("class", o.six ? "six" : "sp").attr("x", x).attr("y", y).attr("font-size", o.fs || 12)
  .attr("font-style", o.it ? "italic" : null).attr("font-weight", o.w || null).attr("text-anchor", o.a || "start").attr("fill", o.c || INK)
  .attr("letter-spacing", o.ls || null).text(t);
const T = gPoster.append("g").attr("class", "title");
ptxt(T, 1862, 190, "THE DATA VISUALIZATION", { six: 1, fs: 172, a: "end" });
ptxt(T, 1862, 350, "JOB LANDSCAPE", { six: 1, fs: 172, a: "end" });
const dek = NOTE(1862, 404, 26, false);
ptxt(dek, 1862, 404, "Budapest & New York City", { fs: 26, it: 1, a: "end" }).classed("full", true);
ptxt(dek, 1862, 402, "Budapest & New York City", { fs: 21, it: 1, a: "end" }).classed("co", true);
ptxt(dek, 1862, 436, `${ST.jobs} job postings recorded on ${ST.day || ST.month}`, { fs: 17, a: "end", c: "#353C46" }).classed("full", true);
// narrow screens: the same facts in one short line at the subtitle's size, so the block stays compact beside the network
ptxt(dek, 1862, 428, `${ST.jobs} postings · ${ST.day ? dShort(D.jobs[Object.keys(D.jobs)[0]].capture_date) : ST.month}`, { fs: 21, a: "end", c: "#353C46" }).classed("co", true);
ptxt(dek, 1862, 470, "Each job is linked to the visualization skills named in its advertisement.", { fs: 15, a: "end", c: "#353C46" }).classed("sent", true);
ptxt(dek, 1862, 490, "Jobs that share skills sit close together; the layout is not a map.", { fs: 15, a: "end", c: "#353C46" }).classed("sent", true);
ptxt(dek, 1862, 520, "Click a job to see its evidence, pay and closest roles.", { fs: 15, it: 1, a: "end", c: VERM_TX }).classed("sent", true);
// The poster carries no names for shapes in the network: visitors read its structure from the data-derived skill labels.
// One factual note remains: the posting that documents no visualization skill and so has no links.
const nLone = NOTE(84, 66, 14, true);
function writeNotes() {
  nLone.selectAll("*").remove();
  const lone = jobsN.find(n => n.lone);
  // the whole note is .sent, so on narrow screens it drops out entirely instead of leaving "…skill:" dangling
  if (lone) ptxt(nLone, 84, 66, "One posting names no visualization skill, so it has no links.", { fs: 14, it: 1 }).classed("sent", true);
}
writeNotes();

// ---- reserved title zone. The title and subtitle text boxes (plus a margin) may not be entered by any annotation,
// and annotations stay on screen. Measured on the real text boxes at every render, so it holds at any viewport or
// browser zoom. A colliding note first slides aside (a little), then drops to its sentences' essentials, and only then
// steps out.
// Nothing here moves a node.
function placeNotes(pn, pt) {
  if (!pn) return;
  const t = state.t, pad = 16, X0 = 8, X1 = stageW - 8, maxShift = 160 * t.k;
  const box = e => e.getBoundingClientRect();
  const shown = e => e.getClientRects().length && getComputedStyle(e).display !== "none";
  const zone = pt ? [...T.selectAll("text").nodes(), ...dek.selectAll("text").nodes()].filter(shown).map(box).filter(r => r.width)
    .map(r => ({ l: r.left - pad, r: r.right + pad, t: r.top - pad, b: r.bottom + pad })) : [];
  const hits = (rs, dx) => rs.some(r => zone.some(z => r.left + dx < z.r && z.l < r.right + dx && r.top < z.b && z.t < r.bottom));
  for (const o of notes) {
    if (o.g === dek || !o.g.classed("fades")) continue;
    o.g.attr("visibility", null); let placed = false;
    for (const tight of [false, true]) {
      o.g.classed("tight", tight).attr("transform", o.tf);
      const rs = o.g.selectAll("text").nodes().filter(shown).map(box).filter(r => r.width);
      if (!rs.length) { placed = true; break; }
      const L = Math.min(...rs.map(r => r.left)), R = Math.max(...rs.map(r => r.right));
      let dx = L < X0 ? X0 - L : R > X1 ? X1 - R : 0;
      // slide away from the title column (it sits at the right), only as far as needed
      for (const r of rs) for (const z of zone) if (r.left + dx < z.r && z.l < r.right + dx && r.top < z.b && z.t < r.bottom) dx = Math.min(dx, z.l - r.right);
      if (Math.abs(dx) <= maxShift && L + dx >= X0 - .5 && R + dx <= X1 + .5 && !hits(rs, dx)) {
        if (dx) o.g.attr("transform", `translate(${dx / t.k},0)` + (o.tf ? " " + o.tf : ""));
        placed = true; break;
      }
    }
    if (!placed) o.g.classed("tight", false).attr("visibility", "hidden");
  }
}

// ------------------------------------------------------------------ zoom
const zoom = d3.zoom().on("zoom", e => { state.t = e.transform; render(); });
svg.call(zoom).on("dblclick.zoom", null);
// at overview the legend and sample note sit in a band above the bar; the composition is fitted above it
// at ≥1150 px the legend and the note sit in a band above the bar; reserve their measured height (they wrap at some widths)
function band() {
  if (innerWidth < 1150) return 0;
  const l = $("#legend"), a = $("#about"), hl = l.hidden, ha = a.hidden; l.hidden = false; a.hidden = false;
  const h = Math.max(l.offsetHeight, a.offsetHeight) + 10; l.hidden = hl; a.hidden = ha; return h;
}
// below 1150 px the legend (and, from 700 px, the sample note) sit above the network instead; reserve that room
function topBand() {
  if (innerWidth >= 1150) return 0;
  const l = $("#legend"), a = $("#about"), hl = l.hidden, ha = a.hidden; l.hidden = false; a.hidden = innerWidth < 700;
  const h = l.offsetHeight + (a.hidden ? 0 : a.offsetHeight) + 22; l.hidden = hl; a.hidden = ha; return h;
}
// the content box in world units: every node (with a glyph margin), the title block and the poster note
let CB = null;
function contentBox() {
  if (CB) return CB;
  const m = 30; let x0 = d3.min(nodes, n => n.x) - m, x1 = d3.max(nodes, n => n.x) + m, y0 = d3.min(nodes, n => n.y) - m, y1 = d3.max(nodes, n => n.y) + m, ok = true;
  for (const g of [T, dek, nLone]) { const b = g.node().getBBox(); if (!b.width) { ok = false; continue; } x0 = Math.min(x0, b.x); x1 = Math.max(x1, b.x + b.width); y0 = Math.min(y0, b.y); y1 = Math.max(y1, b.y + b.height); }
  const box = { x0: x0 - 12, y0: y0 - 12, x1: x1 + 12, y1: y1 + 12 }; if (ok) CB = box; return box;
}
const fitK = () => { const B = contentBox(); return Math.min(stageW / (B.x1 - B.x0), (stageH - band() - topBand()) / (B.y1 - B.y0)); };
function fitTransform() { const tb = topBand(), h = stageH - band() - tb, B = contentBox(), k = fitK();
  return d3.zoomIdentity.translate((stageW - (B.x1 - B.x0) * k) / 2 - B.x0 * k, tb + (h - (B.y1 - B.y0) * k) / 2 - B.y0 * k).scale(k); }
function setExtent() { state.k0 = fitK(); zoom.scaleExtent([state.k0 * .8, state.k0 * 10]).translateExtent([[-WW * .35, -WH * .35], [WW * 1.35, WH * 1.35]]); }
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
  for (const o of notes) { const s = Math.max(1, noteReq(o.g) / t.k); o.tf = s > 1.0001 ? `translate(${o.ax},${o.ay}) scale(${s}) translate(${-o.ax},${-o.ay})` : null; o.g.attr("transform", o.tf); }
  const fade = (a, b) => Math.max(0, Math.min(1, 1 - (z - a) / (b - a)));
  // phones: the remaining poster note would collide with the title
  const pn = innerWidth < 600 ? 0 : fade(1.25, 1.55), pt = fade(1.6, 2.1);
  gPoster.selectAll(".fades").attr("opacity", pn).attr("display", pn ? null : "none");
  // progressive glyphs: the simple overview mark gives way to the full radial glyph as it becomes legible
  const dz = Math.max(0, Math.min(1, (z - 1.45) / .4));
  gGly.selectAll(".gl-det").attr("opacity", dz).attr("display", dz > 0 ? null : "none");
  gGly.selectAll(".gl-ov").attr("opacity", 1 - dz).attr("display", dz < 1 ? null : "none");
  placeNotes(pn, titleBlock());
  overlays();
  locatorUpdate(); updateReset();
  if (!raf) raf = requestAnimationFrame(() => { raf = 0; placeLabels(); });
}

// ------------------------------------------------------------------ overlays: legend + sample note at overview, context note when filtered
function overlays() {
  const wide = innerWidth >= 1150, ov = overview(), ins = !$("#inspector").hidden, key = !$("#key").hidden || !$("#why").hidden || !$("#pay").hidden;
  const l = $("#legend"), a = $("#about");
  l.hidden = !(ov && !ins && !key && !filtered());
  a.hidden = !(ov && !key && !filtered() && (wide || (innerWidth >= 700 && !ins)));
  a.style.top = !wide && !l.hidden ? (l.offsetHeight + 16) + "px" : "";
  $("#context").hidden = !filtered() || key;
  { const side = innerWidth >= 900 ? ["#inspector", "#pay", "#key", "#why"].map(s => $(s)).filter(e => !e.hidden).map(e => e.getBoundingClientRect().left) : [];
    $("#context").style.right = side.length ? Math.max(14, innerWidth - Math.min(...side) + 14) + "px" : ""; }
  titleBlock();
}
// The title block fades out as you zoom in, and it yields to any open side panel (record, About the data, personal
// note): if any of its text would come within 12 px of the panel, the whole block is hidden until the panel closes or
// no longer overlaps. Measured on the real text boxes, so it holds at every width and zoom.
function titleBlock() {
  const z = Z(), pt = Math.max(0, Math.min(1, 1 - (z - 1.6) / .5));
  T.attr("opacity", pt).attr("display", pt ? null : "none"); dek.attr("opacity", pt).attr("display", pt ? null : "none");
  if (!pt) return 0;
  const panels = ["#inspector", "#key", "#why", "#pay"].map(s => $(s)).filter(e => e && !e.hidden).map(e => e.getBoundingClientRect());
  if (!panels.length) return pt;
  const pad = 12, texts = [...T.selectAll("text").nodes(), ...dek.selectAll("text").nodes()].filter(e => e.getClientRects().length && getComputedStyle(e).display !== "none");
  const meets = texts.map(e => e.getBoundingClientRect()).some(r => r.width && panels.some(p => r.left < p.right + pad && p.left - pad < r.right && r.top < p.bottom + pad && p.top - pad < r.bottom));
  if (meets) { T.attr("display", "none"); dek.attr("display", "none"); return 0; }
  return pt;
}

// ------------------------------------------------------------------ filters & focus
const activeDf = sid => (linksTo.get(sid) || []).filter(l => state.active.has(l.s)).length;
function isActiveJob(n) { const r = REC(n.id); return (state.city === "all" || r.city === state.city) && state.levels.has(r.level) && state.fams.has(r.family) && (state.pay === "all" || hasPay(n.id)); }
function dimTicks() { gGly.selectAll("line.tick").classed("dim", function () { return !state.active.has(this.dataset.job); }); }
function applyFilters() {
  motionEnd();
  const act = new Set(jobsN.filter(isActiveJob).map(n => n.id));
  for (const s of skillsN) if ((linksTo.get(s.id) || []).some(l => act.has(l.s))) act.add(s.id);
  state.active = act;
  glyphSel.classed("off", n => !act.has(n.id));
  strandSel.classed("off", l => !act.has(l.s));
  dimTicks();
  const nj = jobsN.filter(n => act.has(n.id)).length;
  const st = $("#status"); st.textContent = "";
  st.append(el("b", null, `${nj} of ${ST.jobs}`), " postings shown", document.createElement("br"),
    filtered() ? "skill records count these" : `recorded ${ST.day || ST.month || ""}`.trim());
  writeContext(nj); writeNotes(); render(); setFocus(); locatorDraw(); updateOutside();
  if (state.selected && byId.get(state.selected) && byId.get(state.selected).kind === "skill") select(state.selected, { keepView: true, still: true });   // a filter refreshes the record; it does not replay motion
}
function filterParts() {
  const parts = [];
  if (state.city !== "all") parts.push(cityName(state.city) + " only");
  if (state.levels.size < 2) parts.push([...state.levels][0] === "CORE" ? "core inclusions" : "related inclusions");
  if (state.fams.size < ALLF.fams.length) parts.push(state.fams.size ? [...state.fams].map(famShort).join(", ") : "no role type selected");
  if (state.pay !== "all") parts.push("salary disclosed");
  return parts;
}
function writeContext(nj) {
  const c = $("#context"); c.textContent = "";
  if (!filtered()) return;
  const parts = filterParts();
  const act = jobsN.filter(n => state.active.has(n.id)), ml = links.filter(l => state.active.has(l.s)), mt = ml.filter(l => l.ev === "text").length;
  const c1 = el("div", "c1"), c2 = el("div", "c2");
  c1.append(el("div", "eyebrow", parts.join(" · ")), el("div", "big", `${nj} of ${ST.jobs} postings shown`));
  c2.append(el("p", null, `A skill's record counts these ${nj} postings next to the whole sample. ${ml.length} links: ${mt} from saved descriptions, ${ml.length - mt} from recorded lists.`));
  if (state.pay !== "all") c2.append(el("p", "warn", `${ST.payN} of the ${ST.jobs} postings state a salary — all in New York. No Budapest posting does in the material preserved, so pay cannot be compared between the cities. A missing salary is not a zero, and it does not change a posting's inclusion.`));
  else if (act.length && act.every(n => REC(n.id).city === "Budapest")) c2.append(el("p", "warn", `All ${ST.bud} Budapest postings were recorded by hand from ${word(ST.budChannels)} job boards and employer sites; no description was saved. Fewer links here reflect documentation, not what employers ask for.`));
  else if (state.city === "NYC") c2.append(el("p", "warn", `${ST.gov} of these ${ST.nyc} are City of New York agency jobs and ${ST.nyt} are at The New York Times, so this is not a cross-section of the New York market. Differences between the cities reflect sources and documentation, not demand.`));
  c.append(c1, c2);
}
// ------------------------------------------------------------------ motion: existing lines grow along their stored routes
// Only on selection (and the optional "how the network is built" sequence in About the data). Every moving line is an existing
// documented link in its own evidence style (solid / dotted); no node moves and nothing is added. When a motion ends, or is
// interrupted by any change of focus, filter or selection, every line and mark is restored exactly. Off under reduced motion.
const MO = { run: null }, MDIM = .16, MFADE = 180, mClamp = x => x < 0 ? 0 : x > 1 ? 1 : x;
const mGeo = new Map(), mNodeEl = new Map();
strandSel.each(function (l) {
  const r = l.route, C = [0]; for (let i = 1; i < r.length; i++) C.push(C[i - 1] + Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]));
  const n = r.length - 1, cut = [0, Math.round(n * .25), Math.round(n * .5), Math.round(n * .75), n], text = l.ev === "text";
  mGeo.set(l.i, { g: this, r, C, L: C[n], segs: [...this.querySelectorAll("path")].map((p, k) => ({ p, d0: p.getAttribute("d"), lo: text ? C[cut[k]] : 0, hi: text ? C[cut[k + 1]] : C[n], dotted: !text })) });
});
glyphSel.each(function (n) { mNodeEl.set(n.id, this); });
const mAt = (s, x) => { let i = d3.bisectRight(s.C, x) - 1; i = Math.max(0, Math.min(s.C.length - 2, i)); const t = (x - s.C[i]) / (s.C[i + 1] - s.C[i] || 1), a = s.r[i], b = s.r[i + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
function mShow(s, a, b, fromSkill) {     // route[0] is the posting, the last point the skill
  for (const g of s.segs) {
    const lo = Math.max(a, g.lo), hi = Math.min(b, g.hi);
    if (hi - lo < .01) { g.p.setAttribute("d", ""); continue; }
    const pts = [mAt(s, lo)]; for (let i = 0; i < s.C.length; i++) if (s.C[i] > lo && s.C[i] < hi) pts.push(s.r[i]); pts.push(mAt(s, hi));
    if (g.dotted && fromSkill) pts.reverse();          // dots stay anchored at the line's origin instead of crawling
    g.p.setAttribute("d", "M" + pts.join("L"));
  }
}
const mGrow = (s, p, fromSkill) => fromSkill ? mShow(s, s.L * (1 - p), s.L, true) : mShow(s, 0, s.L * p, false);
const mLabs = id => gLab.selectAll("g.lab").filter(function () { return this.dataset.id === id; }).nodes();
const mSettled = el => { const o = el.style.opacity; el.style.opacity = ""; const v = +getComputedStyle(el).opacity; el.style.opacity = o; return v; };
function motionEnd(done) {
  const r = MO.run; if (!r) return; MO.run = null; cancelAnimationFrame(r.raf);
  // completed: the final frame is applied first, so handing back to CSS starts no fade. Interrupted: CSS settles it in .22s.
  if (done) void document.body.offsetWidth;            // one style flush for the whole page
  for (const k of r.lines) { if (k.fade) k.s.g.style.opacity = ""; else for (const g of k.s.segs) g.p.setAttribute("d", g.d0); }
  for (const n of r.nodes) { n.el.style.opacity = ""; for (const lb of n.labs) lb.style.opacity = ""; }
  if (r.after) r.after(); svg.classed("moving", false);
}
function mFrame(r, t) {     // writes only what changed since the last frame
  for (const k of r.lines) {
    if (k.fade) { const v = k.to * mClamp((t - k.at) / MFADE); if (v !== k.v) { k.v = v; k.s.g.style.opacity = v; } continue; }
    const p = k.ease(mClamp((t - k.start) / k.dur)); if (p === k.p) continue; k.p = p;
    if (p >= 1) for (const g of k.s.segs) g.p.setAttribute("d", g.d0); else mGrow(k.s, p, k.fromSkill);
  }
  for (const n of r.nodes) { const p = mClamp((t - n.at) / MFADE); if (p === n.p) continue; n.p = p; n.el.style.opacity = n.from + (n.to - n.from) * p; for (const lb of n.labs) lb.style.opacity = p; }
  if (r.each) r.each(t);
}
// a motion ends when its last line has arrived and its last mark has faded in
const mEnd = r => Math.max(0, ...r.lines.map(k => k.fade ? k.at + MFADE : k.start + k.dur), ...r.nodes.map(n => n.at + MFADE));
function mPlay(r) {
  r.end = mEnd(r); MO.run = r; svg.classed("moving", true); r.t0 = performance.now(); mFrame(r, 0);     // first frame before paint: no flash of the end state
  const tick = () => { if (MO.run !== r) return; const t = performance.now() - r.t0; mFrame(r, t); if (t < r.end) r.raf = requestAnimationFrame(tick); else motionEnd(true); };
  r.raf = requestAnimationFrame(tick);
}
const mBegin = () => { motionEnd(); svg.classed("moving", true); };   // settled opacities are read with transitions off
function mNodeIn(nodes, id, from, at) { const el = mNodeEl.get(id); if (el) nodes.push({ el, from, to: mSettled(el), at, labs: mLabs(id) }); }
// B · a posting: its own lines out to its skills, then the closest roles reached along the skills they share, closest first.
function mJob(id) {
  mBegin(); const own = linksOf.get(id) || [], mine = new Set(own.map(l => l.t)), lines = [], nodes = [], E = d3.easeCubicInOut;
  for (const l of own) lines.push({ s: mGeo.get(l.i), start: 0, dur: 320, fromSkill: false, ease: E });
  for (const t of mine) mNodeIn(nodes, t, MDIM, 240);
  let k = 0; const weak = [];
  for (const c of litNear(id)) {
    const via = (linksOf.get(c.id) || []).filter(l => mine.has(l.t));
    if (!strongTie(c)) { weak.push([c, via]); continue; }
    const start = 360 + k++ * 55; for (const l of via) lines.push({ s: mGeo.get(l.i), start, dur: 300, fromSkill: true, ease: E });
    mNodeIn(nodes, c.id, MDIM, start + 220);
  }
  // weak ties (one widely named skill) appear with the settled state, without a travelling line
  const quiet = k ? 360 + (k - 1) * 55 + 220 : 360;
  for (const [c, via] of weak) { for (const l of via) { const s = mGeo.get(l.i); lines.push({ s, fade: true, at: quiet, to: mSettled(s.g) }); } mNodeIn(nodes, c.id, MDIM, quiet); }
  return { focus: id, lines, nodes };
}
// C · a skill: every posting that mentions it, reached along its own line in one short outward gesture (order = line length only).
function mSkill(id) {
  mBegin(); const ls = linksTo.get(id) || [], lines = [], nodes = [], maxL = d3.max(ls, l => mGeo.get(l.i).L) || 1;
  for (const l of ls) { const s = mGeo.get(l.i), dur = 200 + 300 * s.L / maxL; lines.push({ s, start: 0, dur, fromSkill: true, ease: d3.easeCubicOut }); mNodeIn(nodes, l.s, MDIM, dur - 100); }
  return { focus: id, lines, nodes };
}
function motionStart(id) {
  if (!id || RM.matches || (state.hover && state.hover !== id)) return;
  const n = byId.get(id); if (!n) return;
  mPlay(n.kind === "job" ? mJob(id) : mSkill(id));
}
// A · optional: how the network is built. Each skill's lines grow out to the postings that mention it; skills enter in order
// of how many postings mention them, and a posting appears when its first line reaches it. Not a timeline. Any input ends it.
function motionIntro() {
  if (RM.matches) return;
  select(null); svg.call(zoom.transform, fitTransform()); mBegin();
  const lines = [], nodes = [], arrive = new Map(), maxL = d3.max([...mGeo.values()], s => s.L);
  skillsN.slice().sort((a, b) => b.df - a.df || a.label.localeCompare(b.label)).forEach((sk, r) => {
    const st = 300 + r * 55; mNodeIn(nodes, sk.id, 0, st);
    for (const l of linksTo.get(sk.id) || []) { const s = mGeo.get(l.i), dur = 450 + 650 * s.L / maxL; lines.push({ s, start: st, dur, fromSkill: true, ease: d3.easeQuadInOut }); arrive.set(l.s, Math.min(arrive.get(l.s) ?? Infinity, st + dur)); }
  });
  const last = d3.max(lines, k => k.start + k.dur);
  for (const j of jobsN) mNodeIn(nodes, j.id, 0, (arrive.get(j.id) ?? last) - 120);
  mPlay({ focus: null, intro: true, lines, nodes,
    each: t => { const p = mClamp((t - last + 300) / 300); gLab.style("opacity", p); nLone.style("opacity", p); },   // labels settle as the last line arrives
    after: () => { gLab.style("opacity", null); nLone.style("opacity", null); } });
}
for (const ev of ["pointerdown", "keydown", "wheel"]) window.addEventListener(ev, () => { if (MO.run && MO.run.intro) motionEnd(); }, { capture: true, passive: true });

function setFocus() {
  const f = state.hover || (state.selected && byId.has(state.selected) ? state.selected : null);
  if (MO.run && MO.run.focus !== f) motionEnd();          // hover, keyboard focus or a new selection: settle at once
  svg.classed("focus", !!f);
  const on = new Set(), near = new Set(), son = new Set(), via = new Set();
  if (f) {
    on.add(f); const n = byId.get(f);
    if (n.kind === "job") {
      for (const l of linksOf.get(f) || []) { on.add(l.t); son.add(l.i); }
      // only the closest roles stay lit, with their strands to the skills they share with this posting (the "why")
      for (const c of litNear(f)) { near.add(c.id); const sh = new Set(c.shared); for (const l of linksOf.get(c.id) || []) if (sh.has(l.t)) via.add(l.i); }
    }
    else for (const l of linksTo.get(f) || []) { on.add(l.s); son.add(l.i); }
  }
  glyphSel.classed("on", n => on.has(n.id)).classed("near", n => near.has(n.id) && !on.has(n.id)).classed("selected", n => n.id === state.selected);
  strandSel.classed("on", l => son.has(l.i)).classed("via", l => via.has(l.i) && !son.has(l.i));
  placeLabels(); updateReset();
}

// ------------------------------------------------------------------ labels: semantic zoom, collision-checked, screen space
const ctx = document.createElement("canvas").getContext("2d"), wcache = new Map();
const mt = (txt, font) => { const k = font + "|" + txt; if (!wcache.has(k)) { ctx.font = font; const m = ctx.measureText(txt); wcache.set(k, { w: m.width, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent }); } return wcache.get(k); };
function uiRects() {
  const r = [];
  for (const s of ["#inspector", "#key", "#why", "#pay", "#locator", "#results", "#legend", "#about", "#context", "#tip"]) { const e = $(s); if (e && !e.hidden) { const b = e.getBoundingClientRect(); if (b.width) r.push({ x0: b.left - 8, x1: b.right + 8, y0: b.top - 8, y1: b.bottom + 8 }); } }
  gPoster.selectAll(".pnote, .title").each(function () { if (this.getAttribute("display") === "none") return;
    d3.select(this).selectAll("text").each(function () { const b = this.getBoundingClientRect(); if (b.width) r.push({ x0: b.left - 5, x1: b.right + 5, y0: b.top - 4, y1: b.bottom + 4 }); }); });
  return r;
}
function placeLabels() {
  if (!state.active) return;
  const z = Z(), vw = stageW, vh = stageH, F = filtered();
  // a record opened outside the filter is labelled and kept clear like any shown mark
  const act = state.selected && byId.has(state.selected) && !state.active.has(state.selected) ? new Set([...state.active, state.selected]) : state.active;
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
  const nb = selN && selN.kind === "job" ? new Map(closest(sel).map((c, i) => [c.id, i])) : null;   // rank among the closest roles
  const hov = state.hover && state.hover !== sel && byId.has(state.hover) && byId.get(state.hover).kind === "job" ? state.hover : null;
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
  // posting titles: the selection and its connections first; elsewhere only when well inside the network
  let general = 0;
  const jobCands = [];
  for (const n of jobsN) {
    if (!act.has(n.id) || !onScreen(n)) continue;
    let pr = -1;
    if (n.id === sel) pr = 3000;
    else if (n.id === hov) pr = 2600;                                   // hover names the posting in place (no floating box)
    else if (nb && nb.has(n.id) && z >= 1.3) pr = 1200 + (TOPK - nb.get(n.id)) * 20;
    else if (selJobs.has(n.id) && z >= 1.5) pr = 1100;
    else if (z >= 3.2 && !sel) pr = 200 + (REC(n.id).level === "CORE" ? 40 : 0) + n.deg;
    else if (z >= 4.5) pr = 150 + n.deg;
    if (pr >= 0) jobCands.push({ n, kind: "job", pr });
  }
  jobCands.sort((a, b) => b.pr - a.pr || a.n.id.localeCompare(b.n.id));
  const capConn = TOPK, capGen = Math.round(8 + 3 * Math.min(4, z - 3));
  let conn = 0;
  for (const c of jobCands) { if (c.pr >= 2600) items.push(c); else if (c.pr >= 1100) { if (conn++ < capConn) items.push(c); } else if (general++ < capGen) items.push(c); }
  items.sort((a, b) => b.pr - a.pr || (a.n && b.n ? a.n.id.localeCompare(b.n.id) : 0));
  const out = [];
  for (const it of items) {
    if (it.kind === "skill") {
      // the name alone: how many postings name a skill is a figure in its record, not a mark on the map
      const n = it.n, x = sx(n), y = sy(n), num = "", name = n.label.replace(" (ArcGIS, Carto, QGIS)", ""), of = "", fsN = 0;
      const fsT = Math.max(13, (n.df >= 12 ? 17 : n.df >= 7 ? 15 : 14) * Math.min(1.1, Math.max(.92, ls)));
      const mT = mt(name, `italic 400 ${fsT}px Spectral`);
      const nw = 0, wT = mT.w, hT = mT.a, r = screenR(n) + 3;
      const up = mT.a + 1, dn = mT.d;
      let done = false;
      for (const d of z < 1.3 && n.df < 15 ? [0, 10, 22, 36] : [0, 10, 22, 36, 54, 78, 104]) { for (const [dx, dy, anc] of [[1, .35, "s"], [-1, .35, "e"], [1, -.25, "s"], [-1, -.25, "e"], [1, 1, "s"], [-1, 1, "e"], [1, -1, "s"], [-1, -1, "e"], [.4, -1.6, "s"], [-.4, -1.6, "e"], [.4, 1.6, "s"], [-.4, 1.6, "e"]]) {
        const ax = x + dx * (r + d), ay = y + dy * (r + d) + hT * .38, bx = anc === "s" ? ax : ax - wT, b = { x0: bx - 3, x1: bx + wT + 3, y0: ay - up - 3, y1: ay + dn + 3 };
        if (!inView(b) || hit(b) || !owns(b, n)) continue;
        add(b); out.push({ kind: "skill", id: n.id, bx, ay, nw, mTw: mT.w, fsN, fsT, num, name, of, anc, lead: d > 0 ? [x + dx * (screenR(n) - 2), y + dy * (screenR(n) - 2), anc === "s" ? bx - 2 : bx + wT + 2, ay - hT * .4] : null, hot: selSkills.has(n.id) || n.id === sel });
        done = true; break; } if (done) break; }
    } else if (it.kind === "job") {
      const n = it.n, R = REC(n.id), x = sx(n), y = sy(n), r = screenR(n) + 3, isSel = n.id === sel, isHov = n.id === hov;
      const title = short(R.title, isSel ? 70 : z >= 4 ? 56 : 42), emp = (isSel || isHov || z >= 4.5) ? short(R.employer + (R.city === "Budapest" ? " · Budapest" : ""), 60) : null;
      const f1 = isSel ? 15 : 13, m1 = mt(title, `500 ${f1}px Spectral`), m2 = emp ? mt(emp, "italic 400 12.5px Spectral") : null, w = Math.max(m1.w, m2 ? m2.w : 0);
      const up = m1.a, dn = m2 ? 15 + m2.d : m1.d;
      let done = false;
      for (const d of isSel || isHov ? [0, 14, 30, 52, 80, 110, 150] : [0, 14, 30, 52]) { for (const [dx, dy, anc] of [[1, 0, "s"], [-1, 0, "e"], [.35, 1.2, "s"], [-.35, 1.2, "e"], [.35, -1.3, "s"], [-.35, -1.3, "e"], [1.1, .8, "s"], [-1.1, .8, "e"], [1.1, -.8, "s"], [-1.1, -.8, "e"], [0, 1.15, "m"], [0, -1.2, "m"]]) {
        const ax = x + dx * (r + d), ay = y + dy * (r + d) + (dy > .5 ? up : dy < -.5 ? -dn : (up - dn) / 2), bx = anc === "s" ? ax : anc === "m" ? ax - w / 2 : ax - w;
        const b = { x0: bx - 3, x1: bx + w + 3, y0: ay - up - 3, y1: ay + dn + 3 };
        if (!inView(b) || hit(b) || (!isSel && !isHov && !owns(b, n))) continue;
        add(b); out.push({ kind: "job", id: n.id, bx, ay, w, title, emp, f1, anc, sel: isSel, conn: it.pr >= 1100 && !isSel, lead: d > 0 ? [x + dx * (screenR(n) - 2), y + dy * (screenR(n) - 2), anc === "s" ? bx - 2 : anc === "m" ? bx + w / 2 : bx + w + 2, anc === "m" ? (dy > 0 ? ay - up - 2 : ay + dn + 2) : ay - 4] : null });
        done = true; break; } if (done) break; }
    }
  }
  gLab.selectAll("*").remove();
  for (const o of out) {
    const g = gLab.append("g").attr("class", "lab" + (o.conn ? " conn" : "")).attr("data-kind", o.kind).attr("data-id", o.id || "");
    if (o.lead) g.append("line").attr("x1", o.lead[0]).attr("y1", o.lead[1]).attr("x2", o.lead[2]).attr("y2", o.lead[3]).attr("stroke", INK).attr("stroke-width", .75).attr("stroke-opacity", .85);
    if (o.kind === "skill") {
      g.append("text").attr("class", "halo").attr("x", o.bx).attr("y", o.ay - 1).attr("font-size", o.fsT).attr("font-style", "italic").attr("fill", o.hot ? VERM_TX : INK).text(o.name);
    } else if (o.kind === "job") {
      const ax = o.anc === "s" ? o.bx : o.anc === "m" ? o.bx + o.w / 2 : o.bx + o.w, an = o.anc === "s" ? "start" : o.anc === "m" ? "middle" : "end";
      g.append("text").attr("class", "halo").attr("x", ax).attr("y", o.ay).attr("text-anchor", an).attr("font-size", o.f1).attr("font-weight", 500).attr("fill", o.sel ? VERM_TX : INK).text(o.title);
      if (o.emp) g.append("text").attr("class", "halo").attr("x", ax).attr("y", o.ay + 15).attr("text-anchor", an).attr("font-size", 12.5).attr("font-style", "italic").attr("fill", "#3F4752").text(o.emp);
    }
  }
}

// ------------------------------------------------------------------ hover: a light cue, never a box over the map
// Hover names the posting (or skill) in place through the collision-checked label layer and lights its closest roles.
// A short intent delay keeps the map from flickering as the pointer passes over the dense cluster. Detail lives on click.
let hoverT = 0;
glyphSel.on("pointerenter", (ev, n) => { clearTimeout(hoverT); hoverT = setTimeout(() => { state.hover = n.id; setFocus(); }, 90); })
  .on("pointerleave", () => { clearTimeout(hoverT); hoverT = setTimeout(() => { state.hover = null; setFocus(); }, 60); })
  .on("click", (ev, n) => { ev.stopPropagation(); clearTimeout(hoverT); state.hover = null; select(n.id, { fly: false }); })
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
  svg.transition().duration(dur(750)).ease(d3.easeCubicInOut).call(zoom.transform, d3.zoomIdentity.translate((a.x0 + a.x1) / 2 - n.x * k, (a.y0 + a.y1) / 2 - n.y * k).scale(k));
}
function ensureVisible(n) {
  const a = visibleArea(), x = sx(n), y = sy(n), pad = 70;
  let dx = 0, dy = 0; if (x > a.x1 - pad) dx = a.x1 - pad - x; if (x < a.x0 + pad) dx = a.x0 + pad - x; if (y > a.y1 - pad) dy = a.y1 - pad - y; if (y < a.y0 + pad) dy = a.y0 + pad - y;
  if (dx || dy) svg.transition().duration(dur(450)).ease(d3.easeCubicOut).call(zoom.translateBy, dx / state.t.k, dy / state.t.k);
}
let lastFocus = null;
function select(id, opt = {}) {
  if (id && !opt.still && !opt.navDone) navPush({ kind: "record", id });   // a move to another record records the view it leaves
  const fromPanel = !!(id && !opt.still && document.activeElement && document.activeElement.closest && document.activeElement.closest("#inspector, #pay, #key, #why"));
  if (id && !opt.still) hideOverlays();                                    // a record reached from Pay, About or the note replaces it
  motionEnd(); state.selected = id;
  document.body.classList.toggle("ins-open", !!id);
  if (!id) {
    ins.hidden = true; try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    setFocus(); overlays(); locatorUpdate(); navSettle();
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true }); lastFocus = null; return;
  }
  if (document.activeElement && document.activeElement.closest && document.activeElement.closest(".node")) lastFocus = document.activeElement;
  const n = byId.get(id);
  ins.hidden = false; insBody.textContent = ""; if (!opt.keepView) ins.scrollTop = 0;
  if (n && n.kind === "skill") skillCard(n); else jobCard(id);
  try { history.replaceState(null, "", "#" + (n && n.kind === "skill" ? "skill=" : "job=") + encodeURIComponent(id)); } catch (e) {}
  setFocus(); overlays(); locatorUpdate();
  if (n && !opt.keepView) { if (opt.fly) flyTo(n); else ensureVisible(n); }
  if (opt.focusCard || fromPanel) ins.querySelector("h2").focus({ preventScroll: true });   // a link followed inside a panel keeps focus in the panel
  if (!opt.still) motionStart(id);
  updateOutside(); navButtons();
}
// Cross-city (or cross-filter) exploration is allowed: a record reached by following a connection may lie outside the active
// filter. It then stays visible on the map (see .off.selected in atlas.css) and its record says so; the filtered sample is unchanged.
function updateOutside() {
  if (!state.selected || ins.hidden || !state.active) return;
  let p = $("#ins-outside");
  const out = filtered() && byId.has(state.selected) && !state.active.has(state.selected);
  if (!out) { if (p) p.remove(); return; }
  if (!p) { p = el("p", "outside"); p.id = "ins-outside"; const hd = insBody.querySelector(".rec-head"); if (hd) hd.after(p); else insBody.prepend(p); }
  const job = byId.get(state.selected).kind === "job";
  p.textContent = job ? `Outside the current filter (${filterParts().join(", ")}). Opened by following a connection; the filtered sample and its counts are unchanged.`
    : `No posting in the current filter (${filterParts().join(", ")}) names this skill. Opened by following a connection; the filtered sample and its counts are unchanged.`;
}
$("#ins-close").addEventListener("click", () => select(null));

const sec = (title, cls) => { const s = el("section", "sec" + (cls ? " " + cls : "")); if (title) s.append(el("h3", null, title)); insBody.append(s); return s; };
function jobLink(id, meta) {
  const R = REC(id), li = el("li"), b = el("button", "lnk", R.title); b.type = "button";
  b.addEventListener("click", () => select(id, { fly: true }));
  li.append(b, el("span", "m", meta)); return li;
}
// Closest roles: a short ranked list (documented overlap only), why each is close, and the best match in the other city.
const linkEv = (j, t) => ((linksOf.get(j) || []).find(l => l.t === t) || {}).ev;
function simItem(id, c, rank) {
  const R = REC(c.id), li = el("li", "sim" + (state.active.has(c.id) ? "" : " filtered-out"));
  const b = el("button", "lnk", R.title); b.type = "button"; b.addEventListener("click", () => select(c.id, { fly: true }));
  const bar = el("span", "str"); bar.setAttribute("aria-hidden", "true"); const fill = el("i"); fill.style.width = Math.max(6, Math.round(c.sim * 100)) + "%"; bar.append(fill);
  const head = el("div", "sh"); head.append(bar, b); li.append(head);
  const meta = el("span", "m", `${R.employer} · ${cityName(R.city)} · ${famShort(R.family)}`);
  const tags = [c.same ? "same documented skills" : null, c.cross ? "other city" : null, c.otherRole ? "other role type" : null, rank > TOPK ? `ranked ${rank}` : null, strongTie(c) ? null : "shares only one widely named skill"].filter(Boolean);
  if (tags.length) meta.append(" ", el("span", "tags", "· " + tags.join(" · ")));
  li.append(meta);
  // what connects them: each shared skill with how many postings name it; solid = both saved descriptions state it, dotted = recorded by hand for at least one
  const sk = el("div", "shares"); sk.append("Shares ");
  c.shared.slice().sort((a, b2) => byId.get(a).df - byId.get(b2).df).forEach((t, i) => { const s = byId.get(t), full = linkEv(id, t) === "text" && linkEv(c.id, t) === "text";
    if (i) sk.append(" · "); const w = el("span", "sk" + (s.df <= RARE ? " rare" : "") + (full ? "" : " rec"), s.label.replace(" (ArcGIS, Carto, QGIS)", "")); sk.append(w, el("span", "df", ` ${s.df}`)); });
  li.append(sk);
  return li;
}
function closestSection(id) {
  const all = SIMS.get(id) || [], top = all.slice(0, TOPK), R = REC(id), other = R.city === "Budapest" ? "New York" : "Budapest";
  const cs = sec(all.length ? `Closest roles · ${top.length} of ${all.length}` : "Closest roles");
  if (!all.length) { cs.append(el("p", "note", "None: no other posting documents any of the same skills.")); return; }
  const same = all.filter(c => c.same);
  if (same.length >= 3) { const sb = same.filter(c => REC(c.id).city === "Budapest").length;
    cs.append(el("p", "lead2", `${cap(word(same.length))} postings document exactly the same skills as this one (${same.length - sb} in New York, ${sb} in Budapest).${same.length > TOPK ? ` ${cap(word(TOPK))} are shown.` : ""}`)); }
  const ul = el("ul", "conn simlist"); top.forEach((c, i) => ul.append(simItem(id, c, i + 1))); cs.append(ul);
  // the best match in the other city, when it is not already in the shortlist
  // the closest posting in the other city, when it is not already in the shortlist and the tie is meaningful
  const xi = all.findIndex(c => c.cross), x = crossExtra(id);
  if (x) { cs.append(el("h4", null, `Closest in ${other}`)); const u2 = el("ul", "conn simlist"); u2.append(simItem(id, x.c, x.rank)); cs.append(u2); }
  else if (xi < 0) cs.append(el("p", "note", `No ${other} posting documents any of the same skills.`));
  else if (xi >= TOPK && !all.some(c => c.cross && strongTie(c))) { const t = byId.get(all[xi].shared[0]);
    cs.append(el("p", "note", `No ${other} posting shares more than one widely named skill with this one. The nearest shares only ${t.label} (named in ${t.df} postings), so it is not shown as a match.`)); }
  const pbi = byId.get("s:powerbi");
  cs.append(el("p", "note", `Ranked by skills in common, with rarer skills weighted more${pbi ? ` (Power BI is named in ${pbi.df} postings)` : ""}. Bold: named in ${word(RARE)} or fewer postings. Italic: recorded by hand. Small figure: postings naming the skill.`));
  if (all.length > top.length) {
    const d = el("details", "more"); d.append(el("summary", null, `All ${all.length} postings sharing a skill`));
    const u3 = el("ul", "conn"); all.forEach(c => { const li = jobLink(c.id, `${cityName(REC(c.id).city)} — shares ${c.shared.map(x => byId.get(x).label).join(", ")}`); if (!state.active.has(c.id)) li.classList.add("filtered-out"); u3.append(li); });
    d.append(u3); cs.append(d);
  }
}
function chip(sid, s) {
  const n = byId.get(sid), b = el("button", "chip " + (s.source === "full text" ? "text" : "rec"), n ? n.label : s.label); b.type = "button";
  b.setAttribute("aria-label", `${n ? n.label : s.label}: ${(EVL[s.source] || s.source).toLowerCase()}${n ? `, documented in ${n.df} postings` : ""}`);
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
  const h2 = el("h2", null, R.title); h2.tabIndex = -1; hd.append(h2, el("p", "emp", `${R.employer} — ${CR(id).place.display_location || cityName(R.city)}`));
  insBody.append(hd);
  // 2 — why it belongs
  const why = sec(held ? "Why it is held" : "Why it is here");
  if (held) why.append(el("p", "lead", "Held: the evidence does not yet show this job producing visualizations."));
  else why.append(el("p", "lead", R.level === "CORE" ? "Visualization is central to this job." : "Making visualizations is one of this job's duties."));
  const A0 = R.audit || {};
  // strip wrapping quotes only when the whole reading is quoted (otherwise an inner quotation lost its closing mark)
  const rule = reading(/^'.*'$/.test(R.review_rule) ? R.review_rule.slice(1, -1) : R.review_rule);
  why.append(el("p", "reason", held && A0.changed ? `An earlier review included it as ${plainLevel(A0.from)} on this reading: ${R.review_rule}. A stricter audit found that this does not show the job producing visualizations — see Status.` : cap(rule) + "."));
  // 3 — the evidence
  const q = el("blockquote", "ev-quote" + (S.kind === "preserved" ? "" : " rec"));
  q.append(el("span", "q", S.kind === "preserved" ? `“${R.evidence}”` : R.evidence));
  if (R.evidence.length > 170) q.classList.add("long");
  why.append(q, el("p", "ev-cap", S.kind === "preserved" ? "Quoted from the saved job description." : "Recorded at collection — a note, not a quotation; the page was not saved."));
  if (S.kind === "preserved" && S.evidence_range) { const b = el("button", "txtbtn", "See it in the full description ↓"); b.type = "button"; b.addEventListener("click", () => openText("inc")); why.append(b); }
  // 4 — status
  const st = sec("Status", "status");
  const row = el("div", "chips");
  if (!held) row.append(el("span", "badge " + (R.level === "CORE" ? "core" : "rel"), R.level === "CORE" ? "Core inclusion" : "Related inclusion"));
  else row.append(el("span", "badge hold", "Held for review"));
  row.append(el("span", "badge " + (verified(id) ? "ok" : "warn"), cap(VSHORT[R.verification])));
  row.append(el("span", "badge ev " + (S.kind === "preserved" ? "ok" : "warn"), S.kind === "preserved" ? "Full description saved" : "Recorded by hand"));
  st.append(row);
  const tm = CR(id).time || {};
  st.append(el("p", "note", `Recorded ${dShort(R.capture_date)}${tm.original_posting_date ? `; first posted ${dShort(tm.original_posting_date)} (${/Greenhouse/.test(tm.posting_date_source) ? "employer's job board" : "City listing"})` : "; original posting date not recorded"}. Open status as recorded then; not rechecked since.`));
  if (held) return provenance(R, S, true);
  paySection(id);
  // 5 — skills and connections
  const sk = sec(`Documented skills · ${ls.length}`);
  if (!ls.length) sk.append(el("p", null, "No visualization skill is documented for this posting, so it has no links. It is included for its duties."));
  else {
    const cw = el("div", "chips skills");
    for (const l of ls.slice().sort((a, b) => (a.ev === "text" ? 0 : 1) - (b.ev === "text" ? 0 : 1) || byId.get(a.t).label.localeCompare(byId.get(b.t).label))) cw.append(chip(l.t, { source: l.source, label: byId.get(l.t).label }));
    sk.append(cw, el("p", "note", "Each skill is a line from this posting on the map. Solid chip and line: stated in the saved description; outlined chip, dotted line: recorded by hand. The count reflects documentation, not demand."));
  }
  if (n) closestSection(id);
  // 6 — provenance
  const snip = R.skills.filter(s => s.snippet || !s.link);
  if (snip.length) {
    const d = details("How each skill was documented");
    const ul = el("ul", "snips");
    for (const s of R.skills) { const li = el("li"); li.append(el("b", null, s.label), el("span", "evl", ` — ${(EVL[s.source] || s.source).toLowerCase()}${s.link ? "" : " · not a visualization skill, not drawn"}`));
      if (s.snippet) { li.append(el("div", "sn", s.snippet)); if (s.range) { const b = el("button", "txtbtn sm", "show in description"); b.type = "button"; b.addEventListener("click", () => openText(s.id)); li.append(b); } }
      ul.append(li); }
    d.append(ul);
  }
  provenance(R, S, false);
}
function provenance(R, S, held) {
  const d = details("Source and record");
  d.append(dl([["Level", R.level === "CORE" ? "Core: visualization is central to the role." : R.level === "RELATED" ? "Related: visualization is a secondary responsibility." : "Held: not counted."],
    ["Role type", famLabel(R.family)], ...timeRows(R), ["Open status", VLONG[R.verification]], ...placeRows(R),
    ["Evidence", S.kind === "preserved" ? "Quoted from the saved job description" : "Excerpt recorded at collection; the page was not saved"],
    ["Original link", safeLink(R.source_url)], ["Found through", channel(R.source_channel) + (S.source_name ? ` — ${S.source_name}` : "")],
    ["Original title", S.original_title && S.original_title !== R.title ? S.original_title : null],
    ["Recorded excerpt", S.jd_excerpt], ["Section", S.evidence_section], ["Recorded skills", S.skills_recorded], ["Record ID", S.record_id || R.id]]));
  if (S.kind === "preserved") { const f = details("Full job description"); f.id = "ft-details"; const box = el("div", "fulltext"); box.id = "fulltext"; f.append(box);
    f.addEventListener("toggle", () => { if (f.open) fillText(); }); }
}
function timeRows(R) {
  const t = CR(R.id).time || {};
  if (!t.collection_basis) return [["Collected", R.capture_date]];
  return [["Recorded", `${dLong(R.capture_date)} — ${/carried over/.test(t.collection_basis) ? "carried over from an earlier collection round whose own date was not recorded" : /API/.test(t.collection_basis) ? "captured from the live job board" : "recorded by hand from the advertisement"}`],
    ["First posted", t.original_posting_date ? `${dLong(t.original_posting_date)} — from the ${/Greenhouse/.test(t.posting_date_source) ? "employer's job board" : "City of New York's official listing record"}, read on ${dLong(CX.reread_utc.slice(0, 10))}` : (t.note || "Not recorded")]];
}
function placeRows(R) {
  const p = CR(R.id).place || {};
  if (!p.display_location) return [["Location", place(R.geo_detail, R)]];
  return [["Location", p.display_location + (p.borough_basis === "street address in the posting" ? ` (from the address in the posting: ${p.location_raw})` : "")], ["Location note", p.note], ["Work arrangement", p.work_arrangement ? cap(p.work_arrangement) + " (as stated)" : null]];
}
function fillText() {
  const R = REC(state.selected); if (!R || !R.source || !R.source.text) return;   // the record may have changed before the panel opened
  const S = R.source, box = $("#fulltext"); if (!box || box.childNodes.length) return;
  const ranges = [];
  if (S.evidence_range) ranges.push({ a: S.evidence_range[0], b: S.evidence_range[1], key: "inc" });
  for (const s of R.skills) if (s.range) ranges.push({ a: s.range[0], b: s.range[1], key: s.id });
  const cuts = [...new Set([0, S.text.length, ...ranges.flatMap(r => [r.a, r.b])])].sort((x, y) => x - y);
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i], b = cuts[i + 1], seg = S.text.slice(a, b), cov = ranges.filter(r => r.a <= a && r.b >= b);
    if (!cov.length) { box.append(document.createTextNode(seg)); continue; }
    const m = el("mark", cov.some(r => r.key === "inc") ? "inc" : null, seg); m.dataset.keys = cov.map(r => r.key).join(" ");
    box.append(m);
  }
}
function openText(focus) {
  const f = $("#ft-details"); if (!f) return; f.open = true; fillText();
  const box = $("#fulltext"), m = [...box.querySelectorAll("mark")].find(x => x.dataset.keys.split(" ").includes(focus));
  box.querySelectorAll(".flash").forEach(x => x.classList.remove("flash"));
  if (m) { m.classList.add("flash"); m.scrollIntoView({ block: "center", behavior: RM.matches ? "auto" : "smooth" }); } else f.scrollIntoView({ behavior: RM.matches ? "auto" : "smooth" });
}
function skillCard(n) {
  const ls = linksTo.get(n.id), bud = ls.filter(l => REC(l.s).city === "Budapest"), F = filtered(), a = activeDf(n.id);
  const hd = el("header", "rec-head"); hd.append(el("div", "eyebrow", "Skill · " + ((D.skillsAll.find(s => "s:" + s.id === n.id) || {}).group || "")));
  const h2 = el("h2", null, n.label); h2.tabIndex = -1; hd.append(h2); insBody.append(hd);
  const s1 = sec(null);
  const shown = state.active ? jobsN.filter(j => state.active.has(j.id)).length : ST.jobs;
  const big = el("div", "bigrow"); big.append(el("span", "bignum", String(F ? a : n.df)), el("span", "bigcap", F ? `of the ${shown} postings shown (${filterParts().join(", ")}) — ${n.df} of ${ST.jobs} postings in the full sample` : `of ${ST.jobs} postings in this sample`));
  s1.append(big);
  // where the skill sits: which cities and role types it connects (whole sample), and the evidence behind its lines
  const fams = d3.rollups(ls, v => v.length, l => REC(l.s).family).sort((x, y) => y[1] - x[1]);
  s1.append(el("p", "split", `Cities: New York ${n.df - bud.length} · Budapest ${bud.length}`), el("p", "split", `Role types: ${fams.map(([f, k]) => `${famShort(f)} ${k}`).join(" · ")}`));
  if (fams.length > 1 || (bud.length && bud.length < n.df)) s1.append(el("p", null, `It links ${fams.length > 1 ? `${word(fams.length)} role types` : "one role type"}${bud.length && bud.length < n.df ? " in both cities" : ""}: postings that otherwise differ meet at this skill.`));
  s1.append(el("p", null, `${n.dfFull} stated in a saved description (solid lines) · ${n.df - n.dfFull} from a recorded list (dotted lines).`));
  s1.append(el("p", "note", "A count of postings in this research sample — not vacancies, market share or demand."));
  for (const [h, arr] of [["Stated in a saved description", ls.filter(l => l.ev === "text")], ["From a recorded list or excerpt", ls.filter(l => l.ev !== "text")]]) {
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
  ...skillsN.map(n => ({ id: n.id, kind: "skill", t: n.label, m: `documented in ${n.df} postings`, h: norm(n.label + " " + n.skill) }))];
let hits = [], cur = -1;
// matching marks are ringed on the map while typing, so the visitor sees where results sit before choosing one
const markMatches = ids => glyphSel.classed("match", n => ids.has(n.id));
// suggested searches, shown only while the field is focused and empty (each is checked to return results)
const EXAMPLES = ["Power BI", "Data Analyst", "The New York Times"].filter(x => index.some(it => norm(x).split(/\s+/).every(t => it.h.includes(t))));
function showExamples() {
  res.textContent = ""; hits = []; cur = -1; markMatches(new Set());
  if (!EXAMPLES.length) { res.hidden = true; return; }
  const row = el("div", "ex"); row.append(el("span", "k", "Try"));
  EXAMPLES.forEach(x => { const b = el("button", "exb", x); b.type = "button"; b.addEventListener("mousedown", e => { e.preventDefault(); qIn.value = x; runSearch(); updateReset(); }); row.append(b); });
  res.append(row, el("div", "none", `Searches ${ST.jobs} job titles and employers and ${ST.skills} skills.`));
  res.hidden = false; qIn.setAttribute("aria-expanded", "true"); placeLabels();
}
function runSearch() {
  const q = norm(qIn.value.trim()); res.textContent = ""; cur = -1;
  if (!q) { markMatches(new Set()); if (document.activeElement === qIn) showExamples(); else { res.hidden = true; qIn.setAttribute("aria-expanded", "false"); placeLabels(); } return; }
  const toks = q.split(/\s+/);
  hits = index.filter(it => toks.every(t => it.h.includes(t))).map(it => ({ ...it, sc: (norm(it.t).startsWith(q) ? 3 : 0) + (it.kind === "skill" ? 1 : 0) + (it.kind === "held" ? -2 : 0) + (norm(it.t).includes(q) ? 1 : 0) }))
    .sort((a, b) => b.sc - a.sc || a.t.localeCompare(b.t)).slice(0, 12);
  if (!hits.length) res.append(el("div", "none", `Nothing among the ${ST.jobs} postings or ${ST.skills} skills matches.`));
  hits.forEach((h, i) => { const b = el("button", "r"); b.type = "button"; b.setAttribute("role", "option"); b.id = "r" + i;
    b.append(el("span", "k", h.kind), el("span", "t", h.t), el("span", "m", h.m));
    b.addEventListener("mousedown", e => { e.preventDefault(); choose(i); }); res.append(b); });
  markMatches(new Set(index.filter(it => byId.has(it.id) && toks.every(t => it.h.includes(t))).map(it => it.id)));
  res.hidden = false; qIn.setAttribute("aria-expanded", "true"); placeLabels();
}
function choose(i) { const h = hits[i]; if (!h) return; res.hidden = true; markMatches(new Set()); qIn.blur();
  navPush({ kind: "record", id: h.id });                                   // recorded before a filter is cleared to show the result
  if (byId.has(h.id) && !state.active.has(h.id)) resetFilters();
  select(h.id, { fly: true, navDone: true });
  // a brief pulse on the found mark once the view has arrived (a steady ring under reduced motion)
  const g = gGly.select(`g.node[data-id="${CSS.escape(h.id)}"]`);
  if (!g.empty()) { g.classed("found", false); setTimeout(() => { g.classed("found", true); setTimeout(() => g.classed("found", false), 2200); }, dur(760)); } }
function mark() { res.querySelectorAll(".r").forEach((b, i) => b.setAttribute("aria-selected", i === cur)); if (cur >= 0) { qIn.setAttribute("aria-activedescendant", "r" + cur); res.children[cur].scrollIntoView({ block: "nearest" }); } }
qIn.addEventListener("input", () => { runSearch(); updateReset(); });
qIn.addEventListener("focus", () => { if (qIn.value) runSearch(); else showExamples(); });
qIn.addEventListener("blur", () => setTimeout(() => { res.hidden = true; markMatches(new Set()); placeLabels(); }, 120));
qIn.addEventListener("keydown", e => {
  if (e.key === "ArrowDown") { cur = Math.min(hits.length - 1, cur + 1); mark(); e.preventDefault(); }
  else if (e.key === "ArrowUp") { cur = Math.max(0, cur - 1); mark(); e.preventDefault(); }
  else if (e.key === "Enter") { choose(cur < 0 ? 0 : cur); e.preventDefault(); }
  else if (e.key === "Escape") { qIn.value = ""; res.hidden = true; markMatches(new Set()); qIn.blur(); updateReset(); }
});

// ------------------------------------------------------------------ controls
const fams = $("#fams");
for (const [code, f] of Object.entries(D.families)) {
  // plain words instead of codes; no native title tooltip (the full name is the accessible label and is in the key)
  const b = el("button", null, famShort(code)); b.type = "button"; b.dataset.fam = code; b.setAttribute("aria-pressed", "false");
  b.setAttribute("aria-label", `${f.label}, role type`); fams.append(b);
}
// Each "Show" group is pick-one: "all" or a single value. Picking the chosen value again returns to "all".
const pick = (attr, v) => document.querySelectorAll(`#bar [data-${attr}]`).forEach(x => { const on = x.dataset[attr] === v; x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on)); });
const current = attr => (document.querySelector(`#bar [data-${attr}].on`) || {}).dataset?.[attr] || "all";
function setShow(attr, v) {
  if (v !== "all" && current(attr) === v) v = "all";
  if (attr === "city") state.city = v;
  else if (attr === "pay") state.pay = v;
  else if (attr === "level") state.levels = new Set(v === "all" ? ALLF.levels : [v]);
  else state.fams = new Set(v === "all" ? ALLF.fams : [v]);
  pick(attr, v); applyFilters();
}
for (const attr of ["city", "level", "fam", "pay"]) document.querySelectorAll(`#bar [data-${attr}]`).forEach(b => b.addEventListener("click", () => setShow(attr, b.dataset[attr])));
// Size mode now lives in the key (it is a reading option, not a filter); see the key block below
function setSize(v) {
  state.size = v; document.querySelectorAll("[data-size]").forEach(x => { const on = x.dataset.size === v; x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on)); });
  drawGlyphs(); render(); setFocus();
}
// Reset is quiet until there is something to reset
function updateReset() {
  const b = $("#btn-reset"); if (!b) return;
  b.classList.toggle("idle", !filtered() && !state.selected && Math.abs(Z() - 1) < .02 && state.size === "uniform" && !(qIn && qIn.value));
}
function resetFilters() {
  state.city = "all"; state.levels = new Set(ALLF.levels); state.fams = new Set(ALLF.fams); state.pay = "all";
  for (const a of ["city", "level", "fam", "pay"]) pick(a, "all");
  applyFilters();
}
function resetAll() {
  resetFilters(); select(null); qIn.value = ""; res.hidden = true; $("#key").hidden = true; $("#why").hidden = true; $("#pay").hidden = true; $("#btn-key").setAttribute("aria-expanded", "false"); $("#btn-pay").setAttribute("aria-expanded", "false");
  if (state.size !== "uniform") setSize("uniform");
  svg.transition().duration(dur(700)).ease(d3.easeCubicInOut).call(zoom.transform, fitTransform());
  NAV.stack = []; NAV.wst.clear(); NAV.scen = null; payBuilt = false; navButtons();
}
$("#btn-reset").addEventListener("click", resetAll);
const toggleKey = open => { const k = $("#key"); if (open) { navPush({ kind: "key" }); hidePanel("why"); hidePanel("pay"); } k.hidden = !open; $("#btn-key").setAttribute("aria-expanded", String(open)); overlays(); placeLabels(); locatorUpdate(); if (open) k.querySelector("h3").focus({ preventScroll: true }); else navSettle(); navButtons(); };
$("#btn-key").addEventListener("click", () => toggleKey($("#key").hidden));
$("#key-close").addEventListener("click", () => toggleKey(false));
// "Why I made this": a short personal note, separate from the methodology. Opening it moves focus to its heading;
// closing (×, Esc or the link again) returns focus to whatever opened it.
let whyFrom = null;
function toggleWhy(open, from) {
  const w = $("#why"); if (open === undefined) open = w.hidden;
  if (open) { navPush({ kind: "why" }); hidePanel("key"); hidePanel("pay"); whyFrom = from || document.activeElement; }
  w.hidden = !open; document.querySelectorAll(".whylink").forEach(b => b.setAttribute("aria-expanded", String(open)));
  overlays(); placeLabels(); locatorUpdate(); if (!open) navSettle(); navButtons();
  if (open) $("#why-h").focus({ preventScroll: true }); else if (whyFrom && document.contains(whyFrom) && whyFrom.offsetParent) { whyFrom.focus({ preventScroll: true }); whyFrom = null; }
}
$("#why-close").addEventListener("click", () => toggleWhy(false));
document.addEventListener("keydown", e => {
  const typing = /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName);
  if (typing) return;
  if (e.key === "/") { e.preventDefault(); qIn.focus(); }
  else if (e.key === "Escape") { if (!$("#why").hidden) toggleWhy(false); else if (!$("#key").hidden) toggleKey(false); else if (!$("#pay").hidden) togglePay(false); else select(null); }
  else if (e.key === "+" || e.key === "=") svg.transition().duration(dur(300)).call(zoom.scaleBy, 1.5);
  else if (e.key === "-" || e.key === "_") svg.transition().duration(dur(300)).call(zoom.scaleBy, 1 / 1.5);
  else if (e.key === "0") svg.transition().duration(dur(500)).call(zoom.transform, fitTransform());
});

// ------------------------------------------------------------------ About the data
{
  const kb = $("#key-body"), s = (w, h, f) => { const v = d3.create("svg").attr("width", w).attr("height", h).attr("aria-hidden", "true"); f(v); return v.node(); };
  const H = t => { const h = el("h3", null, t); h.tabIndex = -1; kb.append(h); };
  const grid = el("div", "kg");
  const row = (glyph, title, text) => { const t = el("div"); t.append(el("b", null, title), " ", text); grid.append(glyph, t); };
  // About the data opens with the sample itself (moved here from the canvas), then how to read the map
  kb.append(el("p", "credit", D.meta.credit || "Research, concept & visualization by Liza Panna Sas · 2026"));
  const CS = CX.summary || {}, PDs = CS.posting_dates || {}, GEOs = CS.geography || {}, COL = CS.collection || {};
  H("What this is");
  kb.append(el("p", null, `A study of ${ST.jobs} job postings in Budapest and New York City whose work includes producing data visualizations: what kinds of roles they are, which visualization skills they document, how those skills connect otherwise different roles, and what the advertised salaries could cover. It is a collected sample — not a census of jobs, a live vacancy list, a measure of demand, a statistically representative comparison of the two cities, or a map of employers' offices.`));
  H("The sample");
  kb.append(el("p", null, `Each mark is one unique job advertisement that meets the inclusion rule below; duplicates were merged. New York ${ST.nyc}: ${ST.gov} City of New York agency jobs, ${ST.nyt} at The New York Times and ${ST.nyc - ST.gov - ST.nyt} at other private employers. Budapest ${ST.bud}: all private employers. Core ${ST.core}, related ${ST.related}.`));
  H("When");
  const cityPD = Object.values(CX.records || {}).map(r => r.time && /City/.test(r.time.posting_date_source || "") ? r.time.original_posting_date : null).filter(Boolean).sort();
  kb.append(el("p", null, `All ${ST.jobs} were recorded on ${ST.day || ST.month}: ${COL.live_captures ?? "—"} captured from live job boards that evening (the City of New York's jobs feed and The New York Times' board), ${ST.jobs - (COL.live_captures || 0) - (COL.carried_over || 0)} recorded by hand the same day from job pages or search listings, and ${word(COL.carried_over || 0)} carried over from an earlier collection round whose own date was not recorded. They are historical observations, not current vacancies; none has been rechecked as open.`));
  if (PDs.known) kb.append(el("p", null, `The date a job was first advertised is a different thing, and it is known for only ${PDs.known} of the ${ST.jobs} — all in New York, from the City's official listing records and the Times' job board, read on ${dLong(CX.reread_utc.slice(0, 10))}. Those ${PDs.known} were first posted between ${dLong(PDs.earliest)} and ${dLong(PDs.latest)}${cityPD.length ? ` (the City listings between ${dLong(cityPD[0])} and ${dLong(cityPD[cityPD.length - 1])})` : ""}. For the other ${PDs.unknown}, including every Budapest posting, the original posting date was not recorded, so the sample does not cover a precisely known advertising period.`));
  H("Where");
  const bf = GEOs.borough_from_address || {};
  kb.append(el("p", null, `Every posting is for a job in Budapest or in New York City's five boroughs; postings outside them, including New York's suburbs, were left out. A New York borough is shown only when the posting gives a street address (Manhattan ${bf.Manhattan || 0}, Queens ${bf.Queens || 0}, Bronx ${bf.Bronx || 0}); ${GEOs.nyc_borough_not_stated || 0} state only "New York" or a headquarters, and ${word(GEOs.nyc_unresolved || 0)} address is left unresolved. An employer's headquarters is not taken as the place of work. Budapest postings give the city but not a district. Hybrid or on-site arrangements are noted where the advertisement states them.`));
  kb.append(el("p", null, "The network is not a map: positions come from shared skills, and nothing on it stands for a physical location."));
  H("Reading the network"); kb.append(grid);
  if (!RM.matches) { const p = el("p", "build"), b = el("button", "txtbtn sm", "Show how the network is built"); b.type = "button";
    b.addEventListener("click", () => { toggleKey(false); motionIntro(); }); p.append(b, " · about 2 seconds; any click or key stops it"); kb.append(p); }
  row(s(56, 44, v => { const a = v.append("g").attr("transform", "translate(11,22)"), st3 = Math.PI * 2 / 3; a.append("circle").attr("r", 9).attr("fill", "#F8FAFC");
    for (let i = 0; i < 3; i++) a.append("path").attr("d", arc({ innerRadius: 2.6, outerRadius: 7.6, startAngle: i * st3 + .1, endAngle: (i + 1) * st3 - .1 })).attr("fill", VERM);
    a.append("circle").attr("r", 8.4).attr("fill", "none").attr("stroke", VERM).attr("stroke-width", .8); a.append("circle").attr("r", 3.2).attr("fill", INK);
    const g = v.append("g").attr("transform", "translate(38,22)"), r = 13, st = Math.PI / 2;
    for (let i = 0; i < 4; i++) g.append("path").attr("d", arc({ innerRadius: r * .34, outerRadius: r, startAngle: i * st + .08, endAngle: (i + 1) * st - .08 })).attr("fill", i === 3 ? "url(#hC)" : VERM).attr("stroke", i === 3 ? VERM : "none").attr("stroke-width", .6);
    g.append("circle").attr("r", r + 1.6).attr("fill", "none").attr("stroke", VERM); }), "A posting.",
    "Seen whole: deep = visualization is the job (core); pale with a rim = one of its duties (related); ink centre = Budapest. Zoom in and each posting opens into petals, one per documented skill, turned toward it: solid = stated in the saved job description, hatched = recorded by hand. Broken rim: open status not confirmed when collected. Ring centre: New York City agency. Postings are drawn the same size; the size option under Using it can scale them by documented skills.");
  row(s(56, 40, v => { const g = v.append("g").attr("transform", "translate(28,20)"), r = 9; g.append("circle").attr("r", r).attr("fill", PAPER2).attr("stroke", INK).attr("stroke-width", .7); g.append("circle").attr("r", 1.25).attr("fill", INK);
    for (let i = 0; i < 10; i++) { const th = -Math.PI / 2 + i / 10 * 2 * Math.PI, f = i < 7; g.append("line").attr("x1", (r + 1) * Math.cos(th)).attr("y1", (r + 1) * Math.sin(th)).attr("x2", (r + (f ? 4.5 : 3.6)) * Math.cos(th)).attr("y2", (r + (f ? 4.5 : 3.6)) * Math.sin(th)).attr("stroke", INK).attr("stroke-width", f ? .9 : .6).attr("stroke-dasharray", f ? null : ".7 .7"); } }),
    "A skill.", "A visualization skill or activity, with one tick per posting that documents it (broken tick: recorded list). Open a skill to see how many postings name it — in the whole sample and among the postings shown — and which they are.");
  row(s(56, 28, v => { v.append("path").attr("d", "M4,10L52,7L52,10.6Z").attr("fill", "#7E2433").attr("fill-opacity", .75); v.append("line").attr("x1", 4).attr("x2", 52).attr("y1", 21).attr("y2", 21).attr("stroke", "#7E2433").attr("stroke-width", 1.3).attr("stroke-linecap", "round").attr("stroke-dasharray", "0.01 3.4"); }),
    "A link.", `One documented mention: ${ST.text} in a saved job description (tapered strand), ${ST.rec} recorded by hand from skill lists or excerpts (dotted line). Lines are bundled for legibility, so only their two ends carry meaning; none were added or removed.`);
  H("Position");
  kb.append(el("p", null, "Positions come from the links alone (a spectral embedding of the job–skill graph): postings that document similar skills sit together. City, employer and role type play no part. The shape is turned and marks nudged apart for legibility, and filters never move anything. One posting added during validation is placed beside its only skill."));
  H("Closest roles");
  kb.append(el("p", null, `When you open a posting, the ${word(TOPK)} postings with the most documented skills in common are listed first and stay lit on the map, with faint lines through the skills they share. Each shared skill is weighted by how rare it is in the sample (a skill named in 3 postings counts for far more than one named in ${(byId.get("s:powerbi") || { df: 26 }).df}); the score is the overlap of the two weighted skill sets, from 0 to 1 (1 = exactly the same skills). Ties list other-city and other-role-type postings first. It measures documented overlap only — not salary, seniority or the whole job — and inherits the documentation gap between the cities.`));
  kb.append(el("p", null, `When a posting is opened, its own lines are drawn out to its skills first; the closest roles are then reached along the skills they share, closest first. A role that shares only one widely named skill (named in more than ${word(RARE)} postings) appears without a travelling line, and is never offered as the match in the other city. Opening a skill draws its lines out to every posting that mentions it; nearer postings are reached first only because their lines are shorter. The order never stands for time.`));
  H("Inclusion rule");
  kb.append(el("p", null, "A posting is included only when its responsibilities show the person creating, designing, developing or being responsible for producing data visualizations — charts, maps, dashboards, graphics, or interactive and immersive work built from data. Using dashboards, interpreting data or knowing a visualization tool is not enough, and a job title alone never qualifies a posting."));
  kb.append(el("p", null, `Every included posting has such a duty; the level says how central it is. Core (${ST.core}): central to the role — named as the work in the title, or the lead duty, the role summary or several duties. Related (${ST.related}): a secondary responsibility within a broader profession.`));
  H("Skills");
  kb.append(el("p", null, `Skills come from a fixed list of ${D.skillsAll.length} visualization tools and activities. In a saved description, each skill was found as wording in the text, and the matching passage is shown in the record; for a posting recorded by hand, the skills are those listed at collection. Variants were merged into one skill (ArcGIS, Carto and QGIS count as GIS). General data tools such as SQL, Python and Excel are recorded but not drawn, because knowing them does not make the work visualization. ${ST.skills} skills appear on the map. Solid and dotted lines show the strength of the evidence, not the importance of the skill or the job.`));
  H("Sources and evidence");
  kb.append(el("p", null, `New York: ${ST.gov} of the ${ST.nyc} postings are City of New York agency jobs from the city's jobs listings, ${ST.nyt} are at The New York Times and ${ST.nyc - ST.gov - ST.nyt} are at other employers; ${ST.nycPreserved} have their full description saved. Budapest: ${ST.bud} postings from ${word(ST.budChannels)} job boards and employer sites, all recorded by hand; no description was saved. Because the cities were collected and documented differently, their counts and skill totals cannot be compared as job markets.`));
  H("Pay & living costs");
  { const pp = el("p"), pb = el("button", "txtbtn sm", "Pay & living costs"); pb.type = "button"; pb.addEventListener("click", () => togglePay(true));
    pp.append(`${ST.payN} of the ${ST.jobs} postings state a salary, all of them in New York: ${ST.payGov} City of New York listings and ${ST.payNyt} New York Times postings. None of the Budapest postings does in the material that was preserved, so the sample cannot compare pay between the cities. Taxes and living costs are estimated from cited 2026 sources, kept separate from the job records. Details and the full method: `, pb, "."); kb.append(pp); }
  H("How the sample was built and checked");
  kb.append(el("p", null, `Advertisements were recorded on ${ST.day || "25 November 2026"}, and duplicates were merged. Every included posting was checked against the rule above using the evidence shown in its record: a duty quoted from the saved description or, where the page was not saved, the excerpt recorded at collection. Postings whose only evidence was a requirement, an ambiguous phrase, or a page that was never saved were left out of the atlas.${ST.decided ? ` ${cap(word(ST.decided))} classification${ST.decided > 1 ? "s were" : " was"} decided by the researcher.` : ""}`));
  kb.append(el("p", null, "Computational tools, including an AI assistant, were used under the researcher's direction to collect and process the advertisements, propose and check classifications, and build this site. The research question, the comparison, the inclusion rule and the final editorial decisions are the researcher's."));
  kb.append(el("p", null, "Limits: the two cities were collected through different channels and documented differently (full descriptions in New York, hand-recorded excerpts in Budapest), and New York is dominated by two employers. The counts are what could be found and documented — not the size of either job market, the demand for any skill, or a ranking of the cities."));
  H("Using it");
  const p = el("p"); p.append("Scroll, pinch or ", el("kbd", null, "+"), " ", el("kbd", null, "−"), " to zoom; drag to pan; ", el("kbd", null, "0"), " fits the view; the thumbnail in the bar shows where you are (click it to jump). Hover to name a posting and light its closest roles; click a posting or skill for its evidence. Show filters are pick-one; choose an option again to return to all. ", el("kbd", null, "/"), " search · ", el("kbd", null, "Tab"), " moves between nodes · ", el("kbd", null, "Enter"), " opens · ", el("kbd", null, "Esc"), " closes. Labels follow the zoom: major skills first, then smaller skills, then — around a selection — the titles of its closest roles.");
  kb.append(p);
  const disp = el("p"); disp.append("Posting size: ");
  for (const [v, t] of [["uniform", "all the same"], ["documented", "by documented skills"]]) { const b = el("button", "txtbtn sm" + (v === state.size ? " on" : ""), t); b.type = "button"; b.dataset.size = v; b.setAttribute("aria-pressed", String(v === state.size)); b.addEventListener("click", () => setSize(v)); disp.append(b, v === "uniform" ? " · " : ""); }
  disp.append(el("span", "note", " — sizing by documented skills shows how fully a posting was documented, not how much it demands."));
  kb.append(disp);
  H("About this project");
  const wp = el("p"), wb = el("button", "txtbtn sm whylink", "Why I made this"); wb.type = "button"; wb.setAttribute("aria-controls", "why"); wb.setAttribute("aria-expanded", "false");
  wb.addEventListener("click", () => toggleWhy(true, $("#btn-key"))); wp.append("A personal note on why this atlas exists: ", wb, "."); kb.append(wp);
}
// legend + sample note (overview overlays)
{
  const lg = $("#legend"), s = (w, h, f) => { const v = d3.create("svg").attr("width", w).attr("height", h).attr("aria-hidden", "true"); f(v); return v.node(); };
  const item = (g, html) => { const d = el("div", "li"); d.append(g); const t = el("span"); html(t); d.append(t); lg.append(d); };
  // the legend describes only what is legible at overview; petals and evidence texture are explained in the key
  const disc = (v, x, f, bud) => { const g = v.append("g").attr("transform", `translate(${x},17)`), r = 6.4, st = Math.PI * 2 / 3;
    g.append("circle").attr("r", r + 1.4).attr("fill", "#F8FAFC");
    for (let i = 0; i < 3; i++) g.append("path").attr("d", arc({ innerRadius: r * .34, outerRadius: r, startAngle: i * st + .1, endAngle: (i + 1) * st - .1 })).attr("fill", f);
    g.append("circle").attr("r", r + 1).attr("fill", "none").attr("stroke", VERM).attr("stroke-width", f === VERM ? .8 : 1.5);
    if (bud) g.append("circle").attr("r", r * .42).attr("fill", INK); };
  item(s(34, 34, v => { disc(v, 17, VERM); }), t => t.append(el("b", null, "Job posting"), " · one advertisement · click for its evidence"));
  item(s(34, 34, v => { const g = v.append("g").attr("transform", "translate(17,17)"), r = 8; g.append("circle").attr("r", r).attr("fill", PAPER2).attr("stroke", INK).attr("stroke-width", .7); g.append("circle").attr("r", 1.2).attr("fill", INK);
    for (let i = 0; i < 9; i++) { const th = i / 9 * 2 * Math.PI; g.append("line").attr("x1", (r + 1) * Math.cos(th)).attr("y1", (r + 1) * Math.sin(th)).attr("x2", (r + 4) * Math.cos(th)).attr("y2", (r + 4) * Math.sin(th)).attr("stroke", INK).attr("stroke-width", .8); } }),
    t => t.append(el("b", null, "Skill"), " · a visualization skill named in the postings"));
  item(s(34, 34, v => { v.append("path").attr("d", "M2,13L32,11L32,13.6Z").attr("fill", "#7E2433"); v.append("line").attr("x1", 2).attr("x2", 32).attr("y1", 24).attr("y2", 24).attr("stroke", "#7E2433").attr("stroke-width", 1.4).attr("stroke-linecap", "round").attr("stroke-dasharray", "0.01 3.4"); }),
    t => t.append(el("b", null, "Line"), " · the posting documents the skill · dotted: recorded by hand"));
  const ab = $("#about");
  // one quiet line on the canvas; the sources, validation status and limits are in About the data
  const why = el("button", "txtbtn sm whylink", "Why I made this"); why.type = "button"; why.setAttribute("aria-controls", "why"); why.setAttribute("aria-expanded", "false");
  why.addEventListener("click", () => toggleWhy(undefined, why));
  const p1 = el("p"); p1.append(el("i", null, "A collected research sample"), " · not all jobs, not live vacancies · ", why);
  ab.append(el("p", "credit", D.meta.credit || "Research, concept & visualization by Liza Panna Sas · 2026"), p1);
}

// ------------------------------------------------------------------ pay & living costs
// Three kinds of figure are kept apart and labelled: A · a salary advertised in the posting (the only kind attached to a job);
// B · external salary benchmarks (none are used); C · a salary the visitor types in, never presented as advertised.
// Taxes and living costs are estimates from cited 2026 sources (research/context/inputs), in local currency, per month.
// The formulas match research/context/build_context.py; tests compare the two.
const TX = CX.tax || null, COSTS = CX.costs || {}, BOROS = CX.boroughs || [];
const usd = v => "$" + Math.round(v).toLocaleString("en-US");
const usdX = v => "$" + v.toLocaleString("en-US", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });   // advertised figures, cents kept
const huf = v => Math.round(v).toLocaleString("en-US").replace(/,/g, " ") + " Ft";
const money = (v, cur) => cur === "HUF" ? huf(v) : usd(v);
const pct = v => Math.round(v * 100) + "%";
const listAnd = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
function brk(x, br) { let t = 0, lo = 0; for (const [top, r] of br) { if (top == null || x <= top) return t + Math.max(0, x - lo) * r; t += (top - lo) * r; lo = top; } return t; }
function usNet(g) {        // annual gross (USD) → annual take-home and its deductions
  const F = TX.us_federal, P = TX.us_fica, S = TX.ny_state, C = TX.nyc_resident, Y = TX.ny_payroll;
  const fed = brk(Math.max(0, g - F.standard_deduction_single), F.brackets_single);
  const fica = Math.min(g, P.social_security_wage_base) * P.social_security_rate + g * P.medicare_rate + Math.max(0, g - P.additional_medicare_threshold) * P.additional_medicare_rate;
  const n = Math.max(0, g - S.deduction_allowance), ln = S.schedule.find(l => l[0] <= n && n < l[1]);
  const nys = ln ? ln[3] + (n - ln[0]) * ln[2] : NaN;
  const nyc = brk(Math.max(0, g - C.standard_deduction), C.brackets_single);
  const pfl = Math.min(g * Y.pfl_rate, Y.pfl_annual_cap) + Math.min(g * Y.sdi_rate, 52 * Y.sdi_per_week);
  return { net: g - fed - fica - nys - nyc - pfl, parts: [["Federal income tax", fed], ["Social Security & Medicare", fica], ["New York State income tax", nys], ["New York City income tax", nyc], ["Paid Family Leave & disability", pfl]] };
}
function huNet(gm) {       // monthly gross (HUF) → monthly take-home
  const H = TX.hungary, a = gm * H.personal_income_tax, b = gm * H.social_security_contribution;
  return { net: gm - a - b, parts: [["Personal income tax (15%)", a], ["Social security contribution (18.5%)", b]] };
}
const CATS = [["housing", "Housing"], ["utilities", "Utilities"], ["food", "Food"], ["transport", "Transit"], ["healthcare", "Healthcare"], ["communications", "Phone & internet"], ["other", "Other essentials"]];
function basketOf(city, area, housing) {
  const rows = city === "NYC" ? [...((COSTS["New York City"] || {})[area] || []), ...((COSTS["New York City"] || {})["all boroughs"] || [])] : ((COSTS.Budapest || {}).Budapest || []);
  const b = {}; for (const r of rows) { if (r.category === "housing" && r.scenario !== housing) continue; b[r.category] = r; } return b;
}
// gross: USD a year in New York, HUF a month in Budapest. Everything returned is monthly, in local currency.
function afford(city, gross, area, housing) {
  const t = city === "NYC" ? usNet(gross) : huNet(gross), gm = city === "NYC" ? gross / 12 : gross, net = city === "NYC" ? t.net / 12 : t.net;
  const b = basketOf(city, area, housing);
  const costed = CATS.filter(([k]) => b[k] && b[k].monthly > 0).map(([k, l]) => ({ k, l, v: b[k].monthly, src: b[k] }));
  const included = CATS.filter(([k]) => b[k] && b[k].monthly === 0).map(([k, l]) => ({ k, l, src: b[k] }));
  const missing = CATS.filter(([k]) => !b[k] || b[k].monthly == null).map(([k, l]) => ({ k, l, src: b[k] }));
  const sum = costed.reduce((a, c) => a + c.v, 0), core = costed.filter(c => c.k === "housing" || c.k === "transport").reduce((a, c) => a + c.v, 0);
  return { city, cur: city === "NYC" ? "USD" : "HUF", gm, net, taxes: gm - net, parts: t.parts.map(([l, v]) => [l, city === "NYC" ? v / 12 : v]), costed, included, missing, sum, left: net - sum, afterCore: net - core, b };
}
const USDHUF = TX ? TX.exchange_rate.eur_huf / TX.exchange_rate.eur_usd : null;

// one bar: take-home pay = 100%; costed essentials from the left, what remains on the right
function payBar(r) {
  const box = el("div", "pbar"), tot = Math.max(r.net, r.sum), w = v => (100 * v / tot).toFixed(2) + "%";
  box.setAttribute("role", "img");
  box.setAttribute("aria-label", `Take-home ${money(r.net, r.cur)} a month: ${r.costed.map(c => `${c.l.toLowerCase()} ${money(c.v, r.cur)}`).join(", ")}; ${r.left >= 0 ? `${money(r.left, r.cur)} remains` : `costs exceed take-home by ${money(-r.left, r.cur)}`}${r.missing.length ? `, before ${r.missing.map(m => m.l.toLowerCase()).join(", ")}, which are not costed` : ""}.`);
  for (const c of r.costed) { const sg = el("span", "seg " + c.k); sg.style.width = w(c.v); box.append(sg); }
  if (r.left > 0) { const sg = el("span", "seg left" + (r.missing.length ? " open" : "")); sg.style.width = w(r.left); box.append(sg); }
  if (r.left < 0) box.classList.add("over");
  return box;
}
function payReadout(r, ctx) {
  const out = el("div", "pout");
  const head = el("p", "phead");
  head.append(el("b", null, money(r.net, r.cur)), ` a month after taxes`, el("span", "m", ` · from ${r.cur === "USD" ? usd(r.gm * 12) + " a year" : huf(r.gm) + " a month"} gross${ctx.kind === "C" ? " (your figure)" : ""}; taxes and contributions about ${money(r.taxes, r.cur)} a month`));
  out.append(head, payBar(r));
  const ul = el("ul", "prows");
  const row = (cls, label, val, share, note) => { const li = el("li", cls); li.append(el("i", "sw"), el("span", "l", label), el("span", "v", val), el("span", "s", share || "")); if (note) li.append(el("span", "n", note)); ul.append(li); };
  for (const c of r.costed) row(c.k, c.l + (c.k === "housing" ? (ctx.housing === "shared" ? " · half of a 2-bedroom" : r.cur === "USD" ? " · studio" : " · median asking rent") : ""), money(c.v, r.cur), pct(c.v / r.net) + " of take-home");
  for (const c of r.included) row("inc", c.l, "in housing", "", "Included in the gross rent benchmark");
  for (const c of r.missing) row("miss", c.l, "not costed", "", c.k === "housing" ? "No 2026 Budapest source for a shared flat" : c.k === "healthcare" ? "Public insurance is paid through the 18.5% contribution; out-of-pocket costs not costed" : "No 2026 Budapest source located");
  out.append(ul);
  const res = el("p", "presult");
  if (r.left < 0) res.append(el("b", null, `The costed essentials exceed take-home pay by ${money(-r.left, r.cur)} a month.`));
  else if (r.missing.length) res.append(el("b", null, `About ${money(r.left, r.cur)} a month remains after ${r.costed.map(c => c.l.toLowerCase()).join(" and ")}`), ` — ${pct(r.left / r.net)} of take-home, before ${listAnd(r.missing.filter(m => m.k !== "housing").map(m => m.l.toLowerCase()))}, which are not costed.`);
  else res.append(el("b", null, `About ${money(r.left, r.cur)} a month remains after these essentials`), ` — ${pct(r.left / r.net)} of take-home. Not savings: it must also cover everything outside the basket.`);
  out.append(res);
  if (r.cur === "USD" && !r.missing.length) out.append(el("p", "note", `On the same basis as the Budapest estimate (housing and transit only): ${usd(r.afterCore)} a month.`));
  if (ctx.range) out.append(el("p", "note", ctx.range));
  if (ctx.kind === "C" && USDHUF) out.append(el("p", "note", `Reference only: ${r.cur === "USD" ? usd(r.gm * 12) + " a year is about " + huf(r.gm * 12 * USDHUF / 12) + " a month" : huf(r.gm) + " a month is about " + usd(r.gm / USDHUF * 12) + " a year"} at the ECB rate of ${dLong(TX.exchange_rate.date)}. The comparison above uses local costs in local currency, not this conversion.`));
  const d = el("details", "ptax"); d.append(el("summary", null, "Taxes and sources"));
  d.append(dl([...r.parts.map(([l, v]) => [l, `${money(v, r.cur)} a month`]), ["Assumes", r.cur === "USD" ? "One adult, no children, single filer, full-time, living in New York City in 2026; no pre-tax benefits or other deductions. An estimate, not a payroll calculation." : "One adult, no children, full-time employee in Hungary in 2026; no allowances (e.g. under-25 or family). An estimate, not a payroll calculation."],
    ...[...r.costed, ...r.included].map(c => [c.l, el("span", null, `${c.src.source} — ${c.src.reference}. `, safeLink(c.src.url, "source"))])]));
  out.append(d);
  return out;
}
// controls: pick-one buttons, the same idiom as the Show bar
function opts(label, list, cur, on) {
  const g = el("div", "popt"); g.setAttribute("role", "group"); g.setAttribute("aria-label", label); g.append(el("span", "k", label));
  for (const [v, t] of list) { const b = el("button", v === cur ? "on" : null, t); b.type = "button"; b.setAttribute("aria-pressed", String(v === cur));
    b.addEventListener("click", () => { g.querySelectorAll("button").forEach(x => { const o = x === b; x.classList.toggle("on", o); x.setAttribute("aria-pressed", String(o)); }); on(v); }); g.append(b); }
  return g;
}
function boroughSelect(cur, on) {
  const w = el("label", "popt"); w.append(el("span", "k", "Lives in"));
  const s = el("select"); for (const b of BOROS) { const o = el("option", null, b); o.value = b; if (b === cur) o.selected = true; s.append(o); }
  s.addEventListener("change", () => on(s.value)); w.append(s); return w;
}
const defaultBorough = id => { const b = id && CR(id).place.borough; return b && BOROS.includes(b) ? b : "Brooklyn"; };
// A · the calculator for one advertised salary
function advertisedWidget(id) {
  const P = CR(id).pay, st = NAV.wst.get(id) || { point: "min", housing: "alone", area: defaultBorough(id) }, box = el("div", "pwidget"), outBox = el("div");
  NAV.wst.set(id, st);                                                      // remembered while exploring; cleared by Reset
  const fixedBoro = CR(id).place.borough && BOROS.includes(CR(id).place.borough);
  const draw = () => {
    const g = st.point === "min" ? P.annual_min : st.point === "max" ? P.annual_max : (P.annual_min + P.annual_max) / 2;
    const r = afford("NYC", g, st.area, st.housing), lo = afford("NYC", P.annual_min, st.area, st.housing), hi = afford("NYC", P.annual_max, st.area, st.housing);
    outBox.textContent = "";
    outBox.append(payReadout(r, { kind: "A", housing: st.housing, range: P.annual_min !== P.annual_max ? `Across the advertised range (${usdX(P.annual_min)}–${usdX(P.annual_max)} a year): about ${usd(lo.left)}–${usd(hi.left)} a month remains. The range does not say what a successful applicant would be paid.` : null }));
  };
  const pts = [["min", "Minimum"], ...(P.annual_min !== P.annual_max ? [["mid", "Midpoint"], ["max", "Maximum"]] : [])];
  box.append(el("p", "note", `Where the person lives need not be where the job is. ${fixedBoro ? `Set to the job's borough (${st.area}); change it below.` : "The posting gives no borough, so this starts with Brooklyn, the most populous borough; change it below."}`));
  const ctr = el("div", "pctr");
  if (pts.length > 1) ctr.append(opts("Salary", pts, st.point, v => { st.point = v; draw(); }));
  ctr.append(opts("Housing", [["alone", "Living alone"], ["shared", "Sharing a 2-bedroom"]], st.housing, v => { st.housing = v; draw(); }), boroughSelect(st.area, v => { st.area = v; draw(); }));
  box.append(ctr); if (pts.length > 1) box.append(el("p", "note", "Midpoint: halfway between the advertised figures, not itself an advertised salary.")); box.append(outBox);
  draw(); return box;
}
// C · a salary the visitor enters
function scenarioWidget(city0) {
  const st = NAV.scen || (NAV.scen = { city: "NYC", housing: "alone", area: "Brooklyn", v: { NYC: 90000, Budapest: 800000 } }), box = el("div", "pwidget scen"), outBox = el("div"), msg = el("p", "pmsg");
  msg.setAttribute("aria-live", "polite");
  if (city0 && city0 !== st.city) { st.city = city0; st.housing = "alone"; }
  const inp = el("input"); inp.type = "text"; inp.inputMode = "numeric"; inp.autocomplete = "off"; inp.id = "pay-amount-" + Math.random().toString(36).slice(2, 7);
  const lab = el("label", "popt amt"); lab.htmlFor = inp.id; const unit = el("span", "u");
  const ctr = el("div", "pctr"), boroW = el("span"), houseW = el("span");
  const limits = { NYC: [1000, 1000000], Budapest: [10000, 50000000] };
  const draw = () => {
    unit.textContent = st.city === "NYC" ? "$ a year, gross" : "Ft a month, gross";
    boroW.textContent = ""; if (st.city === "NYC") boroW.append(boroughSelect(st.area, v => { st.area = v; draw(); }));
    houseW.textContent = ""; houseW.append(opts("Housing", st.city === "NYC" ? [["alone", "Living alone"], ["shared", "Sharing a 2-bedroom"]] : [["alone", "Renting a flat"]], st.housing, v => { st.housing = v; draw(); }));
    const raw = inp.value.replace(/[\s, $Ft]/g, ""), g = Number(raw), [lo, hi] = limits[st.city];
    outBox.textContent = ""; msg.textContent = "";
    if (!raw) { msg.textContent = "Enter a gross salary to see an estimate."; return; }
    if (!/^\d+(\.\d+)?$/.test(raw) || !isFinite(g)) { msg.textContent = "Please enter a number, such as " + (st.city === "NYC" ? "85000." : "750000."); return; }
    if (g < lo || g > hi) { msg.textContent = `Enter a figure between ${money(lo, st.city === "NYC" ? "USD" : "HUF")} and ${money(hi, st.city === "NYC" ? "USD" : "HUF")} ${st.city === "NYC" ? "a year" : "a month"}.`; return; }
    outBox.append(payReadout(afford(st.city, g, st.area, st.housing), { kind: "C", housing: st.housing }));
  };
  inp.addEventListener("input", () => { st.v[st.city] = inp.value; draw(); });
  lab.append(el("span", "k", "Salary"), inp, unit);
  box.append(el("p", "scen-tag", "Your scenario — not a salary advertised by any employer in this sample."));
  ctr.append(opts("City", [["NYC", "New York City"], ["Budapest", "Budapest"]], st.city, v => { st.city = v; st.housing = "alone"; inp.value = String(st.v[v]); draw(); }), lab, houseW, boroW);
  inp.value = String(st.v[st.city]); box.append(ctr, msg, outBox); draw(); return box;
}
// the Pay section of a job record
function paySection(id) {
  if (!TX) return;
  const P = CR(id).pay || {}, s = sec("Pay", "pay");
  if (P.status === "disclosed") {
    const per = P.period === "hour" ? "an hour" : "a year";
    s.append(el("div", "eyebrow2", "Advertised salary"), el("p", "paynum", `${P.min === P.max ? usdX(P.min) : `${usdX(P.min)}–${usdX(P.max)}`} ${per}`));
    if (/Preserved/.test(P.source_layer)) { const q = el("p", "payq"); q.append(`“${P.verbatim}”`); s.append(q, el("p", "note", `Quoted from the saved job description (${dShort(P.source_date)}). Base pay; the posting lists bonus and benefits separately.`)); }
    else s.append(el("p", "note", `From the City of New York's official listing record for this job, read on ${dLong(CX.reread_utc.slice(0, 10))}; its description matches the one saved on ${dShort(REC(id).capture_date)}. ${cap(P.employment_basis || "")}.`));
    if (P.normalized === "yes") {
      const b = el("button", "txtbtn", "What does this salary cover?"); b.type = "button"; b.setAttribute("aria-expanded", "false");
      const holder = el("div"); holder.hidden = true; let built = false;
      b.addEventListener("click", () => { if (!built) { holder.append(advertisedWidget(id)); built = true; } holder.hidden = !holder.hidden; b.setAttribute("aria-expanded", String(!holder.hidden)); });
      s.append(b, holder);
    } else s.append(el("p", "note", (P.normalization_note || "Not converted to a yearly figure") + ". It is not used in the living-cost estimate."));
  } else {
    s.append(el("p", "paynone", P.status === "not recorded" ? "Salary not recorded." : "Salary not disclosed in the preserved posting."));
    if (P.normalization_note) s.append(el("p", "note", P.normalization_note + "."));
    const b = el("button", "txtbtn sm", "Try a salary scenario instead"); b.type = "button";
    b.addEventListener("click", () => togglePay(true, { city: REC(id).city, from: b })); s.append(b);
  }
}
// the Pay & living costs view
let payFrom = null, payBuilt = false;
function payView(city) {
  const pb = $("#pay-body"); if (payBuilt && !city) return; pb.textContent = ""; payBuilt = true;
  const S = (CX.summary || {}).salary || {};
  const hd = el("header", "rec-head"); hd.append(el("div", "eyebrow", "Pay & living costs")); const h = el("h2", null, "What do these jobs pay, and what could the salaries cover?"); h.tabIndex = -1; h.id = "pay-h"; hd.append(h); pb.append(hd);
  pb.append(el("p", "lead2", `${ST.payN} of the ${ST.jobs} postings state a salary, all in New York (${ST.payGov} City of New York listings, ${ST.payNyt} at The New York Times). None of the ${ST.bud} Budapest postings does in the material preserved, so pay cannot be compared between the cities. New York requires advertised jobs to show a pay range; how often salaries are disclosed says nothing about how high they are.`));
  // A · advertised salaries, New York
  const H3 = t => { const x = el("h3", null, t); pb.append(x); return x; };
  H3(`Advertised salaries · New York · ${S.normalized_annual || 0} yearly figures`);
  const rows = jobsN.map(n => n.id).filter(id => hasPay(id) && CR(id).pay.normalized === "yes").sort((a, b) => CR(b).pay.annual_max - CR(a).pay.annual_max || CR(b).pay.annual_min - CR(a).pay.annual_min);
  const X0 = 60000, X1 = 175000, sx2 = v => (100 * (v - X0) / (X1 - X0)).toFixed(2) + "%";
  const chart = el("div", "pchart"), axis = el("div", "prow axis"); axis.append(el("span", "pt"), (() => { const t = el("span", "ptrack"); for (const v of [60000, 100000, 140000]) { const k = el("i", null, "$" + v / 1000 + "k"); k.style.left = sx2(v); t.append(k); } return t; })(), el("span", "pr", "left each month¹"));
  chart.append(axis);
  for (const id of rows) {
    const P = CR(id).pay, R = REC(id), row = el("div", "prow"), b = el("button", "lnk", R.title); b.type = "button"; b.addEventListener("click", () => select(id, { fly: true }));
    const t = el("span", "pt"); t.append(b, el("span", "m", `${R.stratum === "government" ? "City of New York" : R.employer} · ${CR(id).place.borough || "borough not stated"}`));
    const tr = el("span", "ptrack"), bar = el("i", "rng" + (P.annual_min === P.annual_max ? " one" : "")); bar.style.left = sx2(P.annual_min); bar.style.width = P.annual_min === P.annual_max ? "" : (100 * (P.annual_max - P.annual_min) / (X1 - X0)).toFixed(2) + "%";
    bar.title = ""; tr.append(bar); tr.setAttribute("aria-label", `${usdX(P.annual_min)}${P.annual_min !== P.annual_max ? ` to ${usdX(P.annual_max)}` : ""} a year`);
    const a = defaultBorough(id), lo = afford("NYC", P.annual_min, a, "alone"), hi = afford("NYC", P.annual_max, a, "alone");
    row.append(t, tr, el("span", "pr", P.annual_min === P.annual_max ? usd(lo.left) : `${usd(lo.left)}–${usd(hi.left)}`)); chart.append(row);
  }
  pb.append(chart);
  pb.append(el("p", "note", "¹ Estimated monthly amount left after taxes and the costed essentials, living alone in a studio in the job's borough (Brooklyn where the posting gives none), from the lowest to the highest advertised figure. Open a job for other housing and borough choices."));
  const odd = jobsN.map(n => n.id).filter(id => hasPay(id) && CR(id).pay.normalized !== "yes");
  if (odd.length) { const ul = el("ul", "conn"); for (const id of odd) { const P = CR(id).pay; ul.append(jobLink(id, `${usdX(P.min)}${P.min !== P.max ? `–${usdX(P.max)}` : ""} ${P.period === "hour" ? "an hour" : "a year"} · ${P.normalization_note}`)); } pb.append(el("p", "note", "Advertised but not converted to a yearly salary:"), ul); }
  // C · scenario
  H3("Try a salary");
  pb.append(scenarioWidget(city));
  // method
  H3("How it is estimated");
  pb.append(el("p", null, "Monthly take-home pay, minus a small basket of local essentials, leaves what remains. Each city is costed in its own currency from its own sources; the exchange rate is shown only for reference."));
  pb.append(el("p", null, `New York: taxes for 2026 — federal (IRS Rev. Proc. 2025-32), Social Security and Medicare, New York State (the State's 2026 withholding schedule) and New York City resident tax, plus Paid Family Leave and disability contributions. Essentials from the MIT Living Wage Calculator 2026 for one adult in the chosen borough: housing at HUD's 40th-percentile rent for a studio (or half of a 2-bedroom when sharing), which includes utilities; food, healthcare, phone & internet and other essentials as MIT costs them. Transit is the MTA's $35 weekly fare cap. MIT's entertainment and education costs are left out.`));
  pb.append(el("p", null, `Budapest: 15% personal income tax and an 18.5% social-security contribution, with no allowances. Rent is ingatlan.com's median asking rent for Budapest in early November 2026 (all flat sizes and districts); transit is the BKK monthly pass (8 950 Ft). No 2026 Budapest source was found for food, utilities, phone & internet or other essentials, or for sharing a flat, so these are shown as not costed rather than guessed. Healthcare is financed through the contribution already deducted.`));
  pb.append(el("p", "note", "These are estimates for a stated scenario, not guarantees: actual pay, rent, benefits and spending vary, the two rent benchmarks are defined differently (a 40th-percentile rent including utilities in New York, a median asking rent in Budapest), and equal amounts left over would not mean the same quality of life. No external salary benchmark is used, and no salary is estimated for a posting that did not state one. Sources and formulas: research/context/ in the project."));
}
function togglePay(open, o = {}) {
  const p = $("#pay");
  if (open) { navPush({ kind: "pay" }); hidePanel("key"); hidePanel("why"); payFrom = o.from || document.activeElement; payView(o.city === "Budapest" ? "Budapest" : o.city ? "NYC" : null); }
  p.hidden = !open; $("#btn-pay").setAttribute("aria-expanded", String(open));
  overlays(); placeLabels(); locatorUpdate(); if (!open) navSettle(); navButtons();
  if (open) { $("#pay-h").focus({ preventScroll: true }); p.scrollTop = 0; } else if (payFrom && document.contains(payFrom) && payFrom.offsetParent) { payFrom.focus({ preventScroll: true }); payFrom = null; }
}
$("#btn-pay").addEventListener("click", () => togglePay($("#pay").hidden));
$("#pay-close").addEventListener("click", () => togglePay(false));
if (!TX) $("#btn-pay").hidden = true;

// ------------------------------------------------------------------ navigation history: an in-panel Back
// A trail of the views the visitor actually moved through: records (postings and skills), Pay & living costs, About the data and
// the personal note. Moving from one view to another records the view being left (its panel scroll, open sections, the map's zoom,
// the filters and the search text) and Back restores exactly that, one step at a time. There is no forward branch: after going Back,
// a new move continues the trail from there. Hover, zoom, pan, scrolling, filters and re-selecting the current item record nothing.
// Closing (×, Esc, a click on the empty map, Reset) ends the trail, so an old path never reappears. Deliberately not tied to the
// browser's history: the URL keeps naming the open record (replaceState), and the trail holds more state than a URL can.
const NAV = { stack: [], restoring: false, wst: new Map(), scen: null };
const PANEL = { record: "#inspector", pay: "#pay", key: "#key", why: "#why" }, BACKBTN = { record: "#ins-back", pay: "#pay-back", key: "#key-back", why: "#why-back" };
function curView() {
  if (!$("#why").hidden) return { kind: "why" };
  if (!$("#key").hidden) return { kind: "key" };
  if (!$("#pay").hidden) return { kind: "pay" };
  if (state.selected && !ins.hidden) return { kind: "record", id: state.selected };
  return null;
}
const sameView = (a, b) => !!(a && b && a.kind === b.kind && (a.id || null) === (b.id || null));
const viewTitle = v => v.kind === "record" ? (byId.get(v.id) && byId.get(v.id).kind === "skill" ? byId.get(v.id).label : (REC(v.id) || {}).title || "the previous record")
  : v.kind === "pay" ? "Pay & living costs" : v.kind === "key" ? "About the data" : "Why I made this";
function snapshot(v) {
  const rec = v.kind === "record", cover = rec && insBody.querySelector(".pwidget");
  return { kind: v.kind, id: v.id || null, title: viewTitle(v), scroll: $(PANEL[v.kind]).scrollTop, t: state.t,
    city: state.city, levels: [...state.levels].sort(), fams: [...state.fams].sort(), pay: state.pay, q: qIn.value,
    opens: rec ? [...insBody.querySelectorAll("details")].map(d => d.open) : null, cover: !!(cover && !cover.parentNode.hidden) };
}
// before moving to a new destination: record the view being left. Moving from nothing starts a fresh trail.
function navPush(dest) {
  if (NAV.restoring) return;
  const cur = curView();
  if (!cur) { NAV.stack = []; return; }
  if (sameView(cur, dest)) return;                                   // re-selecting what is already shown
  if (sameView(NAV.stack[NAV.stack.length - 1], cur)) return;        // already recorded by this same action
  NAV.stack.push(snapshot(cur)); if (NAV.stack.length > 80) NAV.stack.shift();
}
// after a panel closes: nothing open ends the trail; a view uncovered beneath drops the entry that duplicates it
function navSettle() {
  if (NAV.restoring) return;
  const cur = curView();
  if (!cur) NAV.stack = [];
  else while (NAV.stack.length && sameView(NAV.stack[NAV.stack.length - 1], cur)) NAV.stack.pop();
  navButtons();
}
function navButtons() {
  const cur = curView(), top = NAV.stack[NAV.stack.length - 1];
  for (const k of Object.keys(BACKBTN)) {
    const b = $(BACKBTN[k]); if (!b) continue;
    const on = !!(cur && top && cur.kind === k);
    b.hidden = !on; if (on) { b.setAttribute("aria-label", `Back to ${top.title}`); b.title = `Back to ${top.title}`; }
    const pnl = $(PANEL[k]); if (pnl) pnl.classList.toggle("navd", on);      // the header makes room for the arrow
  }
}
function hidePanel(k) {
  const p = $(PANEL[k]); if (!p || p.hidden) return; p.hidden = true;
  if (k === "key") $("#btn-key").setAttribute("aria-expanded", "false");
  if (k === "pay") $("#btn-pay").setAttribute("aria-expanded", "false");
  if (k === "why") document.querySelectorAll(".whylink").forEach(b => b.setAttribute("aria-expanded", "false"));
}
function hideOverlays() { const any = ["why", "key", "pay"].some(k => !$(PANEL[k]).hidden); for (const k of ["why", "key", "pay"]) hidePanel(k); if (any) { overlays(); locatorUpdate(); } }
function navBack() {
  let e = NAV.stack.pop(); const cur = curView();
  while (e && sameView(e, cur)) e = NAV.stack.pop();
  if (!e) return navButtons();
  NAV.restoring = true;
  try {
    // the filters and search text as they were, so the earlier view is valid again
    if (e.city !== state.city || e.pay !== state.pay || e.levels.join() !== [...state.levels].sort().join() || e.fams.join() !== [...state.fams].sort().join()) {
      state.city = e.city; state.pay = e.pay; state.levels = new Set(e.levels); state.fams = new Set(e.fams);
      pick("city", e.city); pick("level", e.levels.length === ALLF.levels.length ? "all" : e.levels[0]); pick("fam", e.fams.length === ALLF.fams.length ? "all" : e.fams[0] || "all"); pick("pay", e.pay);
      applyFilters();
    }
    if (qIn.value !== e.q) { qIn.value = e.q; res.hidden = true; markMatches(new Set()); }
    for (const k of ["why", "key", "pay"]) if (k !== e.kind) hidePanel(k);
    if (e.kind === "record") {
      if (state.selected !== e.id || ins.hidden) {
        select(e.id, { keepView: true, still: true });             // no motion replay on the way back
        if (e.cover) { const b = [...insBody.querySelectorAll(".txtbtn")].find(x => /salary cover/.test(x.textContent)); if (b && b.getAttribute("aria-expanded") !== "true") b.click(); }
        const ds = [...insBody.querySelectorAll("details")];
        if (e.opens && ds.length === e.opens.length) ds.forEach((d, i) => { if (e.opens[i] && !d.open) { d.open = true; if (d.id === "ft-details") fillText(); } });
      }
    } else if (e.kind === "pay") { if ($("#pay").hidden) { payView(null); $("#pay").hidden = false; $("#btn-pay").setAttribute("aria-expanded", "true"); } }
    else if (e.kind === "key") { $("#key").hidden = false; $("#btn-key").setAttribute("aria-expanded", "true"); }
    else if (e.kind === "why") { $("#why").hidden = false; document.querySelectorAll(".whylink").forEach(b => b.setAttribute("aria-expanded", "true")); }
    const p = $(PANEL[e.kind]); p.scrollTop = e.scroll; requestAnimationFrame(() => requestAnimationFrame(() => { p.scrollTop = e.scroll; }));
    const t = state.t;
    if (e.t && (Math.abs(t.k - e.t.k) > 1e-6 || Math.abs(t.x - e.t.x) > .5 || Math.abs(t.y - e.t.y) > .5)) svg.transition().duration(dur(380)).ease(d3.easeCubicInOut).call(zoom.transform, e.t);
    overlays(); placeLabels(); locatorUpdate(); setFocus();
  } finally { NAV.restoring = false; }
  navButtons();
  // focus: the Back button again while there is further to go, otherwise the heading of the restored view
  const b = $(BACKBTN[e.kind]);
  if (b && !b.hidden) b.focus({ preventScroll: true });
  else { const h = e.kind === "record" ? ins.querySelector("h2") : e.kind === "pay" ? $("#pay-h") : e.kind === "key" ? $("#key h3") : $("#why-h"); if (h) h.focus({ preventScroll: true }); }
}
for (const k of Object.keys(BACKBTN)) { const b = $(BACKBTN[k]); if (b) b.addEventListener("click", navBack); }

// ------------------------------------------------------------------ locator
const loc = $("#locator"), locSvg = d3.select("#loc-svg").attr("viewBox", `0 0 ${WW} ${WH}`).attr("preserveAspectRatio", "xMidYMid meet");
// The locator sits at the right end of the control bar: a small, always-present thumbnail that never covers the map.
// At the fitted view it rests quietly; once zoomed in, the frame of the current view appears on it.
const locG = locSvg.append("g"), locRect = locSvg.append("rect").attr("fill", "none").attr("stroke", VERM).attr("stroke-width", 44);
function locatorDraw() {
  locG.selectAll("*").remove(); const act = state.active;
  locG.selectAll("line").data(links).join("line").attr("x1", l => byId.get(l.s).x).attr("y1", l => byId.get(l.s).y).attr("x2", l => byId.get(l.t).x).attr("y2", l => byId.get(l.t).y)
    .attr("stroke", INK).attr("stroke-width", 7).attr("stroke-opacity", l => act.has(l.s) ? .28 : .05);
  locG.selectAll("circle").data(nodes).join("circle").attr("cx", n => n.x).attr("cy", n => n.y).attr("r", n => n.kind === "job" ? 26 : 13)
    .attr("fill", n => n.kind === "job" ? VERM : INK).attr("opacity", n => act.has(n.id) ? 1 : .15);
}
function locatorUpdate() {
  const show = !narrow(); loc.hidden = !show; if (!show) return;
  const zoomed = Z() > 1.05; loc.classList.toggle("zoomed", zoomed); locRect.attr("display", zoomed ? null : "none");
  const t = state.t; locRect.attr("x", -t.x / t.k).attr("y", -t.y / t.k).attr("width", stageW / t.k).attr("height", stageH / t.k);
}
loc.addEventListener("click", e => { const b = loc.getBoundingClientRect(), s = Math.min(b.width / WW, b.height / WH), ox = (b.width - WW * s) / 2, oy = (b.height - WH * s) / 2;
  const wx = (e.clientX - b.left - ox) / s, wy = (e.clientY - b.top - oy) / s, k = state.t.k;
  svg.transition().duration(dur(500)).ease(d3.easeCubicInOut).call(zoom.transform, d3.zoomIdentity.translate(stageW / 2 - wx * k, stageH / 2 - wy * k).scale(k)); });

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
window.__atlas = { state, zoom, svg, byId, select, Z, fitTransform, ST, filtered, motion: MO, motionIntro, litNear, strongTie, SIMS, CX, afford, usNet, huNet, togglePay, setShow, NAV, navBack, curView };
})();
