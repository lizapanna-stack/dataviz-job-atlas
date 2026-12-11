// World layout for the atlas (1920 × 1080 world units), identical to the poster composition.
//   node build/layout.mjs build/graph.json build/network.json
// 1. rotate the spectral coordinates by −75° (composition choice), fit them into the frame;
// 2. nudge glyphs apart where they would overlap at poster size (d3.forceCollide, fixed ticks);
// 3. route each documented mention with force-directed edge bundling (no strand added or removed).
import fs from "node:fs";
import { createRequire } from "node:module";
import * as d3 from "d3";
const require = createRequire(import.meta.url);
const { fdeb } = require("./fdeb.cjs");
const G = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const W = 1920, H = 1080, ROT = -75, FR = { l: 60, r: 1880, t: 74, b: 1032 }, GS = 1.45;
const body = G.nodes.filter((n) => n.sx != null);
const a = (ROT * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
const raw = new Map(body.map((n) => [n.id, [n.sx * ca - n.sy * sa, n.sx * sa + n.sy * ca]]));
const xs = [...raw.values()].map((p) => p[0]), ys = [...raw.values()].map((p) => p[1]);
const [x0, x1] = d3.extent(xs), [y0, y1] = d3.extent(ys);
const k0 = Math.min((FR.r - FR.l) / (x1 - x0), (FR.b - FR.t) / (y1 - y0));
const ox = FR.l + (FR.r - FR.l - (x1 - x0) * k0) / 2, oy = FR.t + (FR.b - FR.t - (y1 - y0) * k0) / 2;
const jr0 = (n) => (5 + 4.6 * Math.sqrt(n.deg)) * GS, sr0 = (n) => (2.6 + 1.9 * Math.sqrt(n.df)) * (1 + (GS - 1) * 0.6);
const tmp = body.map((n) => { const p = raw.get(n.id); const x = ox + (p[0] - x0) * k0, y = oy + (p[1] - y0) * k0; return { id: n.id, n, x, y, hx: x, hy: y }; });
d3.forceSimulation(tmp).force("x", d3.forceX((d) => d.hx).strength(0.25)).force("y", d3.forceY((d) => d.hy).strength(0.25))
  .force("c", d3.forceCollide((d) => (d.n.kind === "job" ? jr0(d.n) + 4 : sr0(d.n) + 7)).strength(0.9).iterations(3)).stop().tick(300);
const P = new Map(tmp.map((d) => [d.id, [d.x, d.y]]));
const routes = fdeb(G.links.map((l) => { const s = P.get(l.s), t = P.get(l.t); return { x1: s[0], y1: s[1], x2: t[0], y2: t[1] }; }), { cycles: 6, S0: 1, I0: 60, K: 0.1, compat: 0.5 });
const r1 = (v) => Math.round(v * 10) / 10;
const nodes = G.nodes.map((n) => { const p = P.get(n.id) || [62, 74]; return { ...n, x: r1(p[0]), y: r1(p[1]), lone: !P.has(n.id) }; });
nodes.forEach((n) => { delete n.sx; delete n.sy; });
const links = G.links.map((l, i) => ({ ...l, route: routes[i].map((p) => [r1(p[0]), r1(p[1])]) }));
fs.writeFileSync(process.argv[3], JSON.stringify({ world: { w: W, h: H, rotation: ROT, frame: FR }, nodes, links }));
console.log("nodes", nodes.length, "links", links.length, "route points", links[0].route.length, "lone", nodes.filter((n) => n.lone).map((n) => n.id));
