# Design & Experience Audit — *Data Visualization Jobs — Budapest & New York*

Audit date: 30 November 2026 · Site state: v3 + the title/tooltip/label changes of the same day · **No website file was modified for this audit.**

---

## 0. How this audit was done — and what it could not do

**Read in full:** `site/index.html`, `site/atlas.css`, `site/atlas.js` (all 767 lines), the data structure in `site/data/atlas-data.js`, `README.md`, `AUDIT_V3.md`, the test suite and reference screenshots.

**Data profiled directly** (Python over `atlas-data.js`): skill frequencies by city and evidence type, city × family × stratum, verification, collection channels, connection counts and base rates. Every number in this report comes from that profiling or from live page measurement.

**Browser inspection**

| Method | Used for | Limitation |
|---|---|---|
| Live page in Chrome (extension, 1280 × 585 window) | interaction: hover, click, fly-to, filters, search, keyboard, contrast, tab order, hit areas, render timing, reading records in full | screenshots timed out (the tab was throttled to ~1–2 fps); window could not be resized |
| Headless Chrome, real viewports | static captures at **1920 × 1080, 1440 × 900, 1280 × 800, 820 × 1180** and record/skill deep links | headless Chrome cannot go below 512 px wide, so a direct "390 px" capture was a cropped 512 px page — **discarded as a tool artefact** |
| A 390 × 844 and 768 × 1024 iframe | true phone/tablet widths | iframe, not a device: no touch, no mobile browser UI |

**Not done:**
- No test with human participants. The five journeys in §5 are expert walkthroughs, not user research.
- No screen-reader test (NVDA, VoiceOver). Accessibility findings come from markup, ARIA semantics and measurement.
- Native OS tooltips cannot be captured in a page screenshot. Their absence is established from the DOM: zero SVG `<title>` elements and zero `title` attributes inside the map.

Screenshots referenced below are in `audit_screenshots/`.

---

## 1. Executive diagnosis

**What fundamentally works.**
- **A visual voice.** The paper ground, Six Caps numerals, Spectral italics and a single vermilion family produce something no dashboard template would. Nothing about it looks like a SaaS product.
- **Honest research plumbing.** Every figure is computed from the data, every record leads with its evidence, and the uncertainty (model-assisted, unvalidated, recorded vs preserved) is stated rather than hidden. This is rarer than good looks, and it is the project's strongest intellectual asset.
- **One clear first insight.** The three tall numerals **29 Dashboard development · 26 Power BI · 19 Tableau**, sitting on the densest knot, say "most visualization work in this sample is BI dashboards" before a word is read. That is real visual communication.

**What fundamentally does not work.**
1. **The network communicates less than it appears to.**
   - Positions come from skill similarity, but at overview 18 of 25 skill nodes are unlabelled white dots.
   - The posting glyphs are 14–17 px wide while carrying **seven** encodings (§3.D), so at overview a visitor sees "orange dots, two shades, many lines".
   - The composition is attractive, but beyond the BI knot it does not yet *explain* itself.
2. **Reading the map depends on a legend written in research shorthand.** Phrases like "a petal per documented skill: solid full text, hatched recorded list · broken rim: not verified open · ink core: Budapest", "47 provisional inclusions · 11 held", and BIR / DAI / EDV / IVD are precise, but they are written for the researcher, not for a first-time visitor.
3. **The most important interpretive fact about "New York" is nearly invisible.** 26 of the 38 New York postings are NYC city-agency jobs from the city's open-data feed, and 8 of the remaining 12 are from *The New York Times*. "New York" in this atlas is essentially *NYC government + the NYT graphics desk*. That fact is encoded only by a sub-2 px ring inside a glyph and one sentence in the key.
4. **The record panel's "Connected roles" list is mostly noise.** The median posting is "connected" to **32 of 46** others, because sharing Power BI counts as a connection. It cannot answer "why is this job connected to that one?" in a useful way.
5. **Accessibility and small screens are materially weaker than the desktop experience.**
   - Vermilion text fails WCAG AA contrast (3.21:1).
   - The pale RELATED glyph is barely distinguishable from the paper (1.58:1). That colour marks **24 of the 47 postings**.
   - The map is `role="img"` but contains 72 interactive nodes.
   - Keyboard users must tab through 72 nodes, ordered by degree rather than position, before reaching search.
   - Below 1150 px there is no legend at all.
   - At phone width the poster notes collide with each other and with the title.

**In one sentence:** a beautiful, trustworthy *specimen* that does not yet *teach*. The data contains four or five genuinely interesting discoveries; the interface reveals one immediately, two with effort, and buries the rest.

---

## 2. Scorecard (expert judgement, not measurement)

| Dimension | Score | Rationale |
|---|---|---|
| Visual originality | **8** | Distinct editorial system: paper and grain, condensed numerals, petal glyphs, tapered strands. Loses points for decorative layers that add little (gradient strands, skill tick-rings) and for the generic new title. |
| Composition | **6** | Strong asymmetric silhouette and a confident title block at 1440–1920. But the visual mass sits bottom-left while the top-left corner goes to the least important note (the unconnected posting). There is an empty band above the legend, and on tablet and phone 35–45 % of the stage is blank. |
| Typography | **7** | An excellent pairing with a coherent voice. Too many treatments (≈12 distinct styles on the overview), 11–13 px vermilion small caps below AA contrast, and a placeholder truncated at 1280 px. |
| Clarity | **4** | Only the BI dominance reads without help. Glyph encodings, strand gradients, ticks and dotted threads all need the legend or key. |
| First impression | **6** | "Beautiful and unusual" is achieved. "Wait, this is interesting" happens only if the visitor reads the big numerals and connects them to the knot. |
| Information hierarchy | **4** | The most useful reading instruction ("Postings that document similar skills sit together") is 13 px grey under the title. The least useful note (one unconnected posting) has the prime corner. Research disclosures are repeated in four places. |
| Interaction quality | **6** | The hover card, focus dimming, fly-to, filter fading without movement, deep links, Esc and keyboard shortcuts are all solid. Weakened by noisy connections, no reduced motion, and filter toggles that can produce empty states. |
| Discoverability | **4** | Nothing on the page says "click a dot". Search, `/`, zoom and the key are undiscoverable until tried. Labels for most postings appear only past ×3.2 zoom. |
| Data transparency | **9** | Exceptional: evidence-first records, preserved text with highlighted spans, hashes, the audit trail, held records listed, decisions awaiting a person. The −1 is for internal jargon (rev3, atlas v1, Phase-4) and for the New York stratum being under-surfaced. |
| Accessibility | **4** | Contrast failures, `role="img"` around interactive content, no `<h1>`, a 72-stop tab sequence, no `prefers-reduced-motion`. Hit areas (≥ 32 px measured) and focus rings are good. |
| Responsiveness | **4** | 1280–1920 is good. At 820 px there is no legend and the map fills half the stage. At 390 px the notes collide, the knot label is clipped, the control bar takes 22 % of the height, and the record sheet leaves a map strip in which the selected node is not visible. |
| Usefulness | **5** | Useful to someone already curious about BI vs editorial vs GIS roles, or about the research method. Not yet useful to a student asking "what roles exist, what do I learn?" without considerable digging. |
| Memorability | **7** | The tall numerals, petal glyphs and territory names ("the dashboard knot", "the newsroom crown") are memorable. The insight is less memorable than the look. |
| **Overall portfolio readiness** | **6** | Already above most student network projects in craft and rigour. What separates it from exceptional is not more features but sharper guidance, fewer encodings at overview and more meaningful connections. |

