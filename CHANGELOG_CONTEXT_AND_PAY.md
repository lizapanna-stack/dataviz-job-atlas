# Context, time & place, and pay & living costs (5 December 2026)

**Restore point:** `../baseline_before_context_and_pay/` holds `site/`, `tests/`, `research/`, `build/` and `README.md` as they were before this change.

**Unchanged, verified by checksum:**
- `site/data/atlas-data.js` and every other data file;
- `research/publication/`, `research/archive/`, `research/validation/` and `build/`;
- nodes, links, routes, positions, classifications and evidence;
- palette and typography;
- the credit line, and the "Why I made this" text (byte-identical).

## Files

**Changed**
- `site/index.html`: title, metadata, the Salary disclosed filter, the Pay & living costs button and panel, and the new data file.
- `site/atlas.js`
- `site/atlas.css`
- `tests/test_atlas.py`: the assertions for the old skill labels and card wording now describe the new behaviour, plus a salary-filter check.
- `research/README.md`: one table row pointing to the context layer, and the title. Documentation only; no research data changed.

**New**
- `site/data/context-data.js`: generated.
- `research/context/`:
  - `build_context.py`
  - `inputs/`: sourced cost and tax inputs, and dated re-read snapshots with SHA-256 checksums;
  - the coverage CSVs;
  - `README.md`: method, formulas and a worked example;
  - `COVERAGE_REPORT.md`: temporal, geographic and salary audit, and open questions.
- `tests/test_context.py`: 19 tests.
- `context_screenshots/before|after/`

## What changed on the site

**Title.** "THE DATA VISUALIZATION / JOB LANDSCAPE", in the same condensed face, reading naturally over two lines.
- **Under it:** "Budapest & New York City", then "48 job postings recorded on 25 November 2026", then one mechanism sentence: "Each job is linked to the visualization skills named in its advertisement. Jobs that share skills sit close together; the layout is not a map."
- **On narrow screens:** a compact form of the same facts.
- **Everywhere else:** the same title is used in the browser title, the description, the accessible heading and the map's label.

**Skill labels.** Names only, with no figures on the map. The count lives in the skill's record: "30 of 48 postings in this sample", or under a filter "9 of the 9 postings shown (Budapest only) — 26 of 48 postings in the full sample".

**Legend and sample line.**
- Job posting = one advertisement.
- Skill = a visualization skill named in the postings.
- Line = the posting documents the skill.
- The sample line reads "A collected research sample · not all jobs, not live vacancies".

**Job records**
- **Header:** the employer, with a documented location: borough only when an address states it; otherwise "borough not stated", "unresolved" or "Budapest, Hungary".
- **Status:** "Recorded 25 Nov 2026; first posted 8 Oct 2026 (employer's job board)", or "original posting date not recorded".
- **Pay section:**
  - the advertised salary with its evidence and source;
  - "What does this salary cover?", which opens the calculator;
  - otherwise "Salary not disclosed in the preserved posting", with the reason.
- **Source and record:** adds Recorded, First posted, Location, Location note and Work arrangement.

**About the data** now opens with:
1. What this is
2. The sample
3. When
4. Where
5. then the existing reading guide

It adds a Skills section (extraction and normalization), a Pay & living costs section and a Limits paragraph. The authorship, tools and personal note are kept.

**Pay & living costs** (new panel, bar button)
- **Coverage statement:** 29 of 48 postings state a salary, all in New York, so there is no city comparison.
- **The 27 advertised annual ranges** on one axis, each with what would be left each month.
- **The two salaries that can't be normalized**, listed with the reason.
- **A labelled scenario tool** for either city.
- **The method,** in three paragraphs.

**Calculator**
- **Bar:** take-home → housing, transit, food, healthcare, phone & internet, other → remaining, in the existing red family.
- **Detail:** a row per category with its share of take-home, and a range across the advertised minimum and maximum.
- **Controls:** housing (alone or sharing a 2-bedroom) and borough of residence.
- **Budapest:** categories with no source are shown as "not costed".

