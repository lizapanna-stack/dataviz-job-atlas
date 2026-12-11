# Research QA v3 — classification audit

**Status: model-assisted review. Nothing here is a human decision.** The source package records no
`human_final_decision` for any posting. Every inclusion, hold and family is a proposal waiting for a person.

## Rule applied

Strict Option A: a posting is eligible only if a duty statement shows the job producing a visualization (chart, map, dashboard, graphic, data visualization or a visual artefact built from data). The deliverable of the duty must be the visual artefact itself. Using a visualization tool, a requirement or familiarity, consuming dashboards, or a duty whose deliverable is something else (narratives, analyses, UI patterns) is not enough: such cases are HOLD.

## Changes against atlas v1 (and the earlier research layers)

| Record | rev3 | focus review | atlas v1 | **v3** |
|---|---|---|---|---|
| BUD-P4-08 — Lead Product Designer | RELATED | — | RELATED/IVD | **HOLD** (yes) |
| GH:thenewyorktimes:4739489005 — Analyst, Measurement & Insights | CORE | PROVISIONAL_RELATED | RELATED/DAI | **HOLD** (yes) |
| SOC:810408:external — Data and Civic Innovation Analyst | RELATED | PROVISIONAL_RELATED | RELATED/DAI | **RELATED/DAI** (evidence corrected) |

### BUD-P4-08: RELATED/IVD → HOLD

The only evidence is a hand-recorded, truncated excerpt ('Design patterns that accommodate … large-scale data visualization'); the verbatim page was not preserved. The duty designs product UI patterns that accommodate visualization. It does not show the designer producing visualizations, and the chart libraries appear only as 'you might also have'. The Phase-4 record already flagged it for human review (product-UX flavour), and the rev3 decision sheet left it pending. Treated like NYC-P4-05 and BUD-P4-H1, the other product-design records whose duties cannot be read in full: HOLD until the page is read and a person decides.

### GH:thenewyorktimes:4739489005: RELATED/DAI → HOLD

Preserved description re-read in full. The one duty that mentions visualization is 'Build holistic narratives from large, integrated data sets using data visualization and analytics platforms': the deliverable is narratives, and the platforms are the means. Every other visualization mention is a requirement ('Experience with data visualization (e.g., Tableau, DOMO, and Chartio)'). Producing a visualization is therefore not demonstrated. rev3 had CORE/BIR (auto-classifier, medium confidence, human_review_required = yes); the focus review (focus_review_43) downgraded it to PROVISIONAL_RELATED; atlas v1 kept RELATED. None of these was a human decision. HOLD under the strict rule.

### SOC:810408:external: evidence corrected (classification unchanged)

Old quote (a requirement): “Proficiency in data analysis and visualization tools (e.g., SQL, Tableau, PowerBI, or R/Python), project management software, user journey mapping tools, and presentation design.”  
New quote (the duty): “Collect, analyze, and visualize quantitative and qualitative data to identify trends, draw actionable insights, and develop detailed, data-driven project plans.”  
Atlas v1 displayed a requirement sentence as the inclusion evidence, although its own rule cited the duty. The duty sentence is now quoted. Classification unchanged (RELATED): visualizing data is one stated duty.

## Kept, but borderline — need a person's decision

- **SOC:795895:external** — Kept RELATED. 'Developing tools (e.g., dashboards) …' and 'tools related to … genomics data visualization': the visual artefact is an example inside a tool-building duty. Borderline.
- **SOC:805838:external** — Kept RELATED. 'Use ArcGIS Online and ArcGIS Pro to support mapping, spatial analysis, and visualization needs' under the heading 'Support GIS Analysis and Mapping'. This reads as producing maps, but the wording is supportive. Borderline.
- **GH:thenewyorktimes:4750339005** — Kept RELATED. The duty translates environmental data into immersive experiences (a visual artefact built from data). It is a temporary R&D role, and the primary output is prototypes. Borderline.
- **GH:thenewyorktimes:4728037005** — Kept CORE under the title rule ('Graphics'). The only evidence is a programme-description question ('Do you know how to write code to analyze data and produce visualizations?'); there are no itemised duties. Medium confidence.
- **SOC:801175:external** — Kept RELATED. Visualization appears in the role summary ('create data visualizations'), and the geography is still pending (no street address).

## Held for review (11): not counted, not drawn

- BUD-P4-08 — Lead Product Designer (Budapest) — **new in v3**
- BUD-P4-H1 — Lead Product Designer, Data & Insights (Budapest)
- GH:thenewyorktimes:4727518005 — Art Director, Opinion (NYC)
- GH:thenewyorktimes:4736642005 — Senior Manager, Revenue Analytics, NYT Wirecutter (NYC)
- GH:thenewyorktimes:4739489005 — Analyst, Measurement & Insights (NYC) — **new in v3**
- GH:thenewyorktimes:4758720005 — Manager of Information Governance, Legal Operations (NYC)
- NYC-P4-04 — Founding Product Designer (NYC)
- NYC-P4-05 — Senior Product Designer - Creator Analytics & Tools (NYC)
- NYC-P4-06 — Product Analyst (NYC)
- SOC:789331:external — Director of Food Safety Data Analytics, Bureau of Environmental Surveillance and Policy (NYC)
- SOC:803212:external — Health Product Development & Engineering Lead, Bureau of Data Technology & Strategy (NYC)

## Effect on the sample

| | atlas v1 / v2 | v3 |
|---|---|---|
| Eligible postings | 49 (23 core, 26 related) | **47 (23 core, 24 related)** |
| Held | 9 | **11** |
| New York / Budapest | 39 / 10 | **38 / 9** |
| Skills linked | 26 | **25** (Highcharts / Vega / Recharts was documented only by BUD-P4-08) |
| Documented mentions | 185 (138 full text, 47 recorded) | **180 (137 full text, 43 recorded)** |

Every figure in the interface is computed from the data when the page loads. None is typed in, so
the totals follow any later change to `build/inputs/audit_v3.json`.

Positions were recomputed from the 47 postings with the same deterministic method. The silhouette
is unchanged: nodes moved by a median of 13 world units out of 1,920. Figma moved most (106 units)
because it lost one of its five postings.

The full per-record table, comparing rev3, the rev3 decision sheet, the focus review, atlas v1 and
v3, is in `site/data/classification_audit.csv`.
