# Motion study (prototype, 4 December 2026)

An isolated test of data-driven motion for the atlas. It loads the published files from `../site` **unchanged** and adds one script (`motion.js`) and one stylesheet (`motion.css`). To remove it, delete this folder. The published site does not reference it.

**Open it:** serve the project root, e.g. `python -m http.server` from the project folder, then go to `/motion_study/index.html`. A small "Motion study" box at the lower left replays each motion and states what it shows.

**Preview:** `preview/A_introduction.gif`, `B_posting_trace.gif`, `C_skill_reveal.gif` (960×600) and the final frame of each.

## How the motions work
- They grow the existing lines along their stored routes, then restore them exactly. No node moves, and no line is added or invented.
- They use only what the atlas already lights on selection: a posting's lines, its 5 closest roles and the shared-skill lines that link them. One exception: when the record lists the closest posting in the other city separately (outside the top five), the study traces that one too, last.
- Solid and dotted lines keep their evidence meaning throughout.
- Order is never time. Skills enter by how many postings mention them, closest roles by similarity rank, and postings around a skill by line length. The study note says so each time.
- The introduction plays once (about 3.3 s) and can be skipped by click, key, scroll or the Skip button. Selection motions take about 1–2 s, and choosing something else cancels them.
- With reduced motion on, nothing animates and the atlas behaves as published.

## What each motion communicates
- **A · Introduction:** postings exist through skills. Each skill's lines grow out to the postings that mention it, and a posting appears when its first line reaches it. The big hubs gather most postings; the smaller skills bring in the outlying ones.
- **B · Posting trace:** this posting → its documented skills → the roles closest to it, reached along the skills they share, closest first (including other-city roles).
- **C · Skill reveal:** every posting that mentions the skill, reached along its own line. Nothing else moves.

## Tested (Chrome)
- Every line matches production geometry after each motion, after a skip and after cancelling mid-motion (181/181).
- No inline styles are left behind and there are no console errors.
- Reduced motion verified (`--force-prefers-reduced-motion`).
- Checksums of all 24 files in `site/` and `tests/` are identical before and after this study.

## Status (5 December 2026)
Motions B and C, and A as an optional link in About the data, are now integrated into `site/` (see `CHANGELOG_MOTION.md`), with shorter timings and the weak-tie rules. This folder is kept as a reference only; it still runs the original study timings.
