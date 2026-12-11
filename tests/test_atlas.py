"""End-to-end interaction and legibility tests for the atlas (Playwright, Chromium), run against
file:// so the delivered folder is tested exactly as a reader opens it.
    python3 tests/test_atlas.py            (writes tests/test_results.txt)"""
import json, re, sys
from collections import Counter
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent
URL = "file://" + str(ROOT / "site/index.html")
src = (ROOT / "site/data/atlas-data.js").read_text()
D = json.loads(src[src.index("=") + 1:].strip().rstrip(";"))
JOBS = D["jobs"]; LINKS = D["links"]
_c = (ROOT / "site/data/context-data.js").read_text(encoding="utf-8")
CTXD = json.loads(_c[_c.index("=") + 1:].strip().rstrip(";"))      # time, place and advertised pay (research/context)
# records validated out of the public atlas (HOLD / EXCLUDED) — they live only in the research archive
OUTC = json.loads((ROOT / "research/validation/outcomes.json").read_text(encoding="utf-8"))["outcomes"]
ARCHIVED = {k for k, o in OUTC.items() if not o["publish"]}
WORKFLOW = ["Phase-4", "mocked", "awaiting a person", "Held for review", "Model-assisted", "model-assisted", "not yet checked", "Needs human approval", "rev3", "atlas v1"]
NJ, NS, NL = len(JOBS), sum(1 for n in D["nodes"] if n["kind"] == "skill"), len(LINKS)
EVC = Counter(l["ev"] for l in LINKS)
results = []
def check(name, cond, detail=""):
    results.append((name, bool(cond), str(detail)[:300])); print(("PASS " if cond else "FAIL ") + name + (f"  [{str(detail)[:300]}]" if detail != "" else ""))

LABELS_JS = """() => {
  const cx = document.createElement('canvas').getContext('2d');
  const ink = t => { const fs = parseFloat(t.getAttribute('font-size')), fam = t.classList.contains('six') ? '"Six Caps"' : 'Spectral';
    cx.font = `${t.getAttribute('font-style')||'normal'} ${t.getAttribute('font-weight')||400} ${fs}px ${fam}`; const m = cx.measureText(t.textContent);
    const ls = parseFloat(t.getAttribute('letter-spacing')||0) * t.textContent.length, w = m.width + ls, x = parseFloat(t.getAttribute('x')), y = parseFloat(t.getAttribute('y'));
    const an = t.getAttribute('text-anchor'), x0 = an === 'end' ? x - w : an === 'middle' ? x - w / 2 : x; return {x0, x1: x0 + w, y0: y - m.actualBoundingBoxAscent, y1: y + m.actualBoundingBoxDescent}; };
  const vis = e => e && !e.hidden && getComputedStyle(e).display !== 'none';
  const ui = ['#inspector','#key','#locator','#results','#bar','#legend','#about','#context'].map(s=>document.querySelector(s)).filter(vis).map(e=>e.getBoundingClientRect());
  const poster = [...document.querySelectorAll('#poster .pnote text, #poster .title text')].filter(t => t.getClientRects().length && getComputedStyle(t).display !== 'none' && t.closest('g[display="none"]') === null).map(t => t.getBoundingClientRect());
  const gs = [...document.querySelectorAll('#labels g.lab')].map(g => { const bs=[...g.querySelectorAll('text')].map(ink);
    return {id:g.dataset.id, kind:g.dataset.kind, conn:g.classList.contains('conn'), x0:Math.min(...bs.map(b=>b.x0)), x1:Math.max(...bs.map(b=>b.x1)), y0:Math.min(...bs.map(b=>b.y0)), y1:Math.max(...bs.map(b=>b.y1))}; });
  const ov = (a,b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1, R = r => ({x0:r.left,x1:r.right,y0:r.top,y1:r.bottom});
  const pairs=[], clip=[], onui=[], onposter=[];
  const H = innerHeight - document.querySelector('#bar').offsetHeight;
  for (let i=0;i<gs.length;i++){ for(let j=i+1;j<gs.length;j++) if(ov(gs[i],gs[j])) pairs.push(gs[i].id+'|'+gs[j].id);
    const g=gs[i]; if(g.x0<0||g.y0<0||g.x1>innerWidth||g.y1>H) clip.push(g.id);
    for(const u of ui) if(ov(g,R(u))) onui.push(g.id);
    for(const p of poster) if(ov(g,R(p))) onposter.push(g.id); }
  const small=[...document.querySelectorAll('#labels text')].filter(t=>parseFloat(t.getAttribute('font-size'))<12).map(t=>t.textContent);
  return {n:gs.length, jobs:gs.filter(g=>g.kind==='job').map(g=>g.id), conn:gs.filter(g=>g.conn).length, skills:gs.filter(g=>g.kind==='skill').map(g=>g.id), terr:gs.filter(g=>g.kind==='terr').length, pairs, clip, onui, onposter, small};
}"""