---

## 3. Detailed findings

Severity: **CRITICAL** — breaks meaning or access for a substantial group · **HIGH** — materially harms comprehension or trust · **MEDIUM** — noticeable friction · **LOW** — polish.
"Identity risk" = risk that the fix damages the existing visual identity.

### A. First impression and orientation

**F-01 · HIGH · Overview — no visible invitation to interact**
- *What:* nothing on the page signals that the dots are clickable or that zoom reveals more. The only cue ("Click for the evidence") lives inside the hover card, which only appears after the visitor has already hovered.
- *Evidence:* `index.html` has no instruction text; usage is documented only in the key (`atlas.js:708-709`).
- *Why it matters:* the first 10 seconds decide whether a visitor explores or leaves; a poster that looks finished invites looking, not touching.
- *Fix:* one italic line in the existing dek voice under the subtitle, e.g. *"Hover a dot for the job; click it for the evidence. Scroll to look closer."* Or pre-select nothing but add a single pulsing-free "start here" label on the largest BI posting. Prefer the line: zero new UI.
- *Identity risk:* none.

**F-02 · HIGH · Overview — the key reading instruction is buried**
- *What:* "Postings that document similar skills sit together. Nothing is placed by city, employer or family." is the single sentence that makes the map legible. It is set at 15 world-units grey (≈ 11–13 px on screen) under the title.
- *Evidence:* `atlas.js:159-160`; `audit_screenshots/02_overview_1440x900.png`, right column.
- *Fix:* promote it to dek size (21 units, italic, ink), directly under the subtitle. It is more informative than "Budapest & New York · 2026".
- *Identity risk:* low.

**F-03 · MEDIUM · Overview — the most valuable corner goes to the least important fact**
- *What:* the top-left note ("One posting documents no visualization skill: Director of Strategic Communications…") sits where a left-to-right reader starts. It describes one outlier.
- *Evidence:* `atlas.js:177-180`, all overview screenshots.
- *Fix:* remove it from the poster (keep it in the key and the record). The node stays; its isolation speaks for itself on hover.
- *Identity risk:* none; it frees space.

**F-04 · MEDIUM · Overview at 820–1280 px — the lone-posting note is a dangling sentence**
- *What:* in compact mode the note's continuation lines are hidden, leaving "One posting documents no visualization skill:" ending in a colon, followed by nothing.
- *Evidence:* the `.sent` lines are hidden by `#poster.compact .sent{display:none}` (`atlas.css:35`) but the first line is not `.sent` (`atlas.js:178`). See `audit_screenshots/03_overview_1280x800.png`, `04_overview_820_tablet.png`.
- *Fix:* resolved by F-03; otherwise mark the first line `.sent` as well.
- *Identity risk:* none.

**F-05 · MEDIUM · Title block — new generic title, and a dek that dropped the count**
- *What:* "DATA / VISUALIZATION JOBS" is clear but generic. The previous question title created curiosity, and the new one is the same phrase a dashboard would use. The subtitle "Budapest & New York · 2026" replaced the sentence "Forty-seven job postings… joined only by the visualization skills documented for each". The poster therefore no longer says what a dot is or how many there are.
- *Note:* this was your explicit request; I am not recommending a reversal. The trade-off is curiosity and explanation versus plainness. "2026" also implies a year-level survey, while every capture is from November 2026.
- *Fix (keeps your title):* a second dek line, *"47 job postings, joined by the visualization skills each one names."* — one line, computed count. Optionally "· November 2026".
- *Identity risk:* none.

### B. Composition

**F-06 · MEDIUM · Overview — dead band and unbalanced mass at laptop sizes**
- *What:* at 1440 × 900, the network's lowest glyph is around y = 650, and the about/legend band starts around y = 750. The band is reserved by `band()` = 66 px (`atlas.js:202`), but the network also ends well above it because the world frame is 1920 × 1080 and the silhouette occupies its upper 85 %. The visual mass sits bottom-left (the knot) and upper-centre (the crown), with a sparse middle of long strands.
- *Evidence:* `audit_screenshots/02_overview_1440x900.png`.
- *Fix:* fit the composition to the node bounding box rather than the full world frame (nodes span x 62–1667, y 60–1032), and let the legend band overlap empty paper. No node moves; only the view transform changes.
- *Identity risk:* low.

**F-07 · HIGH · Tablet and phone — composition collapses**
- *What:*
  - **820 / 768 px:** the map uses ≈ 55 % of the stage height. There is no legend and no sample note (both gated on `innerWidth >= 1150`, `atlas.js:236-238`).
  - **390 px:** the map is ≈ 330 px wide. The poster notes, scaled up to keep 12 px, overlap each other and the title ("visualization skill:" over "THE NEWSROOM CROWN"; "DOTTED THREADS" over strands). "DASHBOARD KNOT" is clipped at the left edge. The control bar takes 190 of 844 px.
