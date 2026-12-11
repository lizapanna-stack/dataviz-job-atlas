// Force-directed edge bundling (Holten & van Wijk 2009), deterministic. Routes each documented
// relation along a smooth path that is attracted to compatible relations; it adds no edges.
function fdeb(edges, opt = {}) {
  const C = opt.cycles ?? 6, K = opt.K ?? 0.1, THR = opt.compat ?? 0.6;
  let S = opt.S0 ?? 0.04, I = opt.I0 ?? 50, Pn = 1;
  const E = edges.map(e => ({ s: [e.x1, e.y1], t: [e.x2, e.y2] }));
  const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const proj = (p, a, b) => { const L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2; const r = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L2; return [a[0] + r * (b[0] - a[0]), a[1] + r * (b[1] - a[1])]; };
  const vis = (P, Qe) => { const i0 = proj(Qe.s, P.s, P.t), i1 = proj(Qe.t, P.s, P.t); const m = [(i0[0] + i1[0]) / 2, (i0[1] + i1[1]) / 2], pm = [(P.s[0] + P.t[0]) / 2, (P.s[1] + P.t[1]) / 2]; const l = len(i0, i1); return l < 1e-9 ? 0 : Math.max(0, 1 - 2 * len(pm, m) / l); };
  const comp = (P, Qe) => {
    const pv = [P.t[0] - P.s[0], P.t[1] - P.s[1]], qv = [Qe.t[0] - Qe.s[0], Qe.t[1] - Qe.s[1]];
    const lp = Math.hypot(...pv), lq = Math.hypot(...qv); if (lp < 1e-6 || lq < 1e-6) return 0;
    const ang = Math.abs((pv[0] * qv[0] + pv[1] * qv[1]) / (lp * lq));
    const la = (lp + lq) / 2, sc = 2 / (la / Math.min(lp, lq) + Math.max(lp, lq) / la);
    const pm = [(P.s[0] + P.t[0]) / 2, (P.s[1] + P.t[1]) / 2], qm = [(Qe.s[0] + Qe.t[0]) / 2, (Qe.s[1] + Qe.t[1]) / 2];
    const ps = la / (la + len(pm, qm));
    return ang * sc * ps * Math.min(vis(P, Qe), vis(Qe, P));
  };
  const cl = E.map(() => []);
  for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) if (comp(E[i], E[j]) >= THR) { cl[i].push(j); cl[j].push(i); }
  let sub = E.map(e => [e.s, [(e.s[0] + e.t[0]) / 2, (e.s[1] + e.t[1]) / 2], e.t]);
  const resample = (pts, n) => { // n interior points
    const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { tot += len(pts[i - 1], pts[i]); L.push(tot); }
    const out = [pts[0]], step = tot / (n + 1); let seg = 0, acc = 0;
    for (let k = 1; k <= n; k++) { const d = k * step; while (seg < L.length - 1 && L[seg] < d) seg++; const prev = seg === 0 ? 0 : L[seg - 1]; const r = (d - prev) / Math.max(1e-9, L[seg] - prev); const a = pts[seg], b = pts[seg + 1]; out.push([a[0] + r * (b[0] - a[0]), a[1] + r * (b[1] - a[1])]); }
    out.push(pts[pts.length - 1]); return out;
  };
  for (let c = 0; c < C; c++) {
    if (c > 0) { Pn *= 2; S /= 2; I = Math.round(I * 2 / 3); }
    sub = sub.map(p => resample(p, Pn));
    for (let it = 0; it < I; it++) {
      const F = sub.map(p => p.map(() => [0, 0]));
      for (let e = 0; e < sub.length; e++) {
        const p = sub[e], kp = K / (len(E[e].s, E[e].t) * (Pn + 1));
        for (let i = 1; i <= Pn; i++) {
          let fx = kp * (p[i - 1][0] - p[i][0] + p[i + 1][0] - p[i][0]), fy = kp * (p[i - 1][1] - p[i][1] + p[i + 1][1] - p[i][1]);
          for (const o of cl[e]) { const q = sub[o][i]; const dx = q[0] - p[i][0], dy = q[1] - p[i][1], d = Math.hypot(dx, dy); if (d > 1e-4) { fx += dx / d; fy += dy / d; } }
          F[e][i] = [fx, fy];
        }
      }
      for (let e = 0; e < sub.length; e++) for (let i = 1; i <= Pn; i++) { sub[e][i] = [sub[e][i][0] + S * F[e][i][0], sub[e][i][1] + S * F[e][i][1]]; }
    }
  }
  return sub;
}
module.exports = { fdeb };
