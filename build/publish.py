"""Publication build (2026-11-30): the validated publication dataset → the public atlas data.

Inputs (all in the project, all frozen or researcher-written):
  research/archive/atlas-data.prepublication.js     the atlas data as it stood before validation (positions, routes, records, evidence)
  research/validation/outcomes.json                 record-level outcomes from research/validate.py
  research/validation/researcher_decisions.json     the researcher's own decisions (D1, D2)
Outputs:
  site/data/atlas-data.js                            the data the public atlas loads (published records only)
  site/data/postings.csv, mentions.csv, network_nodes.csv
  research/publication/publication_records.csv, publication_links.csv

Rules
  • Only records whose outcome is RETAIN / RECLASSIFY, or DECISION settled by the researcher as CORE/RELATED, are published.
  • Internal workflow fields (audit notes, earlier model passes, review flags) are not published; they stay in the archive.
  • Existing node positions and routes are kept exactly. Nodes, links and skills are never invented.
  • A record that enters the map (reclassified from HOLD) needs a position. The original spectral layout cannot be re-run here
    (its source package and runtime are not in this project), so the node is placed deterministically next to the skills it
    documents, at the nearest free spot, and its links are drawn as simple curves. This is documented in the change log.
python -I build/publish.py
"""
import csv, json, math
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
src = (ROOT / "research/archive/atlas-data.prepublication.js").read_text(encoding="utf-8")
D = json.loads(src[src.index("=") + 1:].strip().rstrip(";"))
O = json.loads((ROOT / "research/validation/outcomes.json").read_text(encoding="utf-8"))["outcomes"]
RD = json.loads((ROOT / "research/validation/researcher_decisions.json").read_text(encoding="utf-8"))["decisions"]
ALL = {**D["jobs"], **{h["id"]: h for h in D["held"]}}

# reading of the evidence shown in "Why it is here" for records whose evidence or status changed in validation
RULE_TEXT = {
    "GH:thenewyorktimes:4728037005": "title names graphics; duties design and build graphics and produce visual and data-based multimedia journalism",
    "GH:thenewyorktimes:4758720005": "one duty builds reporting and dashboards for department metrics; information governance is the main role",
}
PRIVATE_FIELDS = ["audit", "flags", "human_validated", "rev3_level", "rev3_family", "v1_level", "v1_family", "review_note", "cohort"]
PRIVATE_SOURCE = ["fp_filters", "human_review", "inclusion_reason", "inclusion_recorded"]
norm = lambda s: " ".join((s or "").split())

published = {rid: o for rid, o in O.items() if o["publish"]}
jobs = {}
for rid, o in published.items():
    r = json.loads(json.dumps(ALL[rid]))                       # deep copy
    r["level"], r["family"] = o["level"], o["family"]
    if norm(o["evidence"]) != norm(r["evidence"]):
        r["evidence"] = o["evidence"]
        S = r["source"]
        if S.get("kind") == "preserved":                        # point "see it in the full description" at the new evidence
            i = S["text"].find(o["evidence"][:60]); S["evidence_range"] = [i, i + len(o["evidence"])] if i >= 0 else None
    if rid in RULE_TEXT: r["review_rule"] = RULE_TEXT[rid]
    r["classified_by"] = "researcher decision" if rid in RD else "evidence check"
    # Open status, established from the original collection (dataviz-pilot phase3_1: collect_live.bat, run 2026-11-25T20:59Z;
    # raw records and observations_log.csv all data_provenance=live_api). The collectors wrote the fixed string
    # "present in live/mocked … response" into every record regardless of mode, so that string is not evidence; the
    # data_provenance field is. A Greenhouse board API response lists only postings published on the board, so presence
    # means listed as open. The City of New York jobs feed query had no date or status condition and no posting or expiry
    # date was kept, so for those records only the live capture is established.
    S = r["source"]
    if r.get("verification") == "verified_open_at_capture":
        if r.get("source_channel") == "socrata":
            r["verification"] = "captured_live_feed"
            r["verification_label"] = "Captured from the City of New York's live jobs feed on 25 November 2026; the record does not establish whether the posting was open. Not rechecked since."
            S["open_status"], S["open_evidence"] = "not established", "captured from the live NYC jobs feed (data_provenance=live_api); no posting or expiry date recorded"
        elif r.get("source_channel") == "greenhouse":
            r["verification_label"] = "Listed on the employer's live job board (Greenhouse API) on 25 November 2026. Not rechecked since."
            S["open_status"], S["open_evidence"] = "listed open at capture", "present in the live Greenhouse board response (data_provenance=live_api)"
    for k in PRIVATE_FIELDS: r.pop(k, None)
    for k in PRIVATE_SOURCE: r["source"].pop(k, None)
    jobs[rid] = r

nodes = [n for n in D["nodes"] if n["kind"] == "skill" or n["id"] in jobs]
links = [l for l in D["links"] if l["s"] in jobs]
byId = {n["id"]: n for n in nodes}