- *Evidence:* `04_overview_820_tablet.png`, `05_overview_390_phone_iframe.png`.
- *Why it matters:* portfolio reviewers often open links on a phone first.
- *Fix:* below 900 px, hide the territory notes (their names stay as labels at zoom) and set the title above the map as HTML rather than inside the world. Fit the network to the node box. Collapse the filters behind one "Filters" button so the bar is one row (search + Filters + Key).
- *Identity risk:* medium (the poster becomes stacked on phones), but the desktop composition is untouched.

**F-08 · MEDIUM · Record open — the panel slices the title**
- *What:* with a record open, the 460 px panel covers the right third. The title shows as a fragment ("VISU") at its left edge, and the right half of the spatial arm is hidden.
- *Evidence:* `07_record_nyt_borderline_1440.png`, `08_skill_gis_1440.png`.
- *Fix:* the title already fades with zoom (`atlas.js:226-228`); also fade it to 0 when a record is open. Keyboard and search selection already fly to the node, but a mouse click does not (`select(n.id,{fly:false})`, `atlas.js:425`). Consider a gentle re-centre to the visible area on click too.
- *Identity risk:* none.

### C. Typography

**F-09 · HIGH · All vermilion small text — fails WCAG AA**
- *What:* vermilion `#E2431B` on paper is **3.21:1** (3.43:1 on the bar). It is used at 11–13.5 px for:
  - territory labels;
  - note headings;
  - control-group headings (CITY, INCLUSION…);
  - record eyebrows;
  - search result kinds.

  White on the vermilion "Core inclusion" badge (13 px) is **4.16:1**.
- *Evidence:* measured on the live page; `atlas.css:45, 85, 68, 103`; `atlas.js:161`.
- *Fix:* a darker text-only vermilion (≈ `#B8310F` reaches ~4.6:1 on paper) for small caps. Keep `#E2431B` for marks and large type. The badge needs ≥ 14 px bold or the darker vermilion.
- *Identity risk:* low (same hue, slightly deeper).

**F-10 · MEDIUM · Overview — too many typographic treatments competing**
- *What:* counted on the 1440 overview:
  1. Six Caps title;
  2. Six Caps numerals;
  3. italic skill names;
  4. vermilion spaced caps (territories);
  5. vermilion spaced caps (note headings);
  6. italic 15 px sentences;
  7. roman 14 px sentences;
  8. italic 21 px dek;
  9. grey roman method lines;
  10. 13 px roman legend with bold;
  11. 13 px about text;
  12. bar small caps plus roman button text.

  Territory names and note headings use the same style but differ in behaviour (labels vs notes).
- *Fix:* collapse to four roles: **display** (Six Caps), **figure + name** (numeral + italic), **editorial note** (one italic size), **interface** (roman 13 px, small caps for group names only). Drop the separate grey method style by merging it into the dek (F-02).
- *Identity risk:* low.

**F-11 · LOW · Labels — inconsistent data casing and truncation**
- *What:*
  - "PEOPLE DATA & STRATEGY ANALYST" renders in all caps because the title is stored that way. It reads as a territory label.
  - Truncation at 42 characters produces pairs like "Junior Data Analytics & Automation Specia…" stacked against "Data Analytics & Automation Specialist" with ambiguous ownership.
  - The search placeholder is cut ("Find a posting, employer c") at 1280 px, because `#q` is 165 px wide (`atlas.css:58`).
- *Fix:* title-case display of all-caps titles (display only, not data); truncate at word boundaries; shorten the placeholder to "Search jobs or skills".
- *Identity risk:* none.

### D. Colour and encoding

**F-12 · CRITICAL · Posting glyph — seven encodings on a 14–17 px mark**
- *What:* each posting encodes:
  1. core/related (deep vs pale fill);
  2. number of skills (petal count);
  3. direction to each skill (petal orientation);
  4. evidence type per skill (solid vs hatched petal);
  5. verification (solid vs broken rim);
  6. Budapest (ink core dot);
  7. NYC agency (ink ring core).

  Measured glyph diameter at overview is 14 px at 1280 × 585 and ≈ 17 px at 1440 × 900. Hatching (a 3.2-unit pattern), the dashed rim and the agency ring (≥ 1.6 units) are physically below legibility at that size. Petal orientation, the cleverest encoding, cannot be perceived until about ×2.5.
- *Evidence:* `atlas.js:105-125`; `02_overview_1440x900.png` vs `tests/screenshots/2_zoomed_dashboard_cluster_1440x900.jpg`.
- *Why it matters:* complexity must earn its place. At overview, five of the seven encodings cost legend text without delivering information.
- *Fix (semantic zoom, not removal):*
  - At overview, draw postings as solid deep or pale discs, with **one** city mark (see F-14).
  - Reveal petals, hatching and rims from about ×1.8, where they become legible.
  - Shorten the legend to match what is visible.
- *Identity risk:* medium — the petals are part of the signature, but they would still be there wherever they can be read. This is the highest-value change in the audit.

**F-13 · HIGH · Core vs Related — the pale tint is too weak**
- *What:* pale `#F0A386` vs paper is **1.58:1** (WCAG 1.4.11 asks 3:1 for meaningful graphics). Core vs related is **2.04:1**. Half of the drawn postings (24 of 47) are pale, so the RELATED half of the sample reads as background.
- *Fix:* a tint alone cannot fix this while staying "pale": even `#EB8A66` reaches only 1.94:1 on paper. Let the **outline** carry the contrast. Keep the pale fill, but draw RELATED with a full-strength vermilion rim (vermilion vs paper is 3.21:1, which passes 3:1 for graphics). Better still, use RELATED = vermilion outline with paper fill: a "hollow vs solid" distinction reads at any size and in greyscale.
- *Identity risk:* low.

