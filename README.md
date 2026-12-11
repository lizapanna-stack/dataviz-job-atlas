# Data Visualization Jobs — Budapest & New York

**Research, concept & visualization by Liza Panna Sas · 2026**

An interactive atlas of 48 job advertisements from Budapest and New York whose responsibilities show
the job producing data visualizations, joined by the 25 visualization skills they document (181 links).

**Publication state (30 November 2026):** every record was validated under the strict inclusion rule.
- The research archive, validation table, decision sheet and publication dataset are in `research/` (start with `research/README.md`).
- The public site shows only the published records.
- `build/publish.py` builds `site/data/` from the validated dataset.

The sections below describe the earlier v3 build and are kept for the record. Its figures (47 postings,
11 held) predate the validation.

## Open it

**Double-click `site/index.html`.** It runs from disk, offline; data, fonts and d3 are bundled.
If your browser blocks local files: `cd site && python3 -m http.server 8000`, then open http://localhost:8000.

## What changed in v3

**Research QA** (see `AUDIT_V3.md` and `site/data/classification_audit.csv`)
- `BUD-P4-08` Lead Product Designer and `GH:thenewyorktimes:4739489005` Analyst, Measurement &
  Insights move from RELATED to **HOLD**. In neither case does the original evidence show the job
  producing visualizations.
- `SOC:810408:external` now quotes its visualization duty instead of a requirement sentence.
- Five kept inclusions are flagged as borderline and need a person's decision.
- Totals are computed from the data at load and update everywhere:
  - 49 → 47 postings, 10 → 9 Budapest, 26 → 25 skills, 185 → 180 mentions;
  - the poster notes, legend, key, status line and CSVs follow.
- Positions are recomputed with the same method. Median shift is 13 units out of 1,920, and the
  silhouette is unchanged.
- No classification is a human decision. Every record says so, and the key lists the decisions
  awaiting a person.

**Readability**
- Reading text is never below 12 px (11 px for small capitals) on screen, at any zoom.
- Poster notes grow to keep that minimum. On narrow screens they drop to their headings rather than
  shrink; the full sentences stay in the key.
- The legend and the note on the sample are now page text at 13 px, in a band above the controls.
- Overview labels: territory notes plus only the largest skills (7 or more postings; 8 or more on
  laptops).
- Closer in, posting titles go to the selection and its connections first (up to 9). Other titles
  appear only from about ×3.2, up to about 14 at a time.
- A label is dropped rather than allowed to collide, clip, cover a panel or sit nearer another glyph
  than its own.

**Record, evidence first**
1. Title, employer and city.
2. Why it is here, in one plain sentence.
3. The evidence, typeset as a large quotation. Recorded excerpts are labelled as notes, not quotes.
4. Status: core/related, verification, evidence type, and audit flags.
5. Documented skills (as chips) and connected roles.
6. Collapsed: how each skill was documented, provenance and method, and the full description with
   the passages marked.

**City comparisons**
- With a filter on, the tall figure beside each skill counts the postings shown, followed by
  "of N" for the whole sample.
- A context strip states:
  - the subset size and how many links are shown;
  - their evidence split (full text vs recorded);
  - for Budapest, that no description was preserved, so differences reflect documentation, not demand.
- Poster notes are marked "whole sample" while a filter is on. Dial ticks of hidden postings dim.
- Nothing moves, and node size stays uniform by default.

**Interaction**
- Hit areas are at least 16 px.
- Keyboard: `Tab` moves to a node, `Enter` opens it and moves focus to the record, `Esc` closes and
  returns focus to the node. `+` and `−` zoom, `0` fits the view, `/` searches.
- Search also finds held records.
- The control bar wraps on narrow screens; below 900 px the record becomes a bottom sheet.
- Hover changes are slightly debounced and transitions are eased.

## Using it

| | |
|---|---|
| Zoom / pan | scroll, pinch, `+` `−` `0`, drag. The locator appears when zoomed in; click it to jump. |
| Hover | summary card; the posting's skills and links light up, connected postings stay half-lit. |
| Click a posting | the evidence-first record (see above) |
| Click a skill | how many postings document it — filtered and whole sample — by evidence type and city, with the list |
| City · Inclusion · Family | fade what does not match; a context strip explains what the figures now count |
| Size | Uniform (default) or Documented. The latter is documentation completeness, not demand. |
| Key & caveats | the legend, position, evidence coverage, status of the sample, decisions awaiting a person, held records |
| Deep links | `index.html#job=BUD-P4-07`, `#skill=s:gis` |

## Folder

    site/                     the prototype (open index.html)
      data/atlas-data.js      positions, routes, records, evidence, held records (generated)
      data/postings.csv       one row per posting, included and held, with audit notes and positions
      data/mentions.csv       one row per documented skill mention, with evidence class and snippet
      data/network_nodes.csv  every drawn node with its world position
      data/classification_audit.csv   rev3 · decision sheet · focus review · atlas v1 · v3, per record
    build/
      inputs/atlas.json       atlas v1 review (model-assisted)
      inputs/audit_v3.json    the v3 research QA: changes, evidence correction, borderline flags
      apply_audit.py          applies it and recomputes the inventory → atlas_reviewed.json
      prepare.py              evidence per posting from the rev3 package; locates every quote in the preserved text
      graph.py                job–skill graph + spectral coordinates
      layout.mjs, fdeb.cjs    world positions, overlap removal, edge bundling
      bundle.py               site/data (JS + CSVs) and embedded fonts
      build_all.sh            runs everything
    tests/
      test_atlas.py           236 automated checks at 1920×1080, 1440×900, 1280×800, 1024×768 and 820×1000
      test_results.txt        the last run
      screens.py, screenshots/  reference states
    AUDIT_V3.md               the research QA, with reasons

## Rebuild and test

    cd build && npm install && cd ..                                  # d3 for the layout step
    build/build_all.sh /path/to/unzipped/rev3_source_package          # deterministic: identical output each run
    pip install playwright && playwright install chromium
    python3 tests/test_atlas.py && python3 tests/screens.py