**Filter.** "Salary disclosed", pick-one like the others. Its strip says that all such postings are in New York and that a missing salary is not a zero.

## Tests actually run

All in real headless Chrome over DevTools, at 1920, 1680, 1440, 1366, 1280×800, 1280×720, 1024, 960×600, 820 and 390 px, plus 360 px.

**Unit tests (`python -I tests/test_context.py`): 19 of 19 passed.** They cover:
- determinism;
- that the original data is unchanged;
- one row per record;
- the single collection day;
- posting dates never inferred;
- no borough without an address;
- 29 salaries, all New York, none zero;
- hourly and 12-week figures left un-annualised;
- extracted figures;
- taxes worked out by hand;
- edge salaries;
- Hungarian minimum-wage net (214,662 Ft);
- the Queens basket;
- shared housing ≠ half a studio;
- Budapest gaps staying gaps;
- every cost input sourced.

**Browser: calculator.** The in-page calculator equals the Python build in all 15 worked examples.

**Browser: records**
- All 48 records open with no script errors.
- 29 show an advertised salary; 19 say it is missing.

**Browser: map**
- No numerals in map labels.
- 73 nodes and 181 lines, unchanged.

**Browser: filters**
- Salary disclosed shows 29.
- With Budapest it shows 0, with the caveat.
- Toggling it off works, and Reset clears all filters.

**Browser: scenario input**
- These are rejected with a message: "abc", "-5", "0", "1e9", empty, and amounts over the limit.
- These are accepted: "85,000" and "$120000".

**Browser: keyboard and panels**
- Enter opens Pay and moves focus to its heading; Tab moves through the salary list.
- Escape closes Pay and returns focus to the button.
- Panels are exclusive.

**Browser: touch (390 px, emulated touch)**
- A tap opens the salary calculator; another switches housing.
- The Pay panel has no horizontal overflow.

**Browser: reduced motion.** No motion, and no introduction link.

**Regression: the earlier motion and interaction battery.** All clean: 181 of 181 lines intact, nothing left running.
- filter and city switches during motion;
- hover mid-motion;
- 60 rapid selections;
- zoom and pan;
- search, then Reset;
- the introduction, skipped and played through.

**Overlap: title vs labels, nodes and panels, and horizontal scroll**
- No problems in any state from 1920 down to 390 px. The states checked are the overview, a record, a skill, Pay, About the data and Salary disclosed.
- At 360 × 740, one subtitle line touches one node. The previous version had the same contact at that size.

## Answers to the review questions, from those browser runs

1. **The subject** is the first thing on screen: "The Data Visualization Job Landscape".
2. **The cities** are in the subtitle.
3. **The time** is "recorded on 25 November 2026". Posting dates are separate, in records and in About the data, and said to be partial.
4. **That it is a sample** is stated in the sample line, What this is, and the filter strips.
5. **What nodes mean** is in the legend and the mechanism sentence.
6. **Why two jobs are connected:** "Shares …" lists each shared skill, as before.
7. **Employer, location, evidence and source** are each in the record.
8. **Documented finding vs market-wide claim:** every count is labelled "in this sample". The pay view states that no city comparison is supported.
9. **Discovering a connection:** the closest roles and motion are unchanged.
10. **Design:** palette, type, layout, motion and the minimap are unchanged. The new panel reuses the existing panel and bar idioms.

## Known limitations

- **Budapest has no advertised salaries**, and its living costs are only partly costed (rent and transit). The causes are in `research/context/COVERAGE_REPORT.md` §3–4.
- **The NYC rent benchmark (40th percentile, including utilities) and the Budapest one (median asking rent) are defined differently.** The site says so.
- **Posting dates and City salaries come from a re-read on 5 Dec 2026**, not from the 25 Nov capture. They are labelled as such.
- **The Playwright suite (`tests/test_atlas.py`) still cannot run here** (Playwright is not installed). Its edited assertions parse but have not been executed.
- **Touch was emulated, not tested on a physical phone.**
- **At phone widths the bar is one row taller** than before (the new filter). The open record and Pay panel cover most of the map, as records did before.
