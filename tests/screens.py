"""Reference screenshots of each state (tests/screenshots/*.jpg)."""
from playwright.sync_api import sync_playwright
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent; OUT = ROOT / "tests/screenshots"; OUT.mkdir(exist_ok=True)
URL = "file://" + str(ROOT / "site/index.html")
def shot(pg, name): pg.mouse.move(2, 2); pg.wait_for_timeout(250); pg.screenshot(path=OUT / f"{name}.jpg", quality=88, type="jpeg")
def open_(b, w, h, hash=""):
    pg = b.new_page(viewport={"width": w, "height": h}); pg.goto(URL + hash); pg.wait_for_function("document.documentElement.dataset.ready==='1'"); pg.wait_for_timeout(400); return pg
def setz(pg, z, wx, wy):
    pg.evaluate(f"""() => {{ const A=__atlas, k=A.state.k0*{z}; const W=innerWidth, H=innerHeight-document.querySelector('#bar').offsetHeight; A.svg.call(A.zoom.transform, d3.zoomIdentity.translate(W/2-{wx}*k, H/2-{wy}*k).scale(k)); }}"""); pg.wait_for_timeout(300)
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = open_(b, 1440, 900)
    shot(pg, "1_full_network_laptop_1440x900")
    setz(pg, 3.2, 600, 770); shot(pg, "2_zoomed_dashboard_cluster_1440x900")
    pg.click("#btn-reset"); pg.wait_for_timeout(800)
    pg.evaluate("__atlas.select('SOC:772598:external', {fly:true})"); pg.wait_for_timeout(1200); shot(pg, "3_selected_posting_evidence_first_1440x900")
    pg.evaluate("document.querySelector('#inspector').scrollTop = 560"); pg.wait_for_timeout(200); shot(pg, "3b_selected_posting_skills_and_connections")
    pg.click("#btn-reset"); pg.wait_for_timeout(800)
    pg.click('[data-city="Budapest"]'); pg.wait_for_timeout(400); shot(pg, "4_budapest_only_1440x900")
    pg.click("#btn-reset"); pg.wait_for_timeout(800)
    pg.evaluate("__atlas.select('BUD-P4-03', {fly:true})"); pg.wait_for_timeout(1200); shot(pg, "5_budapest_record_recorded_evidence")
    pg.evaluate("__atlas.select('GH:thenewyorktimes:4739489005')"); pg.wait_for_timeout(500); shot(pg, "6_held_record_audit_change")
    pg.click("#btn-reset"); pg.wait_for_timeout(800); pg.click("#btn-key"); pg.wait_for_timeout(300); pg.evaluate("document.querySelector('#key').scrollTop = 900"); shot(pg, "7_key_decisions_awaiting_a_person")
    pg.close()
    for w, h in [(1920, 1080), (1280, 800), (1024, 768)]:
        pg = open_(b, w, h); shot(pg, f"8_full_network_{w}x{h}"); pg.close()
    pg = open_(b, 820, 1000, "#job=SOC:810279:external"); pg.wait_for_timeout(900); shot(pg, "9_narrow_820_record_bottom_sheet"); pg.close()
    b.close()
print("ok")
