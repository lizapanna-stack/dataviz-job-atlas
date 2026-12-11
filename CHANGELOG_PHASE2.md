# Phase 2 — Discovery, controls, hover and locator (30 November 2026)

**Principle:** less to decode, more to discover.

**Restore point:** `../baseline_before_phase2/`. It holds the source files and the test file exactly as they were after Phase 1, plus a checksum of every project file.

**Before/after screenshots:** `phase2_screenshots/`.
- `compare_*.png` — 13 side-by-side sheets.
- `individual/` — every single capture.

Same harness, same viewport and same state for each pair.

## Files modified

| File | Why |
|---|---|
| `site/atlas.js` | Closest-roles ranking and record section; focused highlight; hover reworked; pick-one Show filters; size option moved to the key; quiet Reset; locator docked in the bar; title-block copy; key text |
| `site/atlas.css` | Styles for the new control bar and the docked locator; closest-roles list; highlight strengths; the old floating-locator and tooltip positioning removed |
| `site/index.html` | Control-bar markup (one "Show" group, three pick-one sets); locator moved into the bar; the unused tooltip element removed |
| `tests/test_atlas.py` | Steps updated for pick-one filters, size in the key, and the "Closest roles" heading. Assertions on counts are unchanged. |

**Not modified** (byte-identical to the baseline):
- all of `site/data/` — records, classifications, evidence, skills, links and coordinates;
- `build/`;
- the research files;
- fonts and d3.

## What changed

### Discovery: Closest roles (record panel, map highlight, labels)
- **Ranking: documented overlap only.**
  - Each shared skill is weighted by how rare it is in the sample: idf = ln(47 / postings naming it).
  - Score = the cosine overlap of the two postings' weighted skill sets. 0–1, where 1 means exactly the same documented skills.
  - Ties list other-city, then other-role-type postings first.
  - Nothing beyond the existing links is used. The key explains the method in plain words.
- **Record panel.** "Connected roles · N" (everyone sharing any skill, ranked by raw count) is replaced by "Closest roles · 5 of N". Each entry shows:
  - a small bar of relative overlap;
  - employer, city and role type;
  - tags: *other city*, *other role type*, *same documented skills*;
  - the shared skills, rarest first, each with how many postings name it. Rare skills (named in ≤ 4 postings) are bold; skills recorded by hand for either posting are in italic.
- **Cross-city counterpart.** If the best match in the other city isn't in the top five, it is shown under "Closest in Budapest/New York" with its rank. If there is none, the panel says so.
- **Identical skill sets.** When 3 or more postings have exactly the same documented skills, one sentence states the number, by city (e.g. the BI postings around Power BI).
- **Full structure kept.** "All N postings sharing a skill" is still available, collapsed.
- **Map.** Selecting or hovering a posting lights only its five closest roles, plus faint strands through the skills they share. Posting labels go to those five only (was up to 9 of ~30).

### Hover
- The floating summary box is removed. It could cover notes and the knot.
- Hover now names the posting in place, through the collision-checked label layer (title, employer · city), and lights its closest roles.
- A 90 ms intent delay stops flicker when crossing the dense knot.
- Full detail stays on click. The native tooltips on skill chips are replaced by accessible labels.

### Control bar
- **One "Show" heading** with three pick-one groups, separated by hairlines:
  - *Both cities* · New York · Budapest;
  - *Core & related* · Core · Related;
  - *All roles* · Dashboards · Analysis · Editorial · Interactive.
- Choosing an option shows only that subset. Choosing it again returns to all. This replaces the old toggles, where clicking "Dashboards" *hid* dashboards.
- The "all" options are set in italic.
- The **size option** (a reading aid, not a filter) moved to Key & caveats → Display.
- **Reset** is a quiet text button, faded while there is nothing to reset.
- **Fit:** one row at 1280–1920 px (the "Show" heading steps aside below 1320 px). On narrow screens the groups wrap without stray dividers.

### Locator
- Moved from a 236 × 133 floating box over the map to an 80 × 45 thumbnail at the right end of the control bar. It never covers labels, notes or the network.
- It rests faintly at the fitted view; once you zoom in, it brightens and shows the current view's frame. Clicking it still jumps there.
- Hidden below 900 px, as before.

### Self-explanation (title block)
The title is unchanged. The lines below it are now plain and direct:
- **Subtitle:** "47 job postings · Budapest & New York · 2026" (the count is computed from the data).
- **Explanation:**
  - "Each posting is joined to the visualization skills it names."
  - "Postings that share skills sit close together — not by city, employer or title."
- **Hint:** "Click a posting to see its closest roles."

## Verification (live Chrome and headless captures)

**Data and positions**
- 47 postings, 25 skills, 180 links, 11 held, 591 strand paths.
- Node coordinates are unchanged, and no filter moves a node.

**Filters** (pick-one)
- Budapest 9, New York 38, Core 23, Related 24, Dashboards 25, Analysis 6, Editorial 11, Interactive 5.
- Choosing an active option again restores all 47.

**Interactions**
- **Hover:** labels the posting, lights exactly 5 closest roles, no box.
- **Click:** opens the record. Esc closes it; search works.
- **Size:** works from the key.
- **Reset:** idle at rest, active after a change.
- **Locator:** in the bar, reacts to zoom, covers nothing.

**Accessibility and errors**
- 0 label overlaps.
- No native tooltips on the map or in the bar.
- No small text in the bright vermilion.
- Search is the first tab stop.
- No console errors.

**Spot checks of the ranking**
- **BlackRock (Budapest):** closest are NBC News's Senior Editor, Data and Graphics (Datawrapper, info design) and NYC Health's Data Visualization Lead (Datawrapper, Tableau).
- **Hawk-Eye front-end engineer (Budapest):** MLB's Data Visualization Engineer, sharing React (named in 2 postings).
- **NYT Journalist, Graphics Intensive:** four NYT graphics roles first; its closest Budapest posting is shown separately as a weak match.

**Not done**
- The Playwright suite could not be run (Playwright is not installed). Its steps were updated to the new controls and it parses.
- No screen-reader or human-participant testing.

## Known limits
- **Similarity reflects documentation.** Budapest postings (all recorded by hand, with fewer skills) tend to score as identical to many BI postings. The key states this.
- **Phone width.** The network is still small at 390 px (unchanged from Phase 1).
