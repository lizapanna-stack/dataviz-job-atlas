"""Tests for the context layer (time, place, advertised pay, living costs). Standard library only:
    python -I tests/test_context.py
The tax expectations below were worked out by hand from the published 2026 rules, not taken from the code."""
import csv, hashlib, json, os, subprocess, sys, unittest
sys.dont_write_bytecode = True

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CTX = os.path.join(ROOT, "research", "context")
sys.path.insert(0, CTX)
BASE = os.path.join(os.path.dirname(ROOT), "baseline_before_context_and_pay")

def rows(name): return list(csv.DictReader(open(os.path.join(CTX, name), encoding="utf-8")))
def sha(p):
    with open(p, "rb") as f: return hashlib.sha256(f.read()).hexdigest()

class Build(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        out = os.path.join(ROOT, "site", "data", "context-data.js")
        subprocess.run([sys.executable, "-I", os.path.join(CTX, "build_context.py")], check=True, capture_output=True)
        cls.h1 = sha(out)
        subprocess.run([sys.executable, "-I", os.path.join(CTX, "build_context.py")], check=True, capture_output=True)
        cls.h2 = sha(out)
        import build_context as B; cls.B = B
        cls.sal = {r["record_id"]: r for r in rows("salary_observations.csv")}
        cls.time = {r["record_id"]: r for r in rows("temporal_coverage.csv")}
        cls.geo = {r["record_id"]: r for r in rows("geography.csv")}

    # ---- reproducibility and integrity
    def test_deterministic(self): self.assertEqual(self.h1, self.h2)
    def test_original_data_unchanged(self):
        for rel in ["research/publication/publication_records.csv", "research/publication/publication_links.csv", "site/data/atlas-data.js",
                    "research/archive/atlas-data.prepublication.js", "research/validation/researcher_decisions.json"]:
            if os.path.exists(os.path.join(BASE, rel)): self.assertEqual(sha(os.path.join(ROOT, rel)), sha(os.path.join(BASE, rel)), rel)
    def test_one_row_per_published_record(self):
        ids = [r["record_id"] for r in csv.DictReader(open(os.path.join(ROOT, "research/publication/publication_records.csv"), encoding="utf-8"))]
        for t in (self.sal, self.time, self.geo): self.assertEqual(sorted(t), sorted(ids))

    # ---- time
    def test_collection_single_day(self):
        self.assertEqual({r["collection_date"] for r in self.time.values()}, {"2026-11-25"})
    def test_posting_dates_never_inferred(self):
        for r in self.time.values():
            if r["original_posting_date"]: self.assertTrue(r["posting_date_source"])          # every date has a named source
            if r["city"] == "Budapest": self.assertEqual(r["original_posting_date"], "")      # none recorded for Budapest
        self.assertEqual(sum(1 for r in self.time.values() if r["original_posting_date"]), 28)
    def test_posting_date_not_after_collection(self):
        for r in self.time.values():
            if r["original_posting_date"]: self.assertLessEqual(r["original_posting_date"], "2026-11-25")

    # ---- place
    def test_no_borough_without_address(self):
        for r in self.geo.values():
            if r["borough"]: self.assertEqual(r["borough_basis"], "street address in the posting")
        for k in ["GH:thenewyorktimes:4741427005", "NYC-PR-02"]: self.assertEqual(self.geo[k]["borough"], "")
        self.assertEqual(self.geo["SOC:811138:external"]["borough_basis"], "unresolved")
    def test_budapest_city_only(self):
        for r in self.geo.values():
            if r["city"] == "Budapest": self.assertEqual((r["display_location"], r["borough"]), ("Budapest, Hungary", ""))

    # ---- advertised pay
    def test_salary_coverage(self):
        d = [r for r in self.sal.values() if r["status"] == "disclosed"]
        self.assertEqual(len(d), 29); self.assertTrue(all(r["city"] == "New York" for r in d))
        self.assertTrue(all(r["evidence_type"] == "A · advertised" and r["verbatim"] for r in d))
    def test_missing_salary_is_not_zero(self):
        for r in self.sal.values():
            if r["status"] != "disclosed": self.assertEqual((r["min"], r["max"], r["annual_min"]), ("", "", ""))
    def test_hourly_and_programme_not_annualised(self):
        h = self.sal["GH:thenewyorktimes:4750339005"]; self.assertEqual((h["period"], h["normalized"], float(h["min"]), float(h["max"])), ("hour", "no", 62.61, 93.41))
        p = self.sal["GH:thenewyorktimes:4728037005"]; self.assertEqual(p["normalized"], "no")
    def test_extracted_figures(self):
        r = self.sal["GH:thenewyorktimes:4704062005"]; self.assertEqual((float(r["min"]), float(r["max"])), (113270.67, 170000.0))
        r = self.sal["GH:thenewyorktimes:4758720005"]; self.assertEqual((float(r["min"]), float(r["max"])), (100000.0, 120000.0))
        r = self.sal["SOC:809396:external"]; self.assertEqual((float(r["annual_min"]), float(r["annual_max"])), (109565.0, 126000.0))
        for r in self.sal.values():
            if r["status"] == "disclosed": self.assertLessEqual(float(r["min"]), float(r["max"]))

    # ---- taxes (hand-worked)
    def test_us_tax_hand_worked(self):
        net, p = self.B.us_net(109565)
        self.assertAlmostEqual(p["federal"], 1240 + 0.12 * 38000 + 0.22 * (109565 - 16100 - 50400), places=2)          # 15,274.30
        self.assertAlmostEqual(p["social_security_medicare"], 109565 * 0.0765, places=2)                                # 8,381.72
        self.assertAlmostEqual(p["new_york_state"], 5143 + 0.0703 * (109565 - 7400 - 96800), places=2)                  # 5,520.16
        self.assertAlmostEqual(p["new_york_city"], 12000 * .03078 + 13000 * .03762 + 25000 * .03819 + (109565 - 8000 - 50000) * .03876, places=2)
        self.assertAlmostEqual(p["pfl_sdi"], 411.91 + 31.20, places=2)
        self.assertAlmostEqual(net / 12, 6344.49, places=2)
    def test_us_tax_edges(self):
        net0, _ = self.B.us_net(0); self.assertAlmostEqual(net0, 0.0)
        for g in [20000, 65000, 145000, 170000, 250000]:
            n, _ = self.B.us_net(g); self.assertTrue(0 < n < g)
        self.assertLess(self.B.us_net(100001)[0] - self.B.us_net(100000)[0], 1)                                         # no cliff larger than the extra dollar
    def test_hungary(self):
        net, p = self.B.hu_net(322800); self.assertAlmostEqual(net, 214662.0, places=0)                                  # published 2026 minimum-wage net

    # ---- costs and affordability
    def test_basket_queens_alone(self):
        r = self.B.affordability("New York City", gross_year=109565, area="Queens", housing="alone")
        self.assertAlmostEqual(sum(r["basket"].values()), (31909 + 4568 + 4695 + 1601 + 4715) / 12 + 35 * 52 / 12, places=2)
        self.assertAlmostEqual(r["after_all_costed"], 2235.49, places=2)
        self.assertEqual(r["basket"]["utilities"], 0.0)                                                                  # included in gross rent
    def test_shared_is_half_a_two_bedroom_not_half_a_studio(self):
        a = self.B.basket("New York City", "Manhattan", "alone")["housing"]; s = self.B.basket("New York City", "Manhattan", "shared")["housing"]
        self.assertAlmostEqual(s, 40877 / 24, places=2); self.assertNotAlmostEqual(s, a / 2, places=0)
    def test_budapest_gaps_stay_gaps(self):
        r = self.B.affordability("Budapest", gross_month=800000)
        self.assertAlmostEqual(r["after_housing_transport"], 532000 - 255000 - 8950)
        self.assertIsNone(r["after_all_costed"])
        for k in ["food", "utilities", "communications", "other"]: self.assertIsNone(r["basket"][k])
        self.assertIsNone(self.B.basket("Budapest", None, "shared")["housing"])
    def test_cost_inputs_sourced(self):
        for c in self.B.COST:
            if c["value"]: self.assertTrue(c["source_url"].startswith("https://") and c["reference"], c)
            else: self.assertTrue(c["limitations"], c)

if __name__ == "__main__": unittest.main(verbosity=2)
