# Clarity refinement (4 December 2026)

**Restore point:** `../baseline_before_clarity/`. **Screenshots:** `clarity_screenshots/` (`compare_*.png`, `individual/`).
**Files changed:** `site/atlas.js`, `site/atlas.css`, `tests/test_atlas.py` (one added assertion).
**Unchanged:** data, classifications, links, node coordinates, palette, typography, glyphs, record panels, credit and personal note.

## What changed
1. **Skill numbers**
   - The legend states once what the tall figure counts: "postings that mention it, of 48". Nothing is added beside the numerals on the map.
   - Selecting a skill now shows:
     - "30 of 48 postings mention this skill", or, under a filter, "7 — of the 9 postings shown mention this skill — 30 of 48 in the whole sample";
     - "Cities: New York 23 · Budapest 7" and "Role types: Dashboards 25 · Interactive 3 · Analysis 1 · Editorial 1";
     - which roles and cities the skill links;
     - "20 stated in a saved description (solid lines) · 10 from a recorded list (dotted lines)";
     - "A count of postings in this research sample — not vacancies, market share or demand";
     - then the postings themselves.
2. **Relationships**
   - A job record's skills note now says each skill is a line from this posting, solid or dotted by evidence.
   - The existing highlighting already lights exactly a job's lines, or exactly a skill's postings and lines; verified as 5 / 5 and 30 / 30.
3. **Legend:** three items in one row: Job posting · Skill · Line. Core/Related, Budapest/New York and the glyph details remain in About the data, and appear in each record's badges.
4. **Duplicates**
   - The "About the data" link under the map is removed; the bar button stays.
   - The bar's status line ("48 of 48 postings shown"), which repeated the title and the filter strip, is now read by screen readers only.
5. **Lower interface:** the legend band is 37–47 px tall (was 65–82 px), and its height is measured rather than fixed, so it never covers a node.
6. **Default scale**
   - **Tested:** the current view, a +12% view and a fit to the content box (network, title and note), compared side by side in `compare_framing_1440.png`.
   - **+12% rejected:** it cuts off "DATA" and the note, pushes the title to the edge and puts a posting under the bottom note.
   - **Content fit adopted:** it uses the real available room. That is within ±0.6% of the old scale on desktops (1920/1440/1280) and 4–6% larger at 1024 and 820. The title box is never off screen and no node sits under the legend or note.

## Tests run
- **Skill cards:** all 25 checked against the data (number, denominator, city split, role split, solid/dotted, postings listed). 0 mismatches.
- **Filters:** Budapest filter card and map figure: 7 of 9 shown, 30 of 48 whole sample.
- **Selection:** a selected job lights 5 of its 5 lines; a selected skill lights 30 postings and 30 lines.
- **Reset:** returns to ×1 with the title shown.
- **Layout measurement:** 20 / 20 clean.
- **Title vs panels:** 84 cases, 0 overlaps.
- **Framing check:** 5 viewports, 0 nodes off stage, 0 under overlays.
- **No console errors.**
- **Not run:** the Playwright suite, because Playwright is not installed. One assertion was added for the new skill-card wording.
