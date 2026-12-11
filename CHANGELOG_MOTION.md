# Motion integration (5 December 2026)

**Restore point:** `../baseline_before_motion/` (atlas.js, atlas.css, index.html, test_atlas.py).
**Files changed:** `site/atlas.js`, `site/atlas.css`, `tests/test_atlas.py` (3 assertions added).
**Unchanged:** data, links, classifications, node coordinates, routes, `index.html`, palette, typography, legend, research and build files. Checksums were verified.
**Reference:** the isolated study is kept in `motion_study/`. **Screenshots and recording:** `motion_screenshots/`.

## What was integrated
- **B · Posting trace (about 1.0 s).**
  - Selecting a posting draws its own lines out to its skills first (0.32 s).
  - Then its closest roles are reached along the skills they share, closest first, 55 ms apart.
  - Afterwards the selection stays lit exactly as before.
- **C · Skill reveal (about 0.6 s).**
  - A skill's lines grow out to every posting that mentions it in one short outward gesture.
  - Nearer postings are reached first only because their lines are shorter.
- **A · Introduction (optional, about 2.3 s).**
  - A text link in About the data → Reading the network: "Show how the network is built".
  - It never plays on load, and any click, key or scroll ends it.
- **Restraint.** Each motion grows an existing documented line along its stored route, in its own evidence style (solid or dotted). No node moves, and nothing is added or left behind.
- **Interruptions.**
  - Any new selection, hover, keyboard focus, filter change or Reset settles a motion at once.
  - Refreshing the record after a filter change never replays a motion.
- **Reduced motion.** Under `prefers-reduced-motion` nothing animates and the introduction link is hidden.

## Similarity check and changes to weak ties
- **The ranking does not favour fuller descriptions.**
  - Postings with saved descriptions are 70% of the sample and get 68% of closest-role slots. Recorded-list postings are 30% and get 32%.
  - By city: New York is 81% of the sample with 78% of slots; Budapest is 19% with 22%.
  - The scoring itself is unchanged.
- **A weak tie** rests on one skill named in more than 4 postings, such as Power BI (26) or Dashboard development (30). The atlas's existing "rare" threshold defines it.
  - **28 of 235** closest-role entries are weak. They stay in rank order, are labelled "shares only one widely named skill", and appear without a travelling line.
  - **Closest in the other city** is now offered only for a meaningful tie: two or more shared skills, or a rare one.
    - **7 postings** previously offered an other-city match resting on one widely named skill. They now show a one-line note instead.
    - **14 postings** with a meaningful other-city match outside the top five now also light that posting on the map. The record already listed it.
  - About the data → Closest roles explains this in one paragraph.

## Fixed during testing
- Every frame rewrote all growing lines, which caused 0.5–1 s stalls in real-time runs. Frames now write only what changed.
- A motion's end wasn't flushed before control returned to CSS, so a 0.22 s fade appeared after the motion ended. Fixed.
- The introduction ended before its last lines had arrived. Its end is now computed from the last line.

## Tests run (real-time headless Chrome over DevTools; not virtual time)
- **Duration and smoothness at 1920, 1440 and 1280 px:**
  - posting trace 1.03–1.08 s;
  - Power BI and Dashboard development reveals 0.62–0.64 s;
  - introduction 2.3 s;
  - median frame 16.6 ms.
  - The only frames over 50 ms are on the first selection of a posting that needs a camera move. The previous version shows the same stall there (266–333 ms).
- **Settled states match the previous version pixel for pixel:** overview, New York posting, Budapest posting and Power BI at 1440 px; overview, posting and skill at 390 px. The two intended differences are listed above.
- **Interactions:**
  - filter during and after motion;
  - city switching;
  - hover mid-motion;
  - 60 rapid selections;
  - zoom and pan during motion;
  - search, then Reset;
  - introduction skipped and played through.
  - In every case: 181/181 lines intact, no leftover styles, no motion left running.
- **Touch (emulated, 390 and 820 px):** a tap starts the trace. At 820 px a tap on a skill mid-motion switches cleanly. No horizontal overflow.
- **Keyboard:** Enter animates, Tab continues normally, Escape clears.
- **Reduced motion:** no motion, and no introduction link.
- **Layout:** 20/20; title vs panels 0 overlaps in 84 cases.

## Known limitations
- Performance was measured in headless Chrome on this machine, not on a phone or a slow laptop.
- Touch was emulated (DevTools touch events), not tested on a physical device.
- At 390 px the open record covers most of the map, as it did before, so the trace is mostly seen behind the panel's edge.
- The Playwright suite still cannot run here, because Playwright is not installed. The new assertions are untested in that form.
- The first selection of a posting outside the view still has the existing stall caused by the camera move.
