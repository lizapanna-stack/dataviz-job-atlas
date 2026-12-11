# In-panel Back navigation (5 December 2026)

**Restore point:** `../baseline_before_back_navigation/` (`site/`, `tests/`).

**Files changed** (confirmed by checksum; nothing else changed):
- `site/index.html`: one Back button added in each panel header.
- `site/atlas.js`
- `site/atlas.css`
- `tests/test_atlas.py`: a Back-journey assertion.

**Unchanged:** data, research files, title, typography, palette, network geometry, motion, and "Why I made this".

## The history model

There is **one trail per exploration**: an ordered list of the views the visitor actually moved through. A view is a posting record, a skill record, Pay & living costs, About the data, or Why I made this.

**Moving on records the view being left.** It saves:
- the panel's scroll position;
- which sections were open ("Source and record", "Full job description", "What does this salary cover?");
- the map's zoom and pan;
- the City, Core/Related, role-type and Salary-disclosed filters;
- the search text.

The calculator settings (salary point, housing, borough) and the free scenario (city, figure, housing, borough) are remembered for as long as you explore.

**Back** restores the most recent entry exactly, one step at a time:
- the same record and its highlights;
- the same scroll and open sections;
- the same filters;
- the map at the same place, with a 0.38 s move.

Motion is not replayed on the way back, and any unfinished motion stops at once.

**There is no forward branch.** After going Back, a new move simply continues the trail from there.

**Nothing else records a step:** hover, zoom, pan, scrolling, filter changes, typing a search, the calculator's own controls, or re-selecting what is already shown. Consecutive duplicates are never stored.

**Close ends the trail.** That covers ×, Esc, a click on the empty map, and Reset. Reset also forgets the calculator settings. An old path therefore never reappears after a close.

When an overlay panel (About, Pay, Why) is closed with × over a record, the record underneath stays, as before, and its own trail continues.

**Filter conflicts are resolved predictably.** Going Back restores the filters that were active when you left that view. So the earlier record is always visible and valid, even if you changed filters in between.

**Not tied to the browser's Back button.** The URL still names the open record, as before, via `replaceState`. The trail holds more than a URL can (scroll, open sections, filters, scenario settings), and two histories that could drift apart would be fragile. Local-file use is unaffected.

## Where Back appears

Back appears whenever the trail is not empty, for every move:

| From | To |
|---|---|
| Posting | A skill (chip) |
| Posting | A connected role (Closest roles, "Closest in …", "All postings sharing a skill") |
| Skill | A posting in its lists |
| Posting or skill | Another node clicked on the map |
| A record | A search result |
| Posting | Pay & living costs ("Try a salary scenario instead", or the bar button) |
| Pay & living costs | A posting (salary rows, unconverted salaries) |
| About the data | Pay & living costs |
| About the data | Why I made this |
| A record | About the data (bar button) |

**No Back** where nothing came before: the first record you open from the map, or a panel opened from the overview.

**Back and Close are different controls:**
- **←** returns to the previous view and never closes anything.
- **×** closes the panel and returns to the network.
- Both sit together at the top right of every panel, at the same size (40×40 px), in the same colour, with the same red focus ring.
- Back's accessible name and tooltip name its destination, e.g. "Back to Power BI".
- Esc keeps its existing meaning: close.

## Tests actually run

All runs used real headless Chrome over DevTools. "Pass" means every check in the journey held.

**Journeys A–G, at 1920, 1440, 1280, 1024 and 390 px: all passed, no script errors.**
- **A:** job → Dashboard development → a connected job → Back → Back returned to the original job. Back was then hidden and the trail empty.
- **B:** Power BI → Business Analyst → GIS → a further job, then Back three times. The order was GIS → Business Analyst → Power BI, with the right selection, panel and highlights each time.
- **C:** a job scrolled to 520 px, then a skill opened at 0. Back restored 520.
- **D:** the Budapest filter, a Budapest job, its skill, then the filter switched to New York. Back restored the job and the Budapest filter, with the job visible (9 postings shown).
- **E:** the job's salary calculator set to sharing and Manhattan, with the record scrolled to 400. Then Pay & living costs, with the scenario set to 77,000 and scrolled to 300, then a salary row to another job. Back returned to Pay (scroll 300, 77,000 kept). Back again returned to the job: calculator open, sharing and Manhattan, the same result, scroll 400.
- **F:** two levels deep, then ×, then another record. Back was hidden and the trail empty. Also: About → Pay → Back → About → Why → Back → About → Back → the record.
- **G:** 24 moves while motion was running, then Back five times. The trail went from 24 entries to 19, and nothing was left running or stuck. Reset then cleared everything, and a new selection followed by × left no highlights.

**No history entries were created by:** re-selecting the same item, hover, zoom, pan, panel scrolling, or filter changes. Back also restored the map zoom, and Esc closed and cleared the trail.

**Keyboard:**
- Back comes before × in tab order.
- Enter and Space on Back each go back one step. Focus stays on Back while there is further to go, then moves to the restored record's heading.
- Links followed inside a panel keep focus in the panel, on the new heading.

**Touch (390 px, emulated touch):** tapping the 40×40 Back target returned to the previous record.

**Layout:**
- **Text overlap:** neither Back nor × touches heading text in any of the 73 records or the Pay, About and Why panels, at 1440, 1024 and 390 px.
- **No other overlap anywhere:** title, labels, nodes, panels and horizontal scroll were all clean at every size from 1920 to 390 px.
- **Fix during testing:** on long titles the existing × touched the heading by a few pixels, so the header now reserves room for the controls.

**Regression:**
- **Motion and interaction battery:** clean.
- **Pay and context battery:**
  - the calculator matched the build in all 15 examples;
  - all 48 records opened, with 29 salaries shown;
  - 73 nodes and 181 lines unchanged.
- **Unit tests:** 19 of 19 passed.

**Not run:** the Playwright suite (Playwright is not installed). Its new Back assertion parses but has not been executed. Touch was emulated, not tested on a physical phone.

## Screenshots

In `back_navigation_screenshots/`:
- `header_record_no_back`, `header_record_with_back`, `header_pay_with_back`, `header_about_no_back`
- `kb_focus_ring_1440`
- `phone390_skill_with_back`, `phone390_after_back`
- `journey_1…7`, and `journey_back_navigation.gif`: a labelled 7-step journey of job → Power BI → connected job → Tableau, then Back three times.
