# Editorial cleanup (1 December 2026)

**Restore point:** `../baseline_before_editorial_cleanup/`
**Before/after screenshots:** `editorial_cleanup_screenshots/`
**Files changed:** `site/atlas.js`, `site/index.html`, `tests/test_atlas.py`
**Unchanged:** the data file (byte-identical; checksum 91f1aa92…), classifications, evidence, node positions, links, filters, search, closest roles, the personal note and the credit.

## Removed
- The four network-shape names (done on 30 November; checked again: none remain at any zoom or filter).
- **From the record's source panel:**
  - file name, content hash, file SHA-256 and capture timestamp (implementation details; kept in the research archive);
  - the duplicate "Reading of the evidence" row (already shown under "Why it is here");
  - the raw "Open status" row ("present in live/mocked Socrata query"; see the open decision below).
- **Native tooltips** on the highlighted passages of the full job description.
- **About the data:**
  - the second paragraph of "The sample";
  - the separate "Who is in the sample" and "Evidence coverage" sections, which repeated the same New York / Budapest figures three times;
  - the separate "Display" heading.
- **From the filter note:** "Nothing moves."
- **From the canvas note:** the truncated job title and "Unconnected here."

## Rewritten or corrected
- **Canvas note:** "One posting names no visualization skill, so it has no links." (was three lines with a truncated title).
- **Filter note:** "Skill figures count these N postings; the whole-sample figure follows in small type. N links: N from saved descriptions, N from recorded lists."
  - New York: names the 26 agency / 9 NYT composition once, plus one sentence on interpretation.
  - Budapest: shortened.
- **Record:**
  - "Quoted from the saved job description." / "Recorded at collection — a note, not a quotation; the page was not saved."
  - Status note: "Open status as recorded at collection; not rechecked since."
  - Skills note shortened. The closest-roles note is cut from four sentences to three short ones.
- **Source panel ("Source and record"):**
  - plain open-status wording;
  - locations in words (e.g. "Queens, New York (from the posting's address)");
  - channel names instead of codes (e.g. "City of New York jobs listings", "The Muse (job site)");
  - the original title shown only when it differs.
- **Reading of the evidence:** shorthand put into words: ">=3" → "three or more", "2 duties" → "two duties", "2nd duty" → "a second duty", "incl." → "including". This is display only; the evidence quotes are unchanged.
- **Badges:** "Verified open at capture" → "Open when collected", and similar plain labels for the other open statuses.
- **About the data:**
  - **Inclusion rule:** now says explicitly that every posting needs a visualization-producing duty and that Core and Related only describe how central it is. This resolves a contradiction with the per-record definition, which implied a title alone made a posting Core.
  - **Sources and evidence:** one consolidated section.
  - **Position:** now discloses that one posting added during validation is placed beside its only skill.
  - **Order:** Using it now precedes About this project. "Dotted thread" → "dotted line"; "families" → "role types".
- **Terminology unified:** "saved description" everywhere (was "preserved description", "preserved full description" and "full text" in different places). "Full description (preserved)" → "Full job description"; "Provenance and method" → "Source and record".
- **Accessibility labels:** "…caveats and decisions awaiting review" → "…sources and method"; "Proposed role type" → "Role type".

## Factual and technical inconsistencies found
1. Per-record Core definition vs About the data ("a title alone never qualifies"). Reconciled, as above.
2. "Positions come from the links alone" was untrue for one posting. Disclosed.
3. NYCHA's location still showed "pending", although validation resolved it. Now shown as New York City, with the reason.
4. Internal phase names ("Phase-4", "earlier collection phase") and channel codes were visible in records. Replaced.
5. One title had a stray space before a comma ("Bioinformatics Scientist , Bureau…"). Tidied in display only.
6. **Latent bug:** opening a record's full description while switching records could throw an error. Guarded.
7. **In a source, not fixed:** the NYCHA posting is titled "Business Analyst", but its text says "the Data Scientist will…". This is the original advertisement's own inconsistency; the quotation is kept as is.

## Open decision for the researcher
**"live/mocked" open-status evidence.**
- The archive records the open-at-capture check for 34 New York postings as "present in live/mocked Socrata query" (26) or "…Greenhouse board response" (8).
- That wording cannot show whether the check ran against the live job feeds or a test response. The site therefore now says "Open when collected" rather than "Verified open at capture", and no longer shows the raw phrase.
- If you can confirm the check was live (e.g. from your collection logs), "Verified open at capture" can be restored. If not, the neutral wording should stay.
- Collection itself is not in question: these 34 records have saved descriptions with capture dates.

## Tested (live Chrome and headless)
- **Text scan:** every record (48), skill (25), filter state (8), About the data and the canvas were scanned for internal or garbled text. Nothing remains apart from verbatim evidence quotes.
- **Counts:** 48 / 25 / 181 (43 dotted). Filters give 9 · 39 · 23 · 25 · 26 · 6 · 11 · 5.
- **Interactions:** hover labels with 5 closest roles; search rings 4 matches and selects Power BI; the minimap brightens when zoomed.
- **No tooltips:** 0 native tooltips on the map, the bar or the records.
- **Personal note and credit:** unchanged.
- **No console errors.**
- **Layout measurement:** 10 viewports × 2 filter states, 20 / 20 clean.
- **Not run:** the automated test suite (Playwright is not installed). Its assertions were updated to the corrected wording.

## Final polish (2 December 2026)
- **Researcher decision D3 recorded:**
  - GH:thenewyorktimes:4758720005 (Manager of Information Governance, Legal Operations) is RELATED, approved by Liza Panna Sas on the condition that the preserved responsibilities establish dashboard production. That condition was verified in the saved Responsibilities list.
  - The rebuilt data shows 3 researcher decisions. About the data now says "Three classifications were decided by the researcher".
- **Open status:** the verified wording is kept (8 listed open at capture; 26 captured live, open status not established). See `research/OPEN_STATUS_VERIFICATION.md`.
- **Title vs panels (`site/atlas.js`, `titleBlock()`):**
  - The title and subtitle are hidden whenever any of their text would come within 12 px of an open record, About the data or personal-note panel, and return when the panel closes.
  - Measured on 7 widths × 3 zoom levels (×1, ×1.5, ×2.4) × 4 panels = 84 cases: overlaps went from 38 before the fix to 0 after.
- **Regression:**
  - Layout measurement 20 / 20 clean.
  - Counts 48 / 25 / 181 (43 dotted); filters 9 · 39 · 23 · 25 · 26 · 6 · 11 · 5.
  - Hover, closest roles, search, minimap, credit, personal note: all as before.
  - No console errors.
  - Not run: the Playwright suite (`tests/test_atlas.py`), because Playwright is not installed.