**F-14 · HIGH · City — Budapest is identified by a 2–4 px dot, and its identity is fused with "lower confidence"**
- *What:* the only city cue is an ink dot (`r*.26`). Every Budapest posting also has hatched petals (all recorded evidence) and, for 8 of 9, a broken rim (not verified open). Visually, "Budapest" equals "weaker evidence" equals "uncertain". That is technically accurate about documentation, but it is the only way the city is shown. A visitor comparing cities sees a difference in *certainty texture*, not in *where*.
- *Evidence:* data: Budapest verification 6 `served_unconfirmed`, 2 `prior_phase`, 1 `verified_open`; source kind: 9/9 recorded. `atlas.js:122-123`.
- *Fix:* one strong, simple city mark visible at overview, such as an ink outer ring for Budapest postings, leaving the core free. Keep evidence texture for zoom (F-12).
- *Identity risk:* low.

**F-15 · MEDIUM · Strands — gradient and taper are unexplained decoration**
- *What:* every full-text strand is split into four segments of decreasing width and coloured with a vermilion → brown → slate gradient from posting to skill. This creates 180 gradient definitions (`atlas.js:82-96`). The legend says only "tapered strand". The gradient direction is never explained, and a visitor cannot use it to tell which end is the job.
- *Fix:* keep the taper, which is beautiful and quietly indicates direction. Drop the gradient to a single warm ink per evidence type, or explain it in one phrase in the key ("thick at the job, thin at the skill").
- *Identity risk:* low to medium (the gradient contributes warmth; test before removing).

**F-16 · MEDIUM · Skill node — tick rings duplicate the tall numeral**
- *What:* each skill node carries one tick per citing posting (`atlas.js:133-137`), and the tall numeral states the same count. At overview the ticks render as a fuzzy "gear". Most skill nodes are unlabelled, so they read as anonymous cogs.
- *Fix:* remove the ticks or show them only from ×2.5. Use the saved attention for labelling more skills (F-17).
- *Identity risk:* low.

**F-17 · HIGH · Overview — 18 of 25 skills are anonymous**
- *What:* at overview, only skills with ≥ 7 postings are labelled (≥ 8 on smaller screens; `atlas.js:320`). On the 1440 overview that is 6 labels; on 1280, 5. The crown, the most distinctive region, shows a cluster of unlabelled white dots. Figma, Illustrator, D3, Svelte, News graphics and Datawrapper are exactly the skills that make the newsroom region *mean* something.
- *Fix:*
  - Label all skills ≥ 4 at overview in a quieter style (italic name only, no numeral below 7).
  - Accept some loss of territory names to make room: skills are content, territory names are commentary.
  - The collision engine already handles priority.
- *Identity risk:* low; arguably improves the poster.

**F-18 · MEDIUM · Bundled routes imply paths that are not data**
- *What:* force-directed edge bundling (`build/fdeb.cjs`) pulls strands into shared highways, for example between the knot and GIS. Bundles pass very close to unrelated posting glyphs along the spatial arm, so a viewer can read "these jobs sit on that path". The key says "bundled for legibility" (`atlas.js:689`), but the overview gives no hint.
- *Fix:* none needed to the geometry. On hover, the existing focus mode already dims non-incident strands, which is the right antidote. Add the phrase "lines are bundled; only their ends mean anything" to the legend line.
- *Identity risk:* none.

### E. Information hierarchy and copy

**F-19 · HIGH · Research disclosures repeated in four places, in insider language**
- *What:* "model-assisted / not validated" appears in:
  - the about note;
  - the status line;
  - every record ("A research proposal: classified with model assistance…");
  - the key.

  "Provisional inclusions", "held", "strict Option A", "rev3", "atlas v1", "Phase-4", "RELATED/IVD" and "the v3 audit" appear in visitor-facing text (`atlas.js:496, 517, 553-554, 695, 726`).
- *Why it matters:* repetition makes the caveat wallpaper; jargon makes it unreadable. Trust comes from one clear statement plus verifiable records.
- *Fix:*
  - One plain sentence in the about note: *"A curated research sample, not a count of all jobs. Classifications are model-assisted and not yet checked by a person."*
  - Records keep a single badge, "Not yet human-checked", in place of the repeated paragraph.
  - Version history moves into the collapsed "Provenance and method", relabelled in plain words: "Earlier classification", "Changed during the November audit".
- *Identity risk:* none.

**F-20 · MEDIUM · "Dotted threads" is a legend entry disguised as a territory**
- *What:* the other three territory names describe *places* (knot, crown, arm). "Dotted threads" describes an *encoding* and has a note explaining recorded evidence. It mixes editorial geography with legend.
- *Fix:* move its content into the legend line for links. If kept, rename it to a place, e.g. "the recorded fringe".
- *Identity risk:* none.

**F-21 · MEDIUM · The spatial-arm note lacks its base rate**
- *What:* "13 of 18 postings documenting GIS, maps or spatial analysis are NYC agencies". That is 72 %, against agencies being 55 % of the whole sample (26/47) and 68 % of New York. The note implies a strong association that is mostly a property of the sample.
- *Fix:* add the base rate: *"…are NYC agencies — agencies are 26 of the 47 postings."* The same pattern of "share among X vs share overall" applies to the knot note: 21 of 26 agencies are in the knot.
- *Identity risk:* none.

### F. Interaction

**F-22 · HIGH · Record — "Connected roles" is near-total and uninformative**
- *What:* "connected" means sharing ≥ 1 skill. The median posting has **32 connections** (min 11, max 43, of 46). 30 postings have 30 or more. For a Budapest BI record the list reads "Connected roles · 32 — Postings that document at least one of the same skills, most shared first" (observed for `BUD-P4-03`).
- *Fix:*
  - Rename the section "Most similar roles".
  - Show the top 3–5 by *shared-skill overlap weighted by rarity*, so sharing Svelte counts for more than sharing Power BI (e.g. Σ 1/log(df) over shared skills).
  - Put the shared rare skill in the line: "shares *Svelte* and *News graphics*".
  - Drop "Show all 32".

  This turns the section into the answer to "why is this job connected to that one?".
- *Identity risk:* none (panel only).

**F-23 · MEDIUM · Hover focus also brightens neighbours of neighbours — too broad for hub postings**
- *What:* hovering a posting lights its skills (`on`) and keeps **every posting sharing any skill** at 62 % (`near`, `atlas.js:281`, `atlas.css:32`). For a Power BI posting that is ~30 postings, so the "focus" barely changes the picture.
- *Fix:* `near` only for the top 5 most-similar roles (same metric as F-22), or only via rare skills.
- *Identity risk:* none.