TYPE_JS = """() => {
  // smallest rendered size of any visible reading text: SVG poster text (font-size × zoom scale) and HTML text
  const out = [];
  document.querySelectorAll('#poster text').forEach(t => { if (!t.getClientRects().length || t.closest('g[display="none"]') || getComputedStyle(t).display === 'none') return;
    const fs = parseFloat(t.getAttribute('font-size') || getComputedStyle(t).fontSize) * t.getScreenCTM().a; const b = t.getBoundingClientRect();
    if (b.right < 0 || b.left > innerWidth || b.bottom < 0 || b.top > innerHeight) return; out.push([fs, t.textContent.slice(0, 30), 'svg']); });
  document.querySelectorAll('#poster textPath tspan').forEach(t => { const p = t.closest('g'); if (!t.getClientRects().length || p.getAttribute('display') === 'none') return;
    out.push([parseFloat(t.getAttribute('font-size') || 15) * t.parentNode.parentNode.getScreenCTM().a, t.textContent.slice(0, 30), 'path']); });
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) { const n = walker.currentNode, e = n.parentElement; if (!n.textContent.trim() || !e || e.closest('svg') || e.closest('[hidden]') || e.closest('details:not([open]) > :not(summary)')) continue;
    if (!e.getClientRects().length) continue; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    out.push([parseFloat(cs.fontSize), n.textContent.trim().slice(0, 30), cs.textTransform === 'uppercase' ? 'caps' : 'html']); }
  return out;
}"""

def setz(pg, z, wx, wy):
    pg.evaluate(f"""() => {{ const A=__atlas, k=A.state.k0*{z}; const W=innerWidth, H=innerHeight-document.querySelector('#bar').offsetHeight;
      A.svg.call(A.zoom.transform, d3.zoomIdentity.translate(W/2-{wx}*k, H/2-{wy}*k).scale(k)); }}"""); pg.wait_for_timeout(150)
def positions(pg): return pg.evaluate("() => [...document.querySelectorAll('#glyphs g.node')].map(g => g.dataset.id + ' ' + g.getAttribute('transform')).join('\\n')")
def active(pg): return pg.evaluate("() => [...document.querySelectorAll('#glyphs g.node.job')].filter(g=>!g.classList.contains('off')).length")
def fresh(pg): pg.click("#btn-reset"); pg.wait_for_timeout(850)

