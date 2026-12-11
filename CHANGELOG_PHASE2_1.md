# Phase 2.1 — Final UX polish (30 November 2026)

Three surgical refinements; everything else from Phase 2 is unchanged.

**Restore point:** `../baseline_before_phase2_1/`.

**Before/after screenshots:** `phase2_1_screenshots/`.
- `compare_*.png` — 13 side-by-side sheets.
- `individual/` — every single capture.

## Files modified
| File | Why |
|---|---|
| `site/index.html` | Search placeholder and accessible label; "Key & caveats" renamed "About the data" |
| `site/atlas.js` | Canvas research note reduced to one line; "The sample" section added at the top of About the data; suggested searches; map rings for matches; pulse on the found item |
| `site/atlas.css` | Bar height and the larger locator; two-row bar layout for laptop widths; search width; styles for suggestions, match rings and the pulse |

**Not modified:**
- all data, coordinates, classifications and evidence;
- the Phase 2 ranking and record;
- `tests/` — no test assertion referred to the changed wording.

## 1. Research explanation
- **Canvas:** the two-paragraph note (bottom-left at overview, or at the top on tablets) is now one quiet line: *Exploratory research sample* · not a count of all jobs · About the data. The last part is a link.
- The counts line stays in the title block: "47 job postings · Budapest & New York · 2026", computed from the data.
- "Key & caveats" is renamed **About the data**. It now opens with **The sample**, which holds:
  - the collection month;
  - "not a count of all jobs and not a measure of demand";
  - that classifications are model-assisted and none has yet been checked by a person;
  - New York 26 of 38 city-agency jobs and 8 at The New York Times;
  - Budapest's 9 postings from seven job boards and employer sites, recorded by hand.

  These are all computed, none typed in. All earlier sections follow unchanged.
- The city-filter warnings (Budapest documentation, New York composition) are unchanged and still appear when a city is chosen.

## 2. Locator
- Enlarged from 80 × 45 to **100 × 56** (+25%, same 16:9 proportion, same style and orange viewport frame).
- **One-row bar (≥ 1366 px):** the bar grows by about 6 px, and the locator sits flush at its right end.
- **Laptops (901–1365 px):** the bar becomes an intentional **two-row layout**:
  - search and About the data / Reset on the first row;
  - the Show groups on the second;
  - the locator spans both rows at the right.

  Previously the bar wrapped unpredictably, and at 1024 px the locator was left alone on a second line.
- It is inside the bar at every width (measured: fully within its bounds), so it never covers the network, labels, notes or the record panel.
- Unchanged: it is faint at the fitted view and brightens with the view frame when zoomed. Hidden below 900 px, as before.

## 3. Search
- **Placeholder:** "Search jobs, employers or skills". The field is 236 px on one-row desktops and 300 px in the two-row layout; the placeholder needs ~175 px, so it is never cut off (previously cut at every laptop width).
- **Suggested searches:** when the field is focused and empty, it shows **Try: Power BI · Data Analyst · The New York Times**, plus one line on what is searched. Each suggestion is checked at load to return results.
- **Map rings:** while typing, every matching posting or skill on the map is ringed in vermilion, so you see where results are before choosing. The rings clear on blur, Esc or a choice.
- **Choosing a result:** flies to it and opens it, as before, then the found mark pulses twice. Under reduced motion it gets a steady ring instead.
- **Logic** (unchanged; verified in the browser): matches job titles, employers, cities, skills and held records.
  - "Power BI" → the skill plus 3 postings with it in the title.
  - "Data Analyst" → 11 postings.
  - "The New York Times" → 12 results: 8 postings on the map plus held records.
  - "kpmg" → its posting.
  - Nonsense → the existing "Nothing … matches" message.

## Verification
- **Counts and positions:** 47 postings, 25 skills, 180 links, 11 held. Node coordinates are unchanged.
- **Filters:** Budapest 9, New York 38, Core 23, Editorial 11, with their warnings.
- **Phase 2 intact:** BlackRock's closest role is still Senior Editor, Data and Graphics, with 5 lit.
- **No console errors.**
- **Widths checked:** 1920, 1440, 1366, 1280, 1024, 820 (tablet) and 390 (phone).
  - Bar balanced at each.
  - No clipping or overlap.
- **Not run:** the Playwright suite (not installed).