**F-24 · MEDIUM · Filters — toggles allow empty or contradictory states; family codes are opaque**
- *What:*
  - "City" is a radio control, while "Inclusion" and "Family" are multi-toggles, but all three look identical (underline).
  - Turning off both Core and Related, or all four families, yields an empty map with "no family selected" (`atlas.js:266`).
  - Families are shown as BIR / DAI / EDV / IVD, with full names only in hover `title`s, which are invisible on touch.
  - Family is not encoded anywhere on the map. Filtering is the only way to see it, and the layout deliberately ignores family (key, `atlas.js:691`).
- *Fix:*
  - Spell the families out in short words: *Dashboards · Analysis · Editorial · Interactive*.
  - Make family a single-select with "All" (like City); it is a lens, not a set to build.
  - Make Inclusion a 3-state single-select (All / Core / Related).
- *Identity risk:* low (the bar gets wider; see F-26).

**F-25 · LOW · "Size: Documented" adds risk and little value**
- *What:* it rescales postings by skill count, which the README itself warns is "documentation completeness, not demand". It mostly re-proves that NYT preserved-text postings list more skills.
- *Fix:* remove it from the bar. The skill count is in the hover card and the record.
- *Identity risk:* none.

**F-26 · MEDIUM · Control bar — order and weight**
- *What:* the order is Search · City · Inclusion · Family · Size · Key · Reset, with five vermilion group headings. City is the most consequential comparison and is placed correctly, but the bar has the same visual weight as the poster notes and wraps to four rows on phones. The status line (`47 of 47 postings shown`) is hidden below 1600 px (`atlas.css:59`), so laptop users get no subset count until the context strip appears.
- *Fix:* remove Size (F-25). Merge Key and Reset visually as quiet text buttons. On phones, put filters behind one button (F-07).
- *Identity risk:* low.

