# Title collision fix and "Why I made this" (30 November 2026)

**Restore point:** `../baseline_before_title_and_why/`.

**Screenshots:** `title_and_why_screenshots/`.
- `compare_title_*.png` — before/after of the title area.
- `why_i_made_this_*.png` — the personal note.
- `individual/` — every capture.

## Files modified
| File | Why |
|---|---|
| `site/atlas.js` | Reserved title zone (`placeNotes`); the "whole sample" marker becomes its own tspan; "Why I made this" toggling, focus handling and the entry links |
| `site/atlas.css` | Rules for a note reduced to its heading; typesetting and placement of the personal note (bottom sheet on narrow screens) |
| `site/index.html` | The personal-note section (copy verbatim) |

**Not modified:** data, coordinates, topology, classifications, search, filters, Closest roles, palette or tests.

## 1. Title collision
- **Cause:** the territory notes scale up on small viewports to keep a 12 px minimum on screen, and scale around their own anchor. When the CSS viewport shrinks (a narrow window, or browser zoom at 125–150%), the newsroom note grows rightward into "DATA". The filtered heading "· WHOLE SAMPLE" makes it longer.
  - Reproduced at 960 × 600 with New York selected, which is 1440 × 900 at 150% zoom.
  - The same mechanism pushed "THE DASHBOARD KNOT · WHOLE SAMPLE" off the left edge at 1024 and 820.
- **Fix:** a reserved title zone, made of the real text boxes of the title and subtitle lines plus a 16 px margin. It is checked on every render against every annotation's text boxes and the screen edges. A colliding note:
  1. slides aside, only as far as needed (at most 160 map units);
  2. otherwise drops to its heading. Its figures go, and with them the "whole sample" marker that qualifies those figures;
  3. otherwise steps out. Its territory name still appears as a map label when zoomed.

  It uses no fixed pixel offsets and moves no node. Where nothing collides (e.g. 1440 × 900 unfiltered), the layout is pixel-identical to before.
- **Verified by measurement:** every combination of 1920×1080, 1440×900, 1280×800, 1536×864 (1920 at 125%), 1280×720 (1920 at 150%), 1152×720 (1440 at 125%), 1024×768, 960×600 (1440 at 150%), 820×1180 and 390×844, each unfiltered and filtered to New York, was checked for:
  - title/subtitle text overlapping annotation text: **0** (was 1);
  - annotations off screen: **0** (was 2);
  - text under the control bar: **0**.

## 2. Why I made this
- A short personal note, with the copy used verbatim. It is kept separate from the methodology in **About the data**.
- **Entry points:**
  - "Why I made this" at the end of the quiet line under the map (*Exploratory research sample · not a count of all jobs · About the data · Why I made this*);
  - an "About this project" line near the end of About the data. On phones, where the line under the map is hidden, this is the way in.
- **Presentation:** a panel in the same family as the record and key panels (paper, hairline border, Spectral).
  - small vermilion heading;
  - 17 px reading text;
  - the closing sentence set apart in italic.

  It is never shown by default and never over the network unless opened. On phones it opens as a bottom sheet.
- **Behaviour:**
  - Opening moves focus to its heading.
  - ×, Esc or Reset close it, and focus returns to the link that opened it.
  - It and About the data replace each other.
  - Esc closes the note before any open record.
  - The legend and labels make room while it is open.

## Verification (live Chrome and headless)
- **Data:** 47 postings, 25 skills, 180 links, 11 held. Coordinates unchanged.
- **Interactions:** filters (Budapest 9), search and Closest roles (BlackRock → Senior Editor, Data and Graphics) unchanged.
- **No console errors.**
- **Not done:** the Playwright suite was not run (not installed); no screen-reader testing.
