"""Job–skill graph and its spectral coordinates (deterministic).

  python3 -I build/graph.py <atlas.json> <out graph.json>

Nodes: the 49 strict-Option-A postings and the 26 visualization skills they name (skill groups
used as links; data languages such as SQL/Python/Excel and DAX are documented but not links).
Links: one per documented job→skill mention, with its evidence class.
Position: 2nd/3rd eigenvectors of the normalized Laplacian of the graph's 2-core, every mention
weighted 1 (evidence quality is drawn, never used to move nodes). Nodes outside the 2-core are
placed beside the mean of their anchored neighbours, pushed slightly outward.
"""
import json, math, sys
import numpy as np
A = json.load(open(sys.argv[1]))
SK = {s["id"]: s for s in A["skills"]}
jobs = sorted([n for n in A["nodes"] if n["level"] != "HOLD"], key=lambda n: n["id"])
links, df, dff = [], {}, {}
for n in jobs:
    for k in n["skills"]:
        if not SK[k["id"]]["edge_eligible"]: continue
        ev = "text" if k["source"] == "full text" else "preferred" if k["source"] == "recorded (preferred)" else "recorded"
        links.append({"s": n["id"], "t": "s:" + k["id"], "ev": ev, "source": k["source"]})
        df[k["id"]] = df.get(k["id"], 0) + 1
        if ev == "text": dff[k["id"]] = dff.get(k["id"], 0) + 1
deg = {}
for l in links: deg[l["s"]] = deg.get(l["s"], 0) + 1
nodes = [{"id": n["id"], "kind": "job", "deg": deg.get(n["id"], 0)} for n in jobs] + \
        [{"id": "s:" + k, "kind": "skill", "skill": k, "label": SK[k]["label"], "group": SK[k]["group"], "df": df[k], "dfFull": dff.get(k, 0)} for k in sorted(df)]
# 2-core
E = [(l["s"], l["t"]) for l in links]
while True:
    d = {}
    for a, b in E: d[a] = d.get(a, 0) + 1; d[b] = d.get(b, 0) + 1
    leaves = {k for k, v in d.items() if v < 2}
    if not leaves: break
    E = [(a, b) for a, b in E if a not in leaves and b not in leaves]
ids = sorted({a for a, _ in E} | {b for _, b in E}); ix = {k: i for i, k in enumerate(ids)}
M = np.zeros((len(ids), len(ids)))
for l in links:
    if l["s"] in ix and l["t"] in ix: M[ix[l["s"]], ix[l["t"]]] += 1; M[ix[l["t"]], ix[l["s"]]] += 1
Dm = np.diag(1 / np.sqrt(M.sum(1)))
w, V = np.linalg.eigh(np.eye(len(ids)) - Dm @ M @ Dm)
U = Dm @ V[:, 1:4]
for k in range(3):
    if U[ix["s:p_dash"], k] > 0: U[:, k] *= -1
SP = {k: [round(float(U[i, 0]), 5), round(float(U[i, 1]), 5)] for k, i in ix.items()}
pos = {k: [v[0], v[1]] for k, v in SP.items()}
nb = {}
for l in links: nb.setdefault(l["s"], []).append(l["t"]); nb.setdefault(l["t"], []).append(l["s"])
for _ in range(4):
    for n in nodes:
        if n["id"] in pos or n["id"] not in nb: continue
        anc = [pos[m] for m in sorted(nb[n["id"]]) if m in pos]
        if anc:
            mx = sum(p[0] for p in anc) / len(anc); my = sum(p[1] for p in anc) / len(anc); dd = math.hypot(mx, my) or 1
            pos[n["id"]] = [mx + 0.022 * mx / dd, my + 0.022 * my / dd]
for n in nodes:
    p = pos.get(n["id"]); n["sx"], n["sy"] = (round(p[0] * 1000, 2), round(p[1] * 1000, 2)) if p else (None, None)
json.dump({"nodes": nodes, "links": links, "two_core": len(ids), "eigenvalues": [round(float(x), 4) for x in w[:4]]}, open(sys.argv[2], "w"))
print("nodes", len(nodes), "links", len(links), "2-core", len(ids), "eig", [round(float(x), 3) for x in w[:3]])
