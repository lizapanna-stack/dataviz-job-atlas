# Removal of the network-shape annotations (1 December 2026)

Restore point: `../baseline_before_annotation_removal/`. Before/after: `annotation_removal_screenshots/`.

## What changed
- **Removed from the poster:** "The newsroom crown", "The spatial arm", "The dashboard knot" and "Dotted threads", with their sentences. Their "· whole sample" markers under filters went too.
- **Removed from the label layer:** the same four names, which had appeared as labels at mid-zoom.
- **Kept:** the skill labels with their counts (Power BI, Dashboard development, Tableau, GIS, Data storytelling and the rest). Their space and priority are unchanged, so they now stand alone as the network's labels.
- **Kept:** the one factual note on the poster, that one posting documents no visualization skill and is unconnected.
- **Dotted connections:** all 43 dotted links are still drawn. Their meaning is now stated where it is read:
  - **Legend:** "dotted: from a recorded skill list, not a saved description".
  - **About the data:** the existing "A link" entry.
- **About the data:** "Territory names describe where things fall…" is replaced with "Clusters are not labelled: they are where postings share skills." The "Using it" text no longer mentions territories.
- **Code:** the figures computed only for the removed notes are deleted, along with the territory label code.

## Not changed
Data, nodes, links, positions, filters, search, closest roles, the record panels, the title block and the personal note. The data file is byte-identical.

## Files
- `site/atlas.js`
- `tests/test_atlas.py` — the whole-sample poster check is replaced by a check that no shape names appear.

## Verified
- **Live Chrome:**
  - none of the four names appears at zoom ×1–×3.4 or under the New York filter;
  - 48 / 25 / 181 drawn, 43 of the links dotted;
  - positions unchanged; filters, search and closest roles work;
  - no console errors.
- **Layout measurement:** title zone, overlaps and off-screen text checked at 10 viewports × 2 filter states, all clean.
- **Not run:** the automated test suite (Playwright is not installed).
