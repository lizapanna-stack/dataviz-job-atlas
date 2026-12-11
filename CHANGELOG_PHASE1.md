# Phase 1 — Simplification and usability (30 November 2026)

**Principle:** less to decode, more to discover.

**Restore point:** `../baseline_before_phase1/` holds:
- the three source files as they were;
- `all_files_sha256.txt`, a checksum of every project file before this pass.

**Before/after screenshots:** `phase1_screenshots/`.
- `compare_*.png` — side-by-side sheets.
- `individual/` — every single capture.

All captures came from the same harness, at the same viewport and state.

## Files modified

| File | Why |
|---|---|
| `site/atlas.js` | Progressive glyphs, contrast colours, plain-language copy, research-context copy, narrow-screen legend, reduced motion, two small text fixes |
| `site/atlas.css` | Text-colour tokens, the screen-reader-only class, reduced motion, narrow-screen legend position, the 1280 px bar fit |
| `site/index.html` | Map role, `<h1>`, control bar first in tab order, "Role" group heading |
| `tests/test_atlas.py` | Two assertions now check the new wording ("not yet checked by a person", "no full description was saved"). No test logic changed. |

**Not modified** (checksums identical to the baseline):
- `site/data/*` — records, classifications, evidence, skills, links and coordinates;
- `build/*`;
- the research files;
- fonts and `vendor/d3.min.js`.

## Changes

### 1. Progressive glyphs (`atlas.js` drawGlyphs, render)
- Each posting is drawn twice in the same radial form, with identical petal geometry. The two layers cross-fade between ×1.45 and ×1.85 zoom.
- **Overview layer:**
  - solid petals with no hatching;
  - no dashed verification rim and no agency ring;
  - level shown by fill: Core is deep; Related is pale with a full-strength vermilion rim;
  - city shown by a large ink centre for Budapest.
- **Detail layer:** the original glyph, unchanged. Hatched recorded petals, a broken rim when not verified, the ink centre and the agency ring all appear once they can be read.
- The legend now describes only what is visible at overview. The key explains both layers.

### 2. Contrast and legibility
- **Small vermilion text** (bar headings, eyebrows, territory names, note headings, the selected title, link buttons, search tags, key headings) uses `#B8310F`. That is the same hue deepened, at 4.65:1 on paper (was 3.21:1).
- **Large figures and all marks** keep `#E2431B`.
- **White on the Core badge and the skill chips** now sits on `#C0340F`, at 5.62:1 (was 4.16:1).
- **Related glyphs:**
  - the pale fill is kept;
  - the rim is now full-strength vermilion: 3.21:1 against the paper, where the fill alone was 1.58:1.

### 3. Less jargon and fewer repeated caveats
- **Sample note:** now one plain sentence about the sample plus one about the cities. "provisional inclusions" and "held" are gone from the overview.
- **Records:**
  - the paragraph "A research proposal: classified with model assistance…" that repeated on every record is now one badge: "Model-assisted · not yet checked by a person";
  - "rev3", "atlas v1", "v3 audit", "Phase-4" and codes like "RELATED/IVD" are replaced with plain wording, e.g. "Changed in the audit: Related (Analysis) → Held", "Awaiting a person's decision";
  - the earlier classifications remain in Provenance under "Earlier classifications", with the original layer names in brackets for traceability.
- **Family filter:** codes BIR / DAI / EDV / IVD are replaced by Dashboards / Analysis / Editorial / Interactive. The group is now labelled "Role", the full names stay in the key and the accessible labels, and the native tooltips on these buttons are removed.
- **"preserved / recorded list":** now "saved job description / recorded by hand" throughout the visible text.

### 4. Accessibility and narrow screens
- `<svg role="img">` is now `role="group"`, so the 72 focusable postings and skills are no longer hidden from assistive technology.
- A visually hidden `<h1>` gives the page a heading.
- The control bar comes first in the DOM, so search is the first tab stop instead of the 73rd. It is `position: fixed`, so nothing moves visually.
- **`prefers-reduced-motion`:** every transition goes through `dur()`, set to 0 under the preference, and CSS transitions and smooth scrolling are off. Verified with Chrome's forced reduced-motion flag: the fly-to lands instantly and node transitions are 0 s.
- **Below 1150 px:**
  - the legend, and from 700 px the sample note, sit in the empty space above the network;
  - the fit reserves that room, so nothing overlaps.
- **Below 600 px:** territory notes step aside instead of colliding with the title. Their names still appear as labels when zoomed.

### 5. Cities
- Budapest postings carry a large ink centre at overview, sized `r × 0.42` (was 0.26). It is a geographic mark only.
- Evidence quality (hatching, broken rim) is a separate layer that appears with zoom. So "Budapest" no longer reads as "uncertain texture" at overview.

### 6. Research context (all figures computed from the data)
- **Sample note:** "New York: 26 of 38 are NYC city-agency jobs, 8 are at The New York Times. Budapest: 9 postings from seven job boards and employer sites, recorded by hand."
- **New York filter strip:** "26 of these 38 are NYC city-agency jobs and 8 are at The New York Times, so this is not a picture of the whole New York market…"
- **Budapest filter strip:** names the seven different collection channels.
- **Spatial-arm note:** gains its base rate: "…are NYC agencies — as are 26 of all 47".
- **Key:** new section "Who is in the sample".

### Small fixes
- The reason line no longer drops the closing mark of an inner quotation (e.g. BUD-P4-01).
- The lone-posting note no longer leaves "…skill:" dangling on narrow screens; the whole note steps aside.
- The control bar stays one row at 1280 px despite the longer role names.

## Verification
Done in Chrome on the live page, plus headless captures.

**Data**
- 47 postings, 25 skills, 180 links (137 / 43), 11 held, 72 nodes.
- Every data and build file is byte-identical to the baseline.

**Counts and behaviour**
- **Filters:** Budapest 9, New York 38, Core 23, Related 24, Dashboards 25, Analysis 6, Editorial 11, Interactive 5. These are identical to v3.
- **Node positions:** unchanged by filters, and Reset restores all 47.
- **Interactions:** hover card and focus dimming, click opens the record, Esc closes it, search, and Size: Documented all work.
- **Labels:** 0 overlaps and 0 below 12 px at overview.
- **Contrast:** no small text left in the bright vermilion.
- **Errors:** no console errors. No native `title` tooltips inside the map.

**Not done**
- The automated Playwright suite was not run, because Playwright is not installed here. Its two copy assertions were updated.
- No screen-reader or human-participant testing.

## Deliberately not changed (Phase 2 or later)
- "Connected roles" and its similarity logic.
- The hover "near" set.
- The Size control.
- Node coordinates, links, classifications and the silhouette.
- The display typography.
- The phone layout beyond the legend and note fixes. The network remains small at 390 px.
