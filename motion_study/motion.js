// Motion study for the atlas: an isolated prototype. The production files in ../site are loaded unchanged.
// Every motion grows real strands along their stored routes and then restores them exactly; no strand, node or
// position is invented or moved. Order is never chronological: it follows counts, similarity rank or line length,
// and the study note says which.
(() => {
  const A = window.__atlas, d3 = window.d3, html = document.documentElement, svg = document.querySelector("#map");
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  const Q = new URLSearchParams(location.search), SEEK = Q.get("seek"), SEEK_T = +(Q.get("t") || 0), SEEK_ID = Q.get("id");
  const clamp = x => x < 0 ? 0 : x > 1 ? 1 : x, lerp = (a, b, p) => a + (b - a) * p, ease = d3.easeQuadInOut;
  const DIM = .16, FADE = 220;
  const nodeEl = id => document.querySelector(`#glyphs g.node[data-id="${CSS.escape(id)}"]`);
  const labEls = id => [...document.querySelectorAll(`#labels g.lab[data-id="${CSS.escape(id)}"]`)];
  const tidy = t => String(t || "").replace(/\s+,/g, ",").replace(/\s+/g, " ").trim();

  // ---------------------------------------------------------------- strand geometry (read from the production DOM)
  const strands = [...document.querySelectorAll("#strands g.strand")].map(g => {
    const l = g.__data__, r = l.route, C = [0];
    for (let i = 1; i < r.length; i++) C.push(C[i - 1] + Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]));
    const n = r.length - 1, cut = [0, Math.round(n * .25), Math.round(n * .5), Math.round(n * .75), n], text = l.ev === "text";
    const segs = [...g.querySelectorAll("path")].map((p, k) => ({ p, d0: p.getAttribute("d"), lo: text ? C[cut[k]] : 0, hi: text ? C[cut[k + 1]] : C[n], dotted: !text }));
    return { g, l, r, C, L: C[n], segs, job: l.s, skill: l.t };
  });
  const at = (s, x) => { let i = d3.bisectRight(s.C, x) - 1; i = Math.max(0, Math.min(s.C.length - 2, i));
    const span = s.C[i + 1] - s.C[i] || 1, t = (x - s.C[i]) / span, a = s.r[i], b = s.r[i + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  // show the stretch [a, b] of a strand (lengths along its route; route[0] is the posting, the end is the skill)
  function show(s, a, b, fromSkill) {
    for (const g of s.segs) {
      const lo = Math.max(a, g.lo), hi = Math.min(b, g.hi);
      if (hi - lo < .01) { g.p.setAttribute("d", ""); continue; }
      const pts = [at(s, lo)]; for (let i = 0; i < s.C.length; i++) if (s.C[i] > lo && s.C[i] < hi) pts.push(s.r[i]); pts.push(at(s, hi));
      if (g.dotted && fromSkill) pts.reverse();          // anchor the dots at the growing end's origin so they do not crawl
      g.p.setAttribute("d", "M" + pts.join("L"));
    }
  }
  const grow = (s, p, fromSkill) => fromSkill ? show(s, s.L * (1 - p), s.L, true) : show(s, 0, s.L * p, false);

  // ---------------------------------------------------------------- study note (prototype only)
  const bar = document.createElement("div"); bar.id = "mx-bar";
  bar.innerHTML = `<span class="mx-tag">Motion study</span><span class="mx-sub">prototype · the published atlas is unchanged</span>
    <button type="button" data-mx="intro">Replay introduction</button><button type="button" data-mx="job">Trace a posting</button>
    <button type="button" data-mx="skill">Reveal a skill</button><button type="button" data-mx="skip" hidden>Skip</button>
    <p id="mx-note" aria-live="polite"></p>`;
  document.body.append(bar);
  const note = bar.querySelector("#mx-note"), skipBtn = bar.querySelector('[data-mx="skip"]');
  const say = t => { note.textContent = t; };
  const DEMO_JOB = "SOC:793631:external", DEMO_SKILL = "s:powerbi";
  bar.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const k = b.dataset.mx;
    if (k === "skip") return finish();
    if (k === "intro") { A.select(null); return intro(); }
    if (k === "job") { A.select(null); requestAnimationFrame(() => A.select(DEMO_JOB)); }
    if (k === "skill") { A.select(null); requestAnimationFrame(() => A.select(DEMO_SKILL)); } });

  // ---------------------------------------------------------------- engine: one run at a time, deterministic in t
  let run = null, persist = [];
  function play(spec, seekT) {
    finish(); run = spec; svg.classList.add("mx-anim"); spec.prepare && spec.prepare();
    if (spec.caption) say(spec.caption);
    if (seekT != null) { frame(seekT); return; }
    skipBtn.hidden = spec.kind !== "intro";
    run.t0 = performance.now();
    const tick = () => { if (!run || run !== spec) return; const t = performance.now() - run.t0; frame(t); if (t < run.end) run.raf = requestAnimationFrame(tick); else finish(); };
    run.raf = requestAnimationFrame(tick);
  }
  function frame(t) {
    for (const k of run.lines) grow(k.s, ease(clamp((t - k.start) / k.dur)), k.fromSkill);
    for (const n of run.nodes) { const o = lerp(n.from, n.to, clamp((t - n.at) / FADE)); n.el.style.opacity = o; for (const lb of n.labs || []) lb.style.opacity = clamp((t - n.at) / FADE); }
    run.extra && run.extra(t);
  }
  function finish() {
    if (!run) return; const r = run; run = null; cancelAnimationFrame(r.raf);
    for (const k of r.lines) for (const g of k.s.segs) g.p.setAttribute("d", g.d0);
    for (const n of r.nodes) { n.el.style.opacity = ""; for (const lb of n.labs || []) lb.style.opacity = ""; }
    r.restore && r.restore(); svg.classList.remove("mx-anim"); html.classList.remove("mx-pre"); skipBtn.hidden = true;
  }
  const clearPersist = () => { persist.forEach(e => e.classList.remove("mx-x")); persist = []; };

  // ---------------------------------------------------------------- A. introduction: the network assembles from its skills
  function introSpec() {
    const skills = [...A.byId.values()].filter(n => n.kind === "skill").sort((a, b) => b.df - a.df || a.label.localeCompare(b.label));
    const maxL = d3.max(strands, s => s.L), lines = [], nodes = [], arrive = new Map();
    skills.forEach((sk, r) => {
      const st = 300 + r * 55; nodes.push({ el: nodeEl(sk.id), from: 0, to: 1, at: st });
      for (const s of strands.filter(s => s.skill === sk.id)) { const dur = 450 + 650 * s.L / maxL; lines.push({ s, start: st, dur, fromSkill: true });
        arrive.set(s.job, Math.min(arrive.get(s.job) ?? Infinity, st + dur)); }
    });
    const last = d3.max([...arrive.values()]);
    for (const n of A.byId.values()) if (n.kind === "job") nodes.push({ el: nodeEl(n.id), from: 0, to: 1, at: (arrive.get(n.id) ?? last) - 120 });
    const labels = document.querySelector("#labels"), lone = [...document.querySelectorAll("#poster .pnote")].find(e => /names no visualization skill/.test(e.textContent));
    return { kind: "intro", lines, nodes, end: last + 520,
      caption: `Each skill's lines grow out to the postings that mention it — ${strands.length} lines, ${skills.length} skills, ${nodes.length - skills.length} postings. Skills enter in order of how many postings mention them; a posting appears when its first line reaches it. This is not a timeline. Click or press any key to skip.`,
      prepare() { html.classList.remove("mx-pre"); },
      extra(t) { const p = clamp((t - last) / 450); labels.style.opacity = p; if (lone) lone.style.opacity = p; },
      restore() { labels.style.opacity = ""; if (lone) lone.style.opacity = ""; say("Click a posting or a skill."); } };
  }
  function intro(seekT) { A.select(null); play(introSpec(), seekT); }
  const skipIntro = () => { if (run && run.kind === "intro") finish(); };
  for (const ev of ["pointerdown", "keydown", "wheel"]) window.addEventListener(ev, e => { if (e.target.closest && e.target.closest("#mx-bar")) return; skipIntro(); }, { capture: true, passive: true });

  // ---------------------------------------------------------------- B. a posting: its skills, then the roles reached through them
  const settled = el => { const o = el.style.opacity; el.style.opacity = ""; const v = +getComputedStyle(el).opacity; el.style.opacity = o; return v; };
  function rankedNear(id) {
    const near = [...document.querySelectorAll("#glyphs g.node.near")].map(e => e.dataset.id);
    const lists = [...document.querySelectorAll("#ins-body ul.simlist")];
    const titleOf = j => tidy(ATLAS_DATA.jobs[j] && ATLAS_DATA.jobs[j].title);
    const order = lists.length ? [...lists[0].querySelectorAll("li .lnk")].map(b => tidy(b.textContent)) : [];
    near.sort((a, b) => (order.indexOf(titleOf(a)) + 99) % 99 - (order.indexOf(titleOf(b)) + 99) % 99);
    // the closest posting in the other city, when the record lists it separately (outside the top five)
    let cross = null; const h4 = [...document.querySelectorAll("#ins-body h4")].find(h => /^Closest in /.test(h.textContent));
    if (h4 && lists[1]) { const t = tidy(lists[1].querySelector(".lnk").textContent), city = ATLAS_DATA.jobs[id].city;
      cross = Object.keys(ATLAS_DATA.jobs).find(j => j !== id && ATLAS_DATA.jobs[j].city !== city && titleOf(j) === t && A.byId.has(j)) || null; }
    return { near, cross };
  }
  function jobSpec(id) {
    const own = strands.filter(s => s.job === id), mine = new Set(own.map(s => s.skill)), lines = [], nodes = [];
    const { near, cross } = rankedNear(id);
    own.forEach(s => { lines.push({ s, start: 0, dur: 520, fromSkill: false }); });
    for (const sk of mine) { const el = nodeEl(sk); nodes.push({ el, from: DIM, to: settled(el), at: 420, labs: labEls(sk) }); }
    const reach = (j, start) => { const el = nodeEl(j);
      for (const s of strands.filter(s => s.job === j && mine.has(s.skill))) lines.push({ s, start, dur: 560, fromSkill: true });
      nodes.push({ el, from: DIM, to: settled(el), at: start + 460, labs: labEls(j) }); };
    near.forEach((j, r) => reach(j, 760 + r * 150));
    let end = 760 + Math.max(0, near.length - 1) * 150 + 560;
    if (cross) {           // not lit by the published atlas: the study lights it like a closest role, after a short beat
      const start = end + 150; persist = [nodeEl(cross), ...strands.filter(s => s.job === cross && mine.has(s.skill)).map(s => s.g)];
      persist.forEach(e => e.classList.add("mx-x")); reach(cross, start); end = start + 560; }
    const R = ATLAS_DATA.jobs[id], other = R.city === "Budapest" ? "New York" : "Budapest";
    const nx = near.filter(j => ATLAS_DATA.jobs[j].city !== R.city).length;
    return { kind: "job", lines, nodes, end,
      caption: `Selected posting · first, its ${mine.size} documented skill${mine.size === 1 ? "" : "s"} · then the ${near.length} closest role${near.length === 1 ? "" : "s"}, reached along the skills they share, closest first${nx ? ` (${nx} in ${other})` : ""}${cross ? ` · last, the closest in ${other}` : ""}.` };
  }

  // ---------------------------------------------------------------- C. a skill: its postings, reached along their own lines
  function skillSpec(id) {
    const own = strands.filter(s => s.skill === id), maxL = d3.max(own, s => s.L) || 1, lines = [], nodes = [];
    for (const s of own) { const dur = 260 + 520 * s.L / maxL; lines.push({ s, start: 60, dur, fromSkill: true });
      const el = nodeEl(s.job); nodes.push({ el, from: DIM, to: settled(el), at: 60 + dur - 100, labs: labEls(s.job) }); }
    const n = A.byId.get(id), bud = own.filter(s => ATLAS_DATA.jobs[s.job].city === "Budapest").length;
    return { kind: "skill", lines, nodes, end: 60 + d3.max(lines, k => k.dur) + FADE,
      caption: `Selected skill · the ${own.length} postings that mention ${n.label} (New York ${own.length - bud} · Budapest ${bud}), reached along their own lines; nearer postings light first only because their lines are shorter.` };
  }

  // ---------------------------------------------------------------- wiring: follow the atlas's own selection
  let last = A.state.selected;
  function onSelect(id) {
    if (run && run.kind === "intro") finish();
    finish(); clearPersist();
    if (!id) { say("Click a posting or a skill."); return; }
    if (RM.matches) return;
    const n = A.byId.get(id); if (!n) return;
    play(n.kind === "job" ? jobSpec(id) : skillSpec(id));
  }
  const watch = () => { const s = A.state.selected; if (s !== last) { last = s; onSelect(s); } requestAnimationFrame(watch); };

  const start = () => {
    if (RM.matches) { html.classList.remove("mx-pre"); say("Reduced motion is on: no motion plays, and the atlas works as it does now."); return; }
    if (SEEK) {            // deterministic frames for the preview recordings
      if (SEEK === "intro") return intro(SEEK_T);
      html.classList.remove("mx-pre"); if (SEEK === "none") return say("Click a posting or a skill.");
      A.select(SEEK_ID); last = SEEK_ID; const n = A.byId.get(SEEK_ID);
      return play(n.kind === "job" ? jobSpec(SEEK_ID) : skillSpec(SEEK_ID), SEEK_T);
    }
    if (A.state.selected) { html.classList.remove("mx-pre"); last = A.state.selected; onSelect(last); }
    else intro();
    requestAnimationFrame(watch);
  };
  const wait = () => html.dataset.ready === "1" ? start() : setTimeout(wait, 30);
  wait();
})();