with sync_playwright() as p:
    b = p.chromium.launch()
    for vw, vh in [(1920, 1080), (1440, 900), (1280, 800), (1024, 768)]:
        print(f"\n=== viewport {vw}×{vh} ===")
        pg = b.new_page(viewport={"width": vw, "height": vh}); errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type in ("error", "warning") else None)
        pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
        pg.goto(URL); pg.wait_for_function("document.documentElement.dataset.ready==='1'", timeout=15000); pg.wait_for_timeout(350)
        V = f"{vw}: "
        c = pg.evaluate("""() => ({jobs:document.querySelectorAll('#glyphs g.node.job').length, skills:document.querySelectorAll('#glyphs g.node.skill').length,
           strands:document.querySelectorAll('#strands g.strand').length, txt:document.querySelectorAll('#strands g.strand.txt').length,
           rec:document.querySelectorAll('#strands g.strand.rec:not(.pref)').length, pref:document.querySelectorAll('#strands g.strand.pref').length,
           fonts:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family).join(','), bar:[document.querySelector('#bar').scrollWidth, document.querySelector('#bar').clientWidth]})""")
        check(V + f"{NJ} postings, {NS} skills drawn", c["jobs"] == NJ and c["skills"] == NS, c)
        check(V + f"{NL} strands: {EVC['text']} full text, {EVC['recorded']} recorded, {EVC['preferred']} preferred", (c["strands"], c["txt"], c["rec"], c["pref"]) == (NL, EVC["text"], EVC["recorded"], EVC["preferred"]))
        check(V + "fonts load from disk", "Six Caps" in c["fonts"] and "Spectral" in c["fonts"])
        check(V + "control bar fits without horizontal overflow", c["bar"][0] <= c["bar"][1] + 1, c["bar"])
        drawn = {tuple(x) for x in pg.evaluate("() => [...document.querySelectorAll('#strands g.strand')].map(g=>[g.dataset.job,g.dataset.skill])")}
        doc = {(j["id"], "s:" + s["id"]) for j in JOBS.values() for s in j["skills"] if s["link"]}
        check(V + "every strand is a documented mention and every mention is drawn", drawn == doc, f"{len(drawn)}/{len(doc)}")
        onmap = set(pg.evaluate("() => [...document.querySelectorAll('#glyphs g.node.job')].map(g=>g.dataset.id)"))
        check(V + "archived (held / excluded) records are not on the map or in the data", not (onmap & ARCHIVED) and not (set(JOBS) & ARCHIVED) and not D["held"] and len(ARCHIVED) == 10)
        check(V + "published set matches the validation outcomes", set(JOBS) == {k for k, o in OUTC.items() if o["publish"]}, len(JOBS))
        # overview: quiet, legible
        L = pg.evaluate(LABELS_JS)
        check(V + "overview is quiet: no posting titles, ≤ 10 skill labels", not L["jobs"] and len(L["skills"]) <= 10, L["skills"])
        if vw >= 1280: check(V + "overview names the three largest skills", {"s:p_dash", "s:powerbi", "s:tableau"} <= set(L["skills"]), L["skills"])
        check(V + "overview labels: no collisions, clipping, panels or poster text underneath", not (L["pairs"] or L["clip"] or L["onui"] or L["onposter"] or L["small"]), {k: L[k] for k in ("pairs", "clip", "onui", "onposter", "small")})
        T = pg.evaluate(TYPE_JS)
        tiny = [t for t in T if t[0] < (11 if (t[2] == "caps" or not re.search("[a-z]", t[1])) else 12) - 0.05]
        check(V + "no reading text below 12 px (11 px for small capitals)", not tiny, tiny[:6])
        pp = pg.evaluate("""() => { const cx = document.createElement('canvas').getContext('2d');
          // ink boxes of poster text (what the eye sees), mapped through each text's screen transform
          const ink = t => { if (t.querySelector('textPath')) return t.getBoundingClientRect(); const fs = parseFloat(t.getAttribute('font-size')), fam = t.classList.contains('six') ? '"Six Caps"' : 'Spectral';
            cx.font = `${t.getAttribute('font-style')||'normal'} ${t.getAttribute('font-weight')||400} ${fs}px ${fam}`; const m = cx.measureText(t.textContent), ls = parseFloat(t.getAttribute('letter-spacing')||0) * t.textContent.length;
            const w = m.width + ls, x = parseFloat(t.getAttribute('x')), y = parseFloat(t.getAttribute('y')), x0 = t.getAttribute('text-anchor') === 'end' ? x - w : x, M = t.getScreenCTM();
            const P = (px, py) => [M.a*px + M.c*py + M.e, M.b*px + M.d*py + M.f]; const a = P(x0, y - m.actualBoundingBoxAscent), b = P(x0 + w, y + m.actualBoundingBoxDescent);
            return {left:a[0], top:a[1], right:b[0], bottom:b[1]}; };
          const rs=[...document.querySelectorAll('#poster .pnote, #poster .title')].filter(g=>g.getAttribute('display')!=='none').flatMap(g=>[...g.querySelectorAll(':scope > text')].filter(t=>t.getClientRects().length && getComputedStyle(t).display!=='none').map(t=>({g:[...g.parentNode.children].indexOf(g), r:ink(t), s:t.textContent.slice(0,20)})));
          const ov=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1; const bad=[], off=[];
          const ui=['#legend','#about','#context'].map(s=>document.querySelector(s)).filter(e=>!e.hidden).map(e=>e.getBoundingClientRect());
          for(let i=0;i<rs.length;i++){ const r=rs[i].r; if(r.left<0||r.right>innerWidth||r.top<0) off.push(rs[i].s); for(const u of ui) if(ov(r,u)) bad.push('ui:'+rs[i].s);
            for(let j=i+1;j<rs.length;j++) if(rs[i].g!==rs[j].g && ov(r,rs[j].r)) bad.push(rs[i].s+'|'+rs[j].s); } return {bad, off}; }""")
        check(V + "poster notes stay on screen and clear of each other and the overlays", not pp["bad"] and not pp["off"], pp)
        if vw >= 1150:
            ovl = pg.evaluate("() => { const a=document.querySelector('#legend').getBoundingClientRect(), b=document.querySelector('#about').getBoundingClientRect(); return [!document.querySelector('#legend').hidden, !document.querySelector('#about').hidden, a.left >= b.right]; }")
            check(V + "legend and sample note are shown at overview, side by side", all(ovl), ovl)
        hr = pg.evaluate("() => Math.min(...[...document.querySelectorAll('#glyphs g.node')].map(g => g.querySelector('.hit').getBoundingClientRect().width / 2))")
        check(V + "every node has a hit area of at least 16 px radius", hr >= 15.9, round(hr, 1))
        base = positions(pg)
        # semantic zoom
        for z, wx, wy in [(1.8, 700, 700), (2.6, 600, 790), (2.6, 850, 160), (3.6, 1200, 780), (5, 600, 790)]:
            setz(pg, z, wx, wy); L = pg.evaluate(LABELS_JS)
            ok = not (L["pairs"] or L["clip"] or L["onui"] or L["onposter"] or L["small"])
            check(V + f"zoom ×{z} at ({wx},{wy}): legible, no collisions or clipping", ok, {k: L[k] for k in ("n", "pairs", "clip", "onui", "onposter")})
            if z < 3.2: check(V + f"  ×{z} without a selection shows no posting titles", not L["jobs"], L["jobs"])
            else: check(V + f"  ×{z}: a limited set of posting titles (≤ 14)", 0 < len(L["jobs"]) <= 14, len(L["jobs"]))
        fresh(pg)
        # selection: titles go to the selected posting and its connections first
        J = "SOC:772598:external"
        pg.evaluate(f"__atlas.select('{J}', {{fly:true}})"); pg.wait_for_timeout(1100); pg.mouse.move(2, 2); pg.wait_for_timeout(150)
        L = pg.evaluate(LABELS_JS); nb = set(pg.evaluate(f"() => {{ const L=window.ATLAS_DATA.links, mine=new Set(L.filter(l=>l.s==='{J}').map(l=>l.t)); return [...new Set(L.filter(l=>mine.has(l.t)&&l.s!=='{J}').map(l=>l.s))]; }}"))
        check(V + "selected posting is labelled and highlighted", J in L["jobs"])
        check(V + "other titles shown belong to its connections (≤ 9)", set(L["jobs"]) - {J} <= nb and len(set(L["jobs"]) - {J}) <= 9, len(L["jobs"]))
        check(V + "labels clear of the open record", not L["onui"] and not L["pairs"], L["onui"])
        if vw == 1440:
            # record: evidence-first editorial sequence
            seq = pg.evaluate("""() => { const t = document.querySelector('#ins-body').innerText; const at = s => t.indexOf(s);
              return {title: at('PEOPLE DATA'), why: at('WHY IT IS HERE'), lead: at('Visualization is central'), quote: at('“Develop and maintain'), status: at('STATUS'), skills: at('DOCUMENTED SKILLS'), conn: at('CLOSEST ROLES'), prov: at('SOURCE AND RECORD'), full: at('FULL JOB DESCRIPTION'),
                qsize: parseFloat(getComputedStyle(document.querySelector('.ev-quote .q')).fontSize), opened: [...document.querySelectorAll('#ins-body details')].filter(d=>d.open).length}; }""")
            order = [seq[k] for k in ("title", "why", "lead", "quote", "status", "skills", "conn", "prov", "full")]
            check(V + "record reads: title → why → evidence → status → skills → closest roles → source → full text", all(x >= 0 for x in order) and order == sorted(order), seq)
            check(V + "evidence quote is prominently typeset (≥ 18 px); technical detail starts collapsed", seq["qsize"] >= 18 and seq["opened"] == 0, seq["qsize"])
            body = pg.evaluate("document.querySelector('#ins-body').innerText")
            check(V + "record reads as a finished record: level, open status at capture, no review-workflow wording", "Core inclusion" in body and "Captured November 2026" in body and "not rechecked since" in body and not any(w in body for w in WORKFLOW))
            pg.click(".txtbtn:has-text('See it in the full description')"); pg.wait_for_timeout(500)
            ft = pg.evaluate("() => ({open: document.querySelector('#ft-details').open, inc: document.querySelectorAll('#fulltext mark.inc').length, len: document.querySelector('#fulltext').textContent.length})")
            check(V + "evidence opens in the preserved description, passage marked", ft["open"] and ft["inc"] >= 1 and ft["len"] == len(JOBS[J]["source"]["text"]), ft)
            n_conn = pg.evaluate("document.querySelectorAll('#ins-body details.more ul.conn li').length")
            check(V + "every posting sharing a skill is listed under the closest roles", n_conn == len(nb), f"{n_conn}/{len(nb)}")
            pg.click("#ins-body .chip >> nth=0"); pg.wait_for_timeout(900)
            check(V + "skill chip opens the skill", pg.evaluate("__atlas.state.selected").startswith("s:"))
            pg.evaluate("__atlas.select('BUD-P4-03', {fly:true})"); pg.wait_for_timeout(900)
            bt = pg.evaluate("document.querySelector('#ins-body').innerText")
            check(V + "Budapest record marks evidence as recorded, not quoted", "not a quotation" in bt and "Recorded by hand" in bt and not pg.evaluate("!!document.querySelector('#ft-details')"))
            pg.evaluate("__atlas.select('GH:thenewyorktimes:4758720005', {fly:true})"); pg.wait_for_timeout(900)
            ht = pg.evaluate("document.querySelector('#ins-body').innerText")
            check(V + "reclassified record shows its validated duty evidence", "Build reporting and dashboards" in ht and "Related inclusion" in ht, ht[:120])
            pg.evaluate("__atlas.select('SOC:805838:external', {fly:true})"); pg.wait_for_timeout(900)
            check(V + "formerly borderline record shows no review-workflow wording", not any(w in pg.evaluate("document.querySelector('#ins-body').innerText") for w in WORKFLOW))
            pg.evaluate("__atlas.select('SOC:810408:external', {fly:true})"); pg.wait_for_timeout(900)
            check(V + "corrected evidence shows the duty, not the requirement", "Collect, analyze, and visualize" in pg.evaluate("document.querySelector('.ev-quote').innerText"))
        pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
        check(V + "Esc closes the record", pg.evaluate("document.querySelector('#inspector').hidden"))
        fresh(pg)
        # filters and contextual counts
        pg.click('[data-city="Budapest"]'); pg.wait_for_timeout(250)
        nb_ = sum(1 for j in JOBS.values() if j["city"] == "Budapest")
        check(V + f"Budapest filter → {nb_} postings", active(pg) == nb_, active(pg))
        ctx = pg.evaluate("() => ({shown: !document.querySelector('#context').hidden, t: document.querySelector('#context').innerText, legend: !document.querySelector('#legend').hidden})")
        check(V + "context note: subset size, what the figures mean, Budapest evidence caveat", ctx["shown"] and f"{nb_} of {NJ}" in ctx["t"] and "counts these" in ctx["t"] and "no description was saved" in ctx["t"] and not ctx["legend"], ctx["t"][:160])
        lab = pg.evaluate("() => [...document.querySelectorAll('#labels g.lab[data-kind=skill]')].map(g => g.textContent)")
        exp = {}
        for l in LINKS:
            if JOBS[l["s"]]["city"] == "Budapest": exp[l["t"]] = exp.get(l["t"], 0) + 1
        df = Counter(l["t"] for l in LINKS)
        check(V + "skill labels on the map carry names only (no counts)", lab and not any(ch.isdigit() for t in lab for ch in t), lab)
        pg.evaluate("__atlas.select('s:powerbi', {still: true})")
        card = pg.evaluate("document.querySelector('.bigcap').textContent")
        check(V + "a skill's record counts the filtered postings and the full sample", pg.evaluate("document.querySelector('.bignum').textContent") == str(exp.get("s:powerbi", 0)) and f"{df['s:powerbi']} of {NJ} postings in the full sample" in card, card)
        pg.evaluate("__atlas.select(null)")
        dim = pg.evaluate("document.querySelectorAll('line.tick.dim').length")
        check(V + "dial ticks of hidden postings are dimmed", dim == sum(1 for l in LINKS if JOBS[l["s"]]["city"] != "Budapest"), dim)
        notes = pg.evaluate("[...document.querySelectorAll('#poster .pnote text')].map(t=>t.textContent).join(' ')")
        check(V + "no names for network shapes on the poster (only the unconnected-posting note)", not any(w in notes.upper() for w in ("KNOT", "CROWN", "SPATIAL ARM", "DOTTED THREADS")))
        check(V + "filters never move a node", positions(pg) == base)
        pg.click('#bar [data-city="NYC"]'); pg.wait_for_timeout(150)
        check(V + "New York filter", active(pg) == NJ - nb_ and "not a cross-section of the New York market" in pg.evaluate("document.querySelector('#context').innerText"), active(pg))
        # "Show" groups are pick-one: choosing a value shows only it; choosing it again returns to all
        pg.click('#bar [data-city="all"]'); pg.click('#bar [data-level="CORE"]'); pg.wait_for_timeout(120)
        check(V + "Core only", active(pg) == sum(1 for j in JOBS.values() if j["level"] == "CORE"), active(pg))
        pg.click('#bar [data-level="RELATED"]'); pg.wait_for_timeout(120)
        check(V + "Related only", active(pg) == sum(1 for j in JOBS.values() if j["level"] == "RELATED"), active(pg))
        pg.click('#bar [data-level="RELATED"]'); pg.wait_for_timeout(120)
        check(V + "choosing the active option again returns to all", active(pg) == NJ, active(pg))
        for fam in D["families"]:
            pg.click(f'#bar [data-fam="{fam}"]'); pg.wait_for_timeout(100); n = sum(1 for j in JOBS.values() if j["family"] == fam)
            check(V + f"role type {fam} only → {n}", active(pg) == n, active(pg))
        pg.click('#bar [data-fam="all"]'); pg.wait_for_timeout(150)
        check(V + "all filters restored", active(pg) == NJ and pg.evaluate("document.querySelector('#context').hidden"))
        # salary disclosed: only postings with an advertised salary; a missing salary is never a zero
        pg.click('#bar [data-pay]'); pg.wait_for_timeout(200)
        npay = sum(1 for v in CTXD["records"].values() if v["pay"].get("status") == "disclosed")
        check(V + f"Salary disclosed → {npay} postings, all New York, with the coverage caveat", active(pg) == npay and "No Budapest posting" in pg.evaluate("document.querySelector('#context').innerText"), active(pg))
        pg.click('#bar [data-pay]'); pg.wait_for_timeout(150)
        check(V + "choosing Salary disclosed again returns to all", active(pg) == NJ)
        # Back: a job → its first skill → a connected job, then Back twice returns to the job; Close ends the trail
        nav = pg.evaluate("""async () => { const A=__atlas, wait=ms=>new Promise(r=>setTimeout(r,ms)), q=s=>document.querySelector(s);
          A.select('SOC:809396:external'); await wait(1300); const t0=q('#inspector h2').textContent, hidden0=q('#ins-back').hidden;
          q('#inspector .chip').click(); await wait(900); [...document.querySelectorAll('#inspector .conn .lnk')].find(b=>b.textContent!==t0).click(); await wait(1300);
          q('#ins-back').click(); await wait(400); q('#ins-back').click(); await wait(400);
          const back=q('#inspector h2').textContent, left=A.NAV.stack.length; q('#ins-close').click(); await wait(200);
          return {hidden0, ok: back===t0, left, after: A.NAV.stack.length}; }""")
        check(V + "Back retraces job → skill → job, then Close clears the trail", nav["hidden0"] and nav["ok"] and nav["left"] == 0 and nav["after"] == 0, nav)
        # search
        pg.click('[data-city="Budapest"]'); pg.fill("#q", "graphics intensive"); pg.wait_for_timeout(150); pg.keyboard.press("Enter"); pg.wait_for_timeout(1000)
        check(V + "search: a posting hidden by a filter clears the filter and opens", pg.evaluate("__atlas.state.selected") == "GH:thenewyorktimes:4728037005" and active(pg) == NJ)
        pg.fill("#q", "power bi"); pg.wait_for_timeout(120); pg.keyboard.press("Enter"); pg.wait_for_timeout(900)
        check(V + "search finds a skill", pg.evaluate("__atlas.state.selected") == "s:powerbi")
        sk = pg.evaluate("document.querySelector('#ins-body').innerText")
        n_pbi = sum(1 for l in LINKS if l["t"] == "s:powerbi")
        check(V + "skill card states the count with its denominator and the city split", f"of {NJ} postings in this sample" in sk and pg.evaluate("document.querySelector('.bignum').textContent") == str(n_pbi) and "Cities: New York" in sk, sk[:160])
        # motion: a selection animates existing lines only, then restores every path exactly; filters and Reset settle at once
        mo = pg.evaluate("""async () => { const A=__atlas, wait=ms=>new Promise(r=>setTimeout(r,ms));
          const pl=p=>'M'+p.map(q=>q[0]+','+q[1]).join('L'), ex=g=>{const l=g.__data__,n=l.route.length-1,c=[0,Math.round(n*.25),Math.round(n*.5),Math.round(n*.75),n];return l.ev==='text'?[0,1,2,3].map(s=>pl(l.route.slice(c[s],c[s+1]+1))):[pl(l.route)]};
          const broken=()=>[...document.querySelectorAll('#strands g.strand')].filter(g=>ex(g).join()!==[...g.querySelectorAll('path')].map(x=>x.getAttribute('d')).join()).length;
          A.select(null); A.select('SOC:793631:external'); const started=!!A.motion.run; const t0=performance.now(); while(A.motion.run) await wait(10); const ms=performance.now()-t0;
          const settled=broken(); A.select('s:powerbi'); document.querySelector('#bar [data-city="Budapest"]').click(); const afterFilter={running:!!A.motion.run, broken:broken()};
          document.querySelector('#bar [data-city="all"]').click(); A.select(null);
          return {started, ms, settled, afterFilter}; }""")
        check(V + "posting trace runs about a second and restores every line", mo["started"] and mo["ms"] < 1400 and mo["settled"] == 0, mo)
        check(V + "a filter during motion settles at once", not mo["afterFilter"]["running"] and mo["afterFilter"]["broken"] == 0, mo["afterFilter"])
        weak = pg.evaluate("""() => { const A=__atlas; let tagged=0, weak=0; for (const id of Object.keys(ATLAS_DATA.jobs).filter(j=>A.byId.has(j))) { const all=A.SIMS.get(id)||[];
          weak += all.slice(0,5).filter(c=>!A.strongTie(c)).length; A.select(id); tagged += (document.querySelector('#ins-body').innerText.match(/shares only one widely named skill/g)||[]).length; } A.select(null); return {weak, tagged}; }""")
        check(V + "every weak closest-role tie is named in the record", weak["weak"] == weak["tagged"], weak)
        pg.fill("#q", "measurement"); pg.wait_for_timeout(120)
        check(V + "search does not surface records outside the published atlas", "Nothing" in pg.evaluate("document.querySelector('#results').innerText"))
        pg.fill("#q", "zzzz"); pg.wait_for_timeout(120)
        check(V + "search reports no match", "Nothing" in pg.evaluate("document.querySelector('#results').textContent"))
        pg.keyboard.press("Escape"); fresh(pg)
        # key
        pg.click("#btn-key"); pg.wait_for_timeout(200)
        kt = pg.evaluate("document.querySelector('#key').innerText")
        check(V + "About the data: credit, inclusion rule and method; no review lists", "Liza Panna Sas" in kt and "INCLUSION RULE" in kt.upper() and "HOW THE SAMPLE WAS BUILT AND CHECKED" in kt.upper() and not any(w in kt for w in WORKFLOW))
        pg.keyboard.press("Escape"); pg.wait_for_timeout(150)
        # size
        r0 = pg.evaluate("() => document.querySelector('g.node[data-id=\"GH:thenewyorktimes:4728037005\"] path') && document.querySelector('g.node[data-id=\"GH:thenewyorktimes:4728037005\"] circle:nth-of-type(3)').getAttribute('r')")
        pg.click("#btn-key"); pg.wait_for_timeout(150); pg.click('#key [data-size="documented"]'); pg.wait_for_timeout(120)  # size lives in the key
        r1 = pg.evaluate("() => document.querySelector('g.node[data-id=\"GH:thenewyorktimes:4728037005\"] circle:nth-of-type(3)').getAttribute('r')")
        check(V + "uniform size by default; 'Documented' rescales", float(r1) > float(r0), (r0, r1))
        pg.click('#key [data-size="uniform"]'); pg.keyboard.press("Escape"); pg.wait_for_timeout(150)
        # keyboard
        pg.focus('g.node[data-id="NYC-P4-08"]'); pg.keyboard.press("Enter"); pg.wait_for_timeout(900)
        check(V + "keyboard: Enter opens the focused node and moves focus to the record", pg.evaluate("__atlas.state.selected") == "NYC-P4-08" and pg.evaluate("document.activeElement.tagName") == "H2")
        pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
        check(V + "Esc returns focus to the node", pg.evaluate("document.activeElement.dataset ? document.activeElement.dataset.id : ''") == "NYC-P4-08")
        z0 = pg.evaluate("__atlas.Z()"); pg.keyboard.press("+"); pg.wait_for_timeout(450)
        check(V + "'+' zooms in", pg.evaluate("__atlas.Z()") > z0 * 1.3)
        pg.keyboard.press("0"); pg.wait_for_timeout(650)
        check(V + "'0' fits the view", abs(pg.evaluate("__atlas.Z()") - 1) < 1e-3)
        pg.keyboard.press("/"); check(V + "'/' focuses search", pg.evaluate("document.activeElement.id") == "q"); pg.keyboard.press("Escape")
        # wheel + drag
        z0 = pg.evaluate("__atlas.Z()"); pg.mouse.move(vw * .3, vh * .6); pg.mouse.wheel(0, -500); pg.wait_for_timeout(400)
        check(V + "wheel zooms", pg.evaluate("__atlas.Z()") > z0 * 1.4)
        t0 = pg.evaluate("[__atlas.state.t.x,__atlas.state.t.y]"); pg.mouse.move(vw * .55, vh * .3); pg.mouse.down(); pg.mouse.move(vw * .55 - 150, vh * .3 + 60, steps=6); pg.mouse.up()
        t1 = pg.evaluate("[__atlas.state.t.x,__atlas.state.t.y]"); check(V + "drag pans", abs(t1[0] - t0[0] + 150) < 3 and abs(t1[1] - t0[1] - 60) < 3)
        fresh(pg); check(V + "reset restores the full composition", abs(pg.evaluate("__atlas.Z()") - 1) < 1e-3 and positions(pg) == base)
        check(V + "no console errors or warnings", not errs, errs[:4])
        pg.close()
    # narrow screen
    pg = b.new_page(viewport={"width": 820, "height": 1000}); pg.goto(URL); pg.wait_for_function("document.documentElement.dataset.ready==='1'"); pg.wait_for_timeout(300)
    bar = pg.evaluate("[document.querySelector('#bar').scrollWidth, document.querySelector('#bar').clientWidth]")
    check("820: bar wraps without overflow", bar[0] <= bar[1] + 1, bar)
    pg.evaluate("__atlas.select('BUD-P4-07', {fly:true})"); pg.wait_for_timeout(1000)
    ib = pg.evaluate("(() => { const b=document.querySelector('#inspector').getBoundingClientRect(); return [b.left, b.width, innerWidth, b.top]; })()")
    check("820: record becomes a bottom sheet, map stays visible above", ib[0] == 0 and abs(ib[1] - ib[2]) < 2 and ib[3] > 250, ib)
    T = pg.evaluate(TYPE_JS); tiny = [t for t in T if t[0] < (11 if (t[2] == "caps" or not re.search("[a-z]", t[1])) else 12) - .05]
    check("820: no reading text below 12 px", not tiny, tiny[:5])
    pg.close()
    pg = b.new_page(viewport={"width": 1600, "height": 950}); pg.goto(URL + "#job=BUD-P4-07"); pg.wait_for_function("document.documentElement.dataset.ready==='1'"); pg.wait_for_timeout(900)
    check("deep link #job=… opens that record", pg.evaluate("__atlas.state.selected") == "BUD-P4-07")
    b.close()
fails = [r for r in results if not r[1]]
summary = f"{len(results) - len(fails)} passed, {len(fails)} failed"
print("\n" + summary)
(ROOT / "tests/test_results.txt").write_text("\n".join(("PASS " if ok else "FAIL ") + n + (f"  [{d}]" if d else "") for n, ok, d in results) + "\n\n" + summary + "\n")
sys.exit(1 if fails else 0)