# records entering the map: place next to their documented skills (deterministic), never moving existing nodes
for rid in [j for j in jobs if j not in byId]:
    sk = [s for s in jobs[rid]["skills"] if s.get("link") and ("s:" + s["id"]) in byId]
    if sk:
        cx = sum(byId["s:" + s["id"]]["x"] for s in sk) / len(sk); cy = sum(byId["s:" + s["id"]]["y"] for s in sk) / len(sk)
    else:
        cx, cy = D["world"]["w"] * .1, D["world"]["h"] * .1
    pos = None
    for rad in range(56, 400, 8):                                # nearest free spot: ≥ 40 units from every node, inside the frame,
        for a in range(0, 360, 10):                              # clear of the title column
            x, y = cx + rad * math.cos(math.radians(a + 90)), cy + rad * math.sin(math.radians(a + 90))
            fr = D["world"]["frame"]
            if not (fr["l"] < x < fr["r"] and fr["t"] < y < fr["b"]) or (x > 1450 and y < 560): continue
            if all(math.hypot(x - n["x"], y - n["y"]) >= 40 for n in nodes): pos = (round(x, 1), round(y, 1)); break
        if pos: break
    node = {"id": rid, "kind": "job", "deg": 0, "x": pos[0], "y": pos[1], "lone": False, "placed": "publication (next to its skills)"}
    nodes.append(node); byId[rid] = node
    for s in sk:
        t = byId["s:" + s["id"]]; (x0, y0), (x1, y1) = pos, (t["x"], t["y"])
        mx, my, L = (x0 + x1) / 2, (y0 + y1) / 2, math.hypot(x1 - x0, y1 - y0) or 1
        bx, by = mx - (y1 - y0) / L * L * .12, my + (x1 - x0) / L * L * .12        # gentle quadratic bend
        route = [[round((1 - u) ** 2 * x0 + 2 * (1 - u) * u * bx + u * u * x1, 1), round((1 - u) ** 2 * y0 + 2 * (1 - u) * u * by + u * u * y1, 1)]
                 for u in [i / 12 for i in range(13)]]
        ev = "text" if s["source"] == "full text" else ("preferred" if "preferred" in s["source"] else "recorded")
        links.append({"s": rid, "t": t["id"], "ev": ev, "source": s["source"], "route": route})

# derived values, recomputed from the published links only
for n in nodes:
    if n["kind"] == "job": n["deg"] = sum(1 for l in links if l["s"] == n["id"]); n["lone"] = n["deg"] == 0
    else:
        ls = [l for l in links if l["t"] == n["id"]]; n["df"] = len(ls); n["dfFull"] = sum(1 for l in ls if l["ev"] == "text")
nodes = [n for n in nodes if n["kind"] == "job" or n["df"] > 0]         # a skill with no published link is not drawn
J = list(jobs.values())
meta = {
    "title": "Data Visualization Jobs — Budapest & New York",
    "author": "Liza Panna Sas",
    "credit": "Research, concept & visualization by Liza Panna Sas · 2026",
    "classification": "Strict Option A, validated 2026-11-30",
    "collection": "Job advertisements collected in November 2026 (historical observations; not rechecked for current availability).",
    "counts": {"postings": len(J), "core": sum(r["level"] == "CORE" for r in J), "related": sum(r["level"] == "RELATED" for r in J),
               "new_york": sum(r["city"] == "NYC" for r in J), "budapest": sum(r["city"] == "Budapest" for r in J),
               "skills": sum(n["kind"] == "skill" for n in nodes), "links": len(links),
               "researcher_decisions": sum(r["classified_by"] == "researcher decision" for r in J)},
}
OUT = dict(D, meta=meta, jobs=jobs, held=[], nodes=nodes, links=links)
(ROOT / "site/data/atlas-data.js").write_text("/* generated by build/publish.py from the validated publication dataset — do not edit */\nwindow.ATLAS_DATA = "
                                              + json.dumps(OUT, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")

# CSVs: public data folder and the publication record set
FAM = {k: v["label"] for k, v in D["families"].items()}
city = lambda c: "New York" if c == "NYC" else c
prow = [{"record_id": r["id"], "title": r["title"], "employer": r["employer"], "city": city(r["city"]), "stratum": r.get("stratum"),
         "classification": r["level"], "functional_family": FAM.get(r["family"], r["family"]), "product_context": r.get("product_context", ""),
         "classified_by": r["classified_by"], "evidence": r["evidence"],
         "evidence_type": "preserved full description" if r["source"]["kind"] == "preserved" else "recorded excerpt",
         "source_url": r.get("source_url"), "source_channel": r.get("source_channel"), "capture_date": r.get("capture_date"),
         "open_status_at_capture": r.get("verification_label"), "rechecked_open_now": "no",
         "location": r.get("geo_detail"), "documented_viz_skills": byId[r["id"]]["deg"],
         "x": byId[r["id"]]["x"], "y": byId[r["id"]]["y"]} for r in sorted(J, key=lambda r: (r["city"], r["id"]))]
lrow = [{"record_id": l["s"], "skill_id": l["t"], "skill": byId[l["t"]]["label"], "evidence": l["ev"], "source": l["source"]} for l in links]
nrow = [{"id": n["id"], "kind": n["kind"], "label": (jobs[n["id"]]["title"] if n["kind"] == "job" else n["label"]), "x": n["x"], "y": n["y"],
         "documented": (n["deg"] if n["kind"] == "job" else n["df"])} for n in nodes]
def wcsv(p, rows):
    p.parent.mkdir(parents=True, exist_ok=True)
    with open(p, "w", newline="", encoding="utf-8") as fh: w = csv.DictWriter(fh, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
wcsv(ROOT / "site/data/postings.csv", prow); wcsv(ROOT / "site/data/mentions.csv", lrow); wcsv(ROOT / "site/data/network_nodes.csv", nrow)
wcsv(ROOT / "research/publication/publication_records.csv", prow); wcsv(ROOT / "research/publication/publication_links.csv", lrow)
old = ROOT / "site/data/classification_audit.csv"
if old.exists(): old.unlink()                                   # internal audit sheet: kept in research/archive, not published
print(json.dumps(meta["counts"]))
added = [n for n in nodes if n.get("placed")]; print("placed:", [(n["id"], n["x"], n["y"], n["deg"]) for n in added])
