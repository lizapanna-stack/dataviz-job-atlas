"""Assemble per-posting evidence for the interactive atlas.

Run with python3 -I (reads extracted archive files as data only):
  python3 -I build/prepare.py <atlas.json> <source_package_dir> <out.json>

Reads: atlas.json (strict Option A review, model-assisted) and, from the rev3 source package,
originals/raw_records/*.json (preserved full descriptions) and originals/phase4_records.csv
(manually recorded Phase-4 rows). Nothing is inferred here; text is cleaned of HTML only.
"""
import csv, html, json, re, sys, hashlib
from pathlib import Path

atlas_p, pkg, out_p = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
A = json.loads(atlas_p.read_text())
SK = {s["id"]: s for s in A["skills"]}
INV = A["inventory"]
p4 = {r["record_id"]: r for r in csv.DictReader(open(pkg / "originals/phase4_records.csv", newline=""))}

def clean(t):
    t = html.unescape(html.unescape(t or ""))
    t = re.sub(r"(?i)<\s*(br|/p|/li|/h\d|/div)\s*/?>", "\n", t)
    t = re.sub(r"(?i)<\s*li[^>]*>", "\n• ", t)
    t = re.sub(r"<[^>]+>", " ", t)
    t = t.replace("\xa0", " ")
    t = re.sub(r"[ \t]+", " ", t)
    t = re.sub(r"\n\s*\n+", "\n\n", t)
    return t.strip()

hold = set(INV["human_review"]["hold"])
geo_pending = set(INV["human_review"]["geography_pending"])
changed = set(INV["human_review"]["classification_changed_vs_rev3"])
jobs, held = [], []
for n in A["nodes"]:
    rec = {k: n[k] for k in ["id", "cohort", "title", "employer", "city", "stratum", "geo", "geo_detail", "verification",
                             "verification_label", "capture_date", "source_url", "source_channel", "evidence", "evidence_kind",
                             "raw_file", "content_sha256", "level", "family", "product_context", "rev3_level", "rev3_family",
                             "review_rule", "review_note", "human_validated", "v1_level", "v1_family", "audit"]}
    rec["flags"] = {"geography_pending": n["id"] in geo_pending, "classification_changed_vs_rev3": n["id"] in changed}
    rec["skills"] = [{"id": k["id"], "label": SK[k["id"]]["label"], "group": SK[k["id"]]["group"],
                      "link": bool(SK[k["id"]]["edge_eligible"]), "source": k["source"], "snippet": k.get("snippet", "")}
                     for k in n["skills"]]
    src = {}
    rf = n["raw_file"]
    if rf.startswith("originals/raw_records/"):
        raw_path = pkg / rf
        raw = json.loads(raw_path.read_text())
        text = clean(raw.get("content_text", ""))
        src = {"kind": "preserved", "file": rf, "file_sha256": hashlib.sha256(raw_path.read_bytes()).hexdigest(),
               "record_id": raw.get("record_id"), "source_name": raw.get("source_name"), "original_title": raw.get("original_title"),
               "original_employer": raw.get("employer"), "location_raw": raw.get("location_raw"),
               "capture_timestamp": raw.get("capture_timestamp"), "retrieval_status": raw.get("retrieval_status"),
               "open_status": raw.get("open_status"), "open_evidence": raw.get("open_evidence"),
               "content_hash": raw.get("content_hash"), "data_provenance": raw.get("data_provenance"), "text": text}
        # Locate the inclusion quote and each skill snippet in the cleaned text. Matching ignores case,
        # punctuation, bullets and spacing only (letters and digits must match in order); the located
        # character range is stored so the interface can highlight the exact passage.
        keep = [i for i, ch in enumerate(text) if ch.isalnum()]
        flat = "".join(text[i] for i in keep).lower()
        def locate(q):
            q2 = "".join(ch for ch in q.replace("…", "") if ch.isalnum()).lower()
            if len(q2) < 8: return None
            p = flat.find(q2)
            return None if p < 0 else [keep[p], keep[p + len(q2) - 1] + 1]
        r = locate(n["evidence"]); src["evidence_range"] = r; src["evidence_found_in_text"] = r is not None
        for s in rec["skills"]:
            r = locate(s["snippet"]) if s["snippet"] else None
            s["range"] = r; s["snippet_found_in_text"] = r is not None
    elif rf.endswith("phase4_records.csv"):
        r = p4[n["id"]]
        src = {"kind": "recorded", "file": rf, "record_id": r["record_id"], "collection_date": r["collection_date"],
               "jd_excerpt": r["jd_excerpt"], "evidence_span": r["evidence_span"], "evidence_section": r["evidence_section"],
               "inclusion_recorded": r["inclusion"], "inclusion_reason": r["inclusion_reason"], "fp_filters": r["fp_filters"],
               "skills_recorded": r["skills"], "verification_status": r["verification_status"], "human_review": r["human_review"],
               "location_evidence": r["location_evidence"]}
    rec["source"] = src
    (held if n["level"] == "HOLD" else jobs).append(rec)

families = {k: {"code": k, "label": v["label"]} for k, v in A["families"].items()}
out = {"meta": {"title": A["meta"]["title"], "classification": A["meta"]["classification"],
                "source_package": A["meta"]["source_package"], "inventory": INV},
       "families": families, "jobs": jobs, "held": held,
       "skills": [{"id": s["id"], "label": s["label"], "group": s["group"], "link": bool(s["edge_eligible"])} for s in A["skills"]]}
out_p.write_text(json.dumps(out, ensure_ascii=False))
pre = [j for j in jobs if j["source"]["kind"] == "preserved"]
print("held", len(held), "| jobs", len(jobs), "preserved", len(pre), "recorded", len(jobs) - len(pre),
      "| inclusion quote found verbatim:", sum(j["source"]["evidence_found_in_text"] for j in pre), "/", len(pre),
      "| full-text snippets found:", sum(s.get("snippet_found_in_text", False) for j in pre for s in j["skills"] if s["source"] == "full text"),
      "/", sum(1 for j in pre for s in j["skills"] if s["source"] == "full text"))
