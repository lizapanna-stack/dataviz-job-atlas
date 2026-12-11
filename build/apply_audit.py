"""Apply the v3 research audit to the v1 review and write the reviewed file and an audit table.
  python3 -I build/apply_audit.py build/inputs/atlas.json build/inputs/audit_v3.json <source_package> build/atlas_reviewed.json build/classification_audit.csv
Reads earlier audit layers from the source package (data only): validation/human_decision_sheet.csv,
originals/focus_review_43.csv, validation/validated_all_records.csv, originals/phase4_records.csv.
"""
import copy, csv, json, sys
from pathlib import Path
A = json.loads(Path(sys.argv[1]).read_text()); AU = json.loads(Path(sys.argv[2]).read_text()); pkg = Path(sys.argv[3])
rd = lambda p, enc="utf-8": list(csv.DictReader(open(pkg / p, newline="", encoding=enc)))
hds = {r["record_id"]: r for r in rd("validation/human_decision_sheet.csv")}
foc = {r["record_id"]: r for r in rd("originals/focus_review_43.csv", "utf-8-sig")}
val = {r["record_id"]: r for r in rd("validation/validated_all_records.csv")}
p4 = {r["record_id"]: r for r in rd("originals/phase4_records.csv")}
R = copy.deepcopy(A)
for n in R["nodes"]:
    n["v1_level"], n["v1_family"] = n["level"], n["family"]
    n["audit"] = {"changed": False}
    c = AU["changes"].get(n["id"])
    if c:
        assert f'{n["level"]}/{n["family"]}' == c["from"], (n["id"], n["level"], c["from"])
        n["level"] = c["to"]; n["audit"] = {"changed": True, "from": c["from"], "to": c["to"], "reason": c["reason"]}
    e = AU["evidence_corrections"].get(n["id"])
    if e:
        assert n["evidence"].strip() == e["old"].strip(), n["id"]
        n["evidence"] = e["new"]; n["audit"]["evidence_corrected"] = {"old": e["old"], "reason": e["reason"]}
    if n["id"] in AU["needs_human_approval"]: n["audit"]["borderline"] = AU["needs_human_approval"][n["id"]]
# inventory recomputed from the reviewed nodes
el = [n for n in R["nodes"] if n["level"] != "HOLD"]
inv = R["inventory"]
inv["strict_option_a"].update({"eligible": len(el), "CORE": sum(n["level"] == "CORE" for n in el), "RELATED": sum(n["level"] == "RELATED" for n in el),
                               "HOLD": sum(n["level"] == "HOLD" for n in R["nodes"])})
inv["human_review"]["hold"] = [n["id"] for n in R["nodes"] if n["level"] == "HOLD"]
inv["human_review"]["not_confirmed_open"] = [i for i in inv["human_review"]["not_confirmed_open"] if any(n["id"] == i and n["level"] != "HOLD" for n in R["nodes"])]
inv["stratum"] = {k: sum(1 for n in el if f'{n["city"]}/{n["stratum"]}' == k) for k in ["NYC/private", "NYC/government", "Budapest/private"]}
R["meta"]["classification"] = "strict Option A — atlas review v1 + research QA v3 (model-assisted, pending human validation)"
R["meta"]["audit"] = {k: AU[k] for k in ("audit", "rule")}
Path(sys.argv[4]).write_text(json.dumps(R, ensure_ascii=False))
with open(sys.argv[5], "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["record_id", "title", "city", "rev3_auto_or_phase4", "rev3_decision_sheet_proposed", "focus_review_status", "atlas_v1", "atlas_v3", "changed", "reason_or_note", "human_decision_recorded"])
    for n in sorted(R["nodes"], key=lambda n: (n["level"] != "HOLD", n["id"])):
        h, fo, v, q = hds.get(n["id"], {}), foc.get(n["id"], {}), val.get(n["id"], {}), p4.get(n["id"], {})
        rev3 = v.get("proposed_inclusion") or q.get("inclusion") or ""
        note = n["audit"].get("reason") or n["audit"].get("borderline") or (n["audit"].get("evidence_corrected") or {}).get("reason") or ""
        w.writerow([n["id"], n["title"], n["city"], rev3, h.get("proposed_inclusion", ""), fo.get("audit_status", ""),
                    f'{n["v1_level"]}/{n["v1_family"]}' if n["v1_level"] != "HOLD" else "HOLD", f'{n["level"]}/{n["family"]}' if n["level"] != "HOLD" else "HOLD",
                    "yes" if n["audit"]["changed"] else ("evidence corrected" if "evidence_corrected" in n["audit"] else ""), note,
                    (fo.get("human_final_decision") or "none")])
s = inv["strict_option_a"]
print(f'eligible {s["eligible"]} (CORE {s["CORE"]}, RELATED {s["RELATED"]}), HOLD {s["HOLD"]}; strata {inv["stratum"]}')
print("human decisions recorded in focus review:", sorted({r.get("human_final_decision", "") for r in foc.values()}))