**F-27 · LOW · Clicking a posting does not frame it; keyboard and search do**
- *What:* `click → select(id,{fly:false})` only nudges the node into view (`atlas.js:425, 443-447`), while search and Enter fly to ×2.4. The same action through two inputs gives two different results.
- *Fix:* use a light fly (×1.6, only if the node's neighbourhood is off-screen or under the panel).
- *Identity risk:* none.

**F-28 · LOW · Search covers only the 25 visualization skills**
- *What:* "python" returns "Nothing among the 47 postings, 25 skills or 11 held records matches", though several records list Python in their recorded skills. The message is honest; the expectation gap remains.
- *Fix:* add "(only visualization skills are mapped)" to the no-result message.
- *Identity risk:* none.

### G. Record panel

**F-29 · MEDIUM · "Why it is here" states the same thing three times**
- *What:* there are only two lead sentences ("Visualization is central to this job." / "Making visualizations is one of this job's duties."). These are followed by the reviewer's rule, which usually paraphrases the quote, and then by the quote itself. For `BUD-P4-01` the phrase "producing charts and interactive visualizations" appears twice in three lines.
- *Fix:*
  - Fold the lead into the eyebrow: "CORE · visualization is central".
  - Show the quote as the hero.
  - Keep the rule sentence only when it adds information the quote does not (e.g. "title names graphics", "two duties").
- *Identity risk:* none.

**F-30 · LOW · Unbalanced quotation marks in the reason line**
- *What:* `cap(R.review_rule.replace(/^'|'$/g, ""))` (`atlas.js:496`) strips a trailing `'` that closes an *inner* quotation. For example, `BUD-P4-01` renders "…; 'responsible for producing charts and interactive visualizations." with the closing mark missing.
- *Fix:* strip only when the string both starts and ends with a quote.
- *Identity risk:* none.

**F-31 · MEDIUM · Panel takes over the phone, and the map strip shows nothing**
- *What:* at 390 px the sheet is 62 vh and the control bar sits underneath it, leaving ≈ 130 px of map in which the selected node is not visible. The status badges are cut by the bar.
- *Evidence:* `06_record_390_phone_iframe.png`.
- *Fix:* on phones, hide the control bar while a record is open, and fly the node into the visible strip (`visibleArea()` already supports this).
- *Identity risk:* none.

### H. Accessibility and technical quality

**F-32 · HIGH · `role="img"` wraps 72 interactive buttons**
- *What:* `<svg id="map" role="img">` (`index.html:12`). Under ARIA, the children of `img` are presentational, so assistive technology may present the whole map as one picture and drop the 72 `role="button"` nodes with their (good) aria-labels. Behaviour varies by browser and screen reader; **not tested with a screen reader**.
- *Fix:* change the SVG to `role="group"` (or `application` with a description), keeping the `aria-label`. Optionally provide an HTML list alternative (the search index already contains it).
- *Identity risk:* none.

**F-33 · MEDIUM · Keyboard — 72 tab stops in degree order before search**
- *What:* measured: `#q` is tab stop 73. Nodes are sorted by degree (`atlas.js:139`), so focus jumps across the map unpredictably. `/` to search exists but is documented only inside the key.
- *Fix:*
  - Move `#bar` before `#stage` in the DOM (visual position unchanged), or add a "Skip to search" link.
  - Use a roving tabindex for the map (one tab stop, arrow keys between nodes in spatial order).
- *Identity risk:* none.

**F-34 · MEDIUM · No `prefers-reduced-motion`**
- *What:* fly-to (750 ms), reset (700 ms), locator jumps and CSS opacity transitions have no reduced-motion branch. Measured: no `prefers-reduced-motion` rule exists.
- *Fix:* set transition durations to 0 under the media query.
- *Identity risk:* none.

**F-35 · LOW · No `<h1>`; the page title exists only as SVG text**
- *Fix:* add a visually hidden `<h1>Data Visualization Jobs — Budapest & New York</h1>`.
- *Identity risk:* none.

**F-36 · LOW · Remaining native `title` tooltips outside the map**
- *What:* family buttons (`atlas.js:639`), the "Documented" button (`index.html:67`), skill chips (`atlas.js:476`) and highlighted `<mark>`s in the full text (`atlas.js:574`) still produce native tooltips. They are not on the map, but they are the same kind of grey box you asked to remove there, and they do not exist for touch or keyboard users.
- *Fix:* resolved by spelling out families (F-24) and moving chip info into visible text.
- *Identity risk:* none.

**Verified as good (no action):**
- No console errors.
- Zero SVG `<title>` and zero `title` attributes inside the map.
- Hit areas ≥ 32 px at overview (3 overlapping pairs in the dense knot, acceptable).
- Sync render ≈ 6.7 ms per zoom step.
- Filter application 22 ms.
- 2,382 SVG elements: fine.
- Filters never move a node.
- Deep links work, and the fly-to lands the node clear of the panel (measured: node at x = 380 vs panel at x = 806).

---

## 4. Remove · Reduce · Preserve · Improve

**REMOVE**
- The **top-left "one posting documents no visualization skill" note** (F-03/F-04). It stays in the key and the record.
- The **"Size: Uniform / Documented"** control (F-25).
- The **skill tick-rings at overview** (F-16). Keep them, if at all, from ×2.5.
- **Version jargon in visitor text**: "rev3", "atlas v1", "Phase-4", "RELATED/IVD", "strict Option A", "provisional inclusions" (F-19). Keep them in the collapsed provenance, translated.
- The **repeated per-record paragraph** "A research proposal: classified with model assistance…" → a badge (F-19).
- **"Show all N" connected roles** (F-22).

**REDUCE**
- **Posting glyph at overview**: from seven encodings to two (level and city), with the rest by zoom (F-12).
- **Legend**: from four dense entries to three plain ones that match what is visible at overview:
  1. *"Dot = a job (deep: visualization is the job · pale: one of its duties)"*
  2. *"Ringed dot = Budapest"*
  3. *"Tall number = how many jobs name that skill"*
- **About note**: from two sentences of jargon to one plain sentence (F-19).
- **Typographic treatments**: from ~12 to four roles (F-10).
- **Hover "near" set**: from every skill-sharer to the top-5 similar roles (F-23).
- **Control bar weight** and phone footprint (F-26, F-07).

**PRESERVE (do not touch)**
- The **paper, grain and vermilion palette**: the project's identity.
- **Six Caps numerals beside italic skill names**: the best single typographic idea here, and the carrier of the main insight.
- **The deterministic, similarity-based layout and its silhouette**, with filters that fade rather than move.
- **Territory names** "the dashboard knot", "the newsroom crown", "the spatial arm": editorial geography with real meaning.
- The **filter context strip**, especially the Budapest warning (*"Fewer or weaker links reflect documentation, not what employers ask for"*): the best piece of interpretive copy on the site.
- The **evidence-first record**: large quotation, the recorded-vs-quoted distinction, the full text with highlighted spans, provenance, hashes.
- The **skill card** with the big numeral and the full-text vs recorded split.
- **Deep links, Esc, `+`/`−`/`0`, `/`**, and the collision-checked, ≥ 12 px label engine.
- The **"Decisions awaiting a person"** and **held records** in the key: rare research honesty.

**IMPROVE**
- Overview **skill labelling** (F-17).
- **Core/Related contrast** and the **city mark** (F-13, F-14).
- **Connected roles → Most similar roles** with the shared rare skills named (F-22).
- **Family filter** in words, single-select (F-24).
- **Reading instruction** promoted under the title, plus one interaction hint (F-01, F-02).
- **Spatial-arm note** with its base rate (F-21).
- **Small screens**: title as HTML, notes off, filters collapsed (F-07, F-31).
- **Accessibility**: contrast, role, tab order, reduced motion, h1 (F-09, F-32–F-35).

---

## 5. User journeys (expert walkthroughs, not user testing)

### User 1 — curious first-time visitor: *"What is this showing me?"*
- **First action:** reads the title, then the big numerals; hovers an orange dot.
- **Works:** "29 Dashboard development, 26 Power BI" is immediately legible. The hover card names a real job and employer, which makes the dots concrete.
- **Confusion:**
  - what the white geared circles are (most unlabelled);
  - why two shades of orange;
  - what petals, hatching and dotted lines mean;
  - "provisional inclusions · 11 held".
- **Unnecessary steps:** reading a four-part legend to decode a 15 px glyph.
- **Abandon point:** about 30 s, after one or two hovers, if nothing reveals more than a card.
- **Learns:** "lots of these jobs are dashboard/BI jobs."
- **Expected but missing:** a one-line "what is a dot / what to do".
- **Targeted improvements:** F-01 + F-02 (two lines of copy); F-17 (name the skills).

### User 2 — aspiring dataviz student: *"What kinds of roles exist, and what skills connect them?"*
- **First action:** clicks the family filter codes, or searches "data visualization".
- **Works:** the three territories correspond to real role types (BI, newsroom graphics, GIS/planning). Search lists "Graphics visualization designer", "Data Visualization Analyst" and others. The skill cards list the jobs naming each skill.
- **Confusion:** BIR / DAI / EDV / IVD are unreadable. Families are not visible on the map. "Connected roles · 32" tells them nothing about *which* roles are like this one.
- **Abandon point:** after the first record, when the connections list turns out to be nearly the whole sample.
- **Learns:** BI tools dominate; the NYT roles use a different, richer toolkit.
- **Expected but missing:** "what separates a BI dashboard role from a newsroom graphics role?" There is no view that contrasts the two toolkits.
- **Targeted improvements:** F-22 (most-similar roles via rare shared skills); F-24 (families in words).

### User 3 — designer without programming: *"Are there visualization roles that use design and storytelling more than coding?"*
- **First action:** searches "design", "storytelling" or "Illustrator".
- **Works:** the "Adobe Illustrator" and "Data storytelling" skill cards list their postings, and the evidence is solid.
- **Finding the answer requires manual cross-checking:** the data does support it. **5 postings** document design or storytelling skills with **no** coding skill:
  - Associate, Data Visualization Lead at BlackRock, Budapest (Datawrapper, Flourish, info design);
  - Data Visualization Lead, NYC Dept of Health;
  - Data Scientist, NYC DOT;
  - Economic Development & Regional Planner, City Planning (Illustrator + GIS);
  - Data Visualization Analyst II, Bronx DA.

  Discovering this means opening several skill cards and comparing their lists by hand.
- **Abandon point:** after two or three skill cards.
- **Learns:** that design tools appear mostly in the NYT crown, which also asks for code.
- **Expected but missing:** a way to see "jobs with X but not Y".
- **Targeted improvement:** in a skill card, sort and mark postings by whether they also name a coding skill. Lighter still: make the skill-card list show each job's other skills inline. Either way, no new filter UI.

### User 4 — research-oriented visitor: *"Why was this position included, and can I verify it?"*
- **First action:** clicks a posting.
- **Works:** this is the site's best journey.
  - The evidence quote comes first.
  - "Quoted from the job description preserved at capture" vs "Recorded by hand… a note, not a quotation" is exemplary.
  - "See it in the full description" jumps to the highlighted span.
  - The original link, hash and capture time are present.
  - For the NYT "Journalist, Graphics Intensive" record, the borderline box states plainly that the only evidence is a programme question.
- **Confusion:** "rev3", "atlas v1", "v3 audit", "Phase-4", "RELATED/IVD". The model-assisted caveat is repeated on every record instead of explained once.
- **Abandon point:** none likely; this user is well served.
- **Learns:** exactly why the job is in, and how certain that is.
- **Expected but missing:** a one-line definition of the inclusion rule *at the top* of the record (it sits in collapsed provenance).
- **Targeted improvements:** F-19 (translate the jargon); move the one-line rule next to the CORE/RELATED badge.

### User 5 — Budapest-based visitor: *"What do the Budapest postings show, and how do they compare with New York?"*
- **First action:** clicks "Budapest".
- **Works:** the context strip is excellent: *"9 of 47 postings shown… 0 from preserved full text… Fewer or weaker links reflect documentation, not what employers ask for."* Skill figures switch to "7 of 26". Nothing moves.
- **Confusion:**
  - In the "Both" view, Budapest postings cannot be picked out (a 2–4 px ink dot, F-14).
  - Comparison means toggling between two states, but the New York state is dominated by city agencies and the NYT. The interface does not say that in the New York context strip: it mentions preserved descriptions, not the agency/NYT composition.
- **Learns:** that the 9 Budapest postings are almost all BI roles (7 of 9 BIR; Power BI in 7 of 9), plus one editorial and one front-end role, and that this cannot be read as a market difference.
- **Expected but missing:** "how many Budapest postings were *looked at*?", and which sources were used. The provenance records the channel per posting (The Muse, Workable, Lever…), but there is no summary.
- **Targeted improvements:**
  - F-14 (visible city mark).
  - In the New York context strip, add *"26 of the 38 are NYC city-agency jobs; 8 of the 12 others are at The New York Times."*

---

## 6. Information and research integrity

**Factual integrity: no data errors found.**
- Every figure shown is computed (`ST`, `atlas.js:39-54`).
- Displayed counts match the data: 47 / 23 core / 24 related / 11 held / 25 skills / 180 links (137 full text, 43 recorded).
- Classifications and evidence quotes render as stored.
- The only text defect is F-30 (a dropped closing quote, a display artefact).

**Misleading implications — design, not data:**
1. **"New York" is not the New York market.**
   - 26 of 38 are city agencies (via the NYC open-data jobs feed). 8 of the 12 private postings are NYT.
   - The territories inherit this: the "spatial arm" is agencies and the "crown" is the NYT.
   - Without saying so prominently, the city comparison silently becomes "BI consultancies in Budapest vs NYC government and one newspaper in New York".
   - **Highest-priority integrity fix:** one sentence in the New York context strip and in the about note.
2. **Budapest's BI-heaviness may reflect how it was found.** All 9 were found through recorded skill lists on job boards and ATS mirrors. The interface says documentation differs (good), but not how the Budapest postings were searched for. If the Phase-4 search terms leaned toward BI tools, the knot partly reflects the search terms. *I could not verify the search strategy from the interface.* State it, or link to it, in the key.
3. **Tall numerals read as demand.** "29 Dashboard development" is the most memorable thing on the page, and most visitors will read it as "29 jobs want dashboards". That is true *within this sample*. The legend says "postings documenting it", which is accurate, and the "not demand" caveat appears only in the skill card. Keep the numerals, but write the about line as "in this sample of 47".
4. **Base-rate-free territory notes** (F-21).
5. **Petal count reads as job complexity or seniority.** It reflects documentation (preserved full text lists more). Size-by-documented (F-25) amplifies this.
6. **Bundled routes** can imply paths through unrelated jobs (F-18).
7. **The title** "Data Visualization Jobs" plus "2026" can imply coverage of the field over a year. In fact this is a November 2026 snapshot under a strict definition that **excludes** most product-design and many analyst roles (11 held, including all product designers). The dek line in F-05 fixes this cheaply.

**Is the evidentiary status conveyed?**

| Fact | Conveyed? | Where it lives |
|---|---|---|
| Curated sample, not a census | Yes | about note, key, skill cards, context strip |
| Strict inclusion definition | Partly | collapsed provenance and key; never in plain words near the map |
| CORE vs RELATED | Yes | record lead sentence, legend. Plain-word definitions are good |
| Model-assisted, not human-validated | Yes, *over*-conveyed | four places, as boilerplate |
| Different evidence depth per city | Yes, well | context strip, key, dotted links |
| Open at capture ≠ open today | Yes | badge "Verified open at capture" and key ("no posting has been re-checked as open since capture") |

---

## 7. Priority roadmap

| # | Change | Findings | Complexity | Depends on |
|---|---|---|---|---|
| **P0 — fix immediately** |||||
| P0.1 | Contrast: darker vermilion for small text; badge text | F-09 | low | — |
| P0.2 | SVG `role="img"` → `group`; add hidden `<h1>`; skip-to-search / DOM order | F-32, F-35, F-33 | low | — |
| P0.3 | `prefers-reduced-motion` | F-34 | low | — |
| P0.4 | Remove the lone-posting note (fixes the dangling colon too) | F-03, F-04 | low | — |
| P0.5 | Base rates in territory notes; NYC composition sentence in the context strip and about note | F-21, §6.1 | low | — |
| P0.6 | Unbalanced-quote fix; title-casing all-caps titles; placeholder | F-30, F-11 | low | — |
| **P1 — high-value simplification** |||||
| P1.1 | Overview glyph = level + city only; petals, hatching and rim from ~×1.8 | F-12, F-14 | medium | legend rewrite (P1.3) |
| P1.2 | Stronger RELATED tint; visible Budapest ring | F-13, F-14 | low | P1.1 |
| P1.3 | Plain three-line legend + one interaction hint + promoted reading instruction | F-01, F-02, F-05 | low | P1.1 |
| P1.4 | "Most similar roles" via rarity-weighted shared skills; narrower hover "near" | F-22, F-23 | medium | — |
| P1.5 | Label all skills ≥ 4 at overview; drop overview tick-rings | F-17, F-16 | low–medium | — |
| P1.6 | Plain-language research copy; one badge replaces the repeated paragraph; jargon into provenance | F-19, F-29 | low | — |
| P1.7 | Families in words, single-select; Inclusion 3-state; remove Size | F-24, F-25, F-26 | low–medium | — |
| **P2 — editorial refinement** |||||
| P2.1 | Fit view to the node bounding box; rebalance the dead band | F-06 | low | — |
| P2.2 | Typographic roles reduced to four | F-10 | medium | P1.3 |
| P2.3 | "Dotted threads" → legend, or a place name | F-20 | low | P1.3 |
| P2.4 | Fade the title when a record is open; light fly on click | F-08, F-27 | low | — |
| P2.5 | Strand gradient simplified or explained | F-15, F-18 | low | — |
| P2.6 | Phone: HTML title above the map, notes off, filters collapsed, bar hidden under a record | F-07, F-31 | medium–high | P1.7 |
| **P3 — optional** |||||
| P3.1 | Skill card shows each job's other skills inline (answers "design without code") | Journey 3 | medium | — |
| P3.2 | Roving-tabindex keyboard model for the map | F-33 | medium | P0.2 |
| P3.3 | A short collection-method note per city (sources, search terms) in the key | §6.2 | low (copy), but needs research input | your research notes |
| P3.4 | Accessible list alternative of all postings | F-32 | medium | — |

---

## 8. The ideal final experience (same site, same identity)

**Arrival (0–3 s).**
- The paper, the condensed title and the silhouette: unchanged.
- At overview the dots are simple, deep or pale, and Budapest's are visibly ringed.
- The eye lands on the knot and its three tall numerals, then sees the crown with *Illustrator, D3, Svelte, News graphics* named in quiet italics, and the arm with *GIS, Maps, Spatial analysis*.

**Ten seconds.**
- Under the title, two short lines: *"47 job postings, joined by the visualization skills each one names. Jobs that name similar skills sit together."* and *"Hover a dot; click it for the evidence."*
- The legend has three entries. There are no codes.
- The visitor already knows: most of this work is dashboards, newsroom graphics is its own world, maps are a third.

**Thirty seconds.** A hover on a crown dot lights its skills and its handful of genuinely similar jobs; the rest of the map recedes.

**Two minutes.**
- A click shows the job, the sentence from the posting that proves it makes visualizations, the skills as chips, and *"Most similar: Graphics/Multimedia Editor, News — shares Svelte, News graphics"*.
- Zooming in makes the petals appear exactly when they become readable. That rewards a closer look with *how* the job is documented, while the overview stays clean.
- Clicking "Budapest" leaves nine ringed dots in the knot. A strip explains why the comparison is about documentation, not markets, and the New York strip says plainly that it is mostly city government and one newspaper.

**Deep exploration.**
- The research visitor opens provenance and finds the full preserved text with the evidence highlighted, the hash, and a plain-language account of how the classification changed and that no person has signed it off yet.
- The key lists the decisions awaiting a person.

The site would be no busier than today. It would be *quieter* at overview and *richer* where the visitor asks for detail.

---

## 9. Top 10 changes for one focused session

1. **Overview glyph simplification** (level + city only; petals from ~×1.8) — F-12. *Largest comprehension gain; removes most of the legend's burden; the signature petals remain where they can be read.*
2. **Visible city mark and stronger RELATED tint** — F-13, F-14. *Makes the two comparisons the site is built on (city, core/related) perceptible without a legend; low risk.*
3. **Plain three-line legend, promoted reading instruction, one interaction hint** — F-01, F-02, F-05. *Copy-only; fixes the "what am I looking at / what do I do" gap.*
4. **"Most similar roles" by rarity-weighted shared skills, and a narrower hover neighbourhood** — F-22, F-23. *Turns the network's connections from noise into an answer; small, self-contained code.*
5. **Label all skills ≥ 4 at overview; drop overview tick-rings** — F-16, F-17. *The crown and arm become self-explanatory; uses the existing collision engine.*
6. **New York composition and base rates in the notes and context strip** — F-21, §6.1. *The single most important integrity correction; copy plus two computed figures.*
7. **Plain-language research copy; one "not yet human-checked" badge** — F-19, F-29. *Raises trust by lowering noise; no data change.*
8. **Families in words, single-select; remove Size** — F-24, F-25. *Removes four opaque codes and one misleading control; the bar gets simpler.*
9. **Contrast, `role`, `<h1>`, skip-to-search and reduced motion** — F-09, F-32–F-35. *Mostly one-line fixes that clear the genuine accessibility defects.*
10. **Remove the lone-posting note; fit the view to the node box** — F-03, F-04, F-06. *Recovers the top-left corner and the dead band for the content that matters, without moving any node.*

**Why these ten.** Each is low or medium complexity and touches only `atlas.js`, `atlas.css` or `index.html`; none changes data, classifications or positions. Together they address the three root problems of §1:
- the overview over-encodes (1, 2, 5);
- the page under-explains (3, 6, 7, 8);
- the connections under-inform (4).

The rest makes the existing quality reach every visitor (9, 10). Phone layout (P2.6) is deliberately not in the ten: it is the largest change, and it benefits from P1 being settled first.
