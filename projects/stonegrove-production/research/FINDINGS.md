# StoneGrove Production Data -- Consolidation Findings

**Account:** StoneGrove roll-up, AccuLynx `AccountNumber 10748` | **Date:** 2026-07-09
**Companion file:** `analysis-outputs/master_scorecard.csv` (one row per in-scope sub-company)
**Basis:** `ANALYSIS-PLAN.md` (Sec1-Sec17) and 49 CSVs in `analysis-outputs/`. All numbers below are traceable to a named CSV; where a number in the plan's own prose disagrees with the CSV it was supposedly built from, that is called out explicitly -- see Sec8.

---

## 1. Executive read

StoneGrove is a roll-up of **23 in-scope sub-companies** (order volume >=20 in the wider ~3.5-month pull; one additional company, A-R Commercial, is excluded as degenerate). They are not one business run 23 ways -- they are **23 different production operating models** wearing one AccuLynx tenant. Some schedule crews off a calendar (Guns N' Hoses, TEC Western PA), some run production through workflow statuses (McClellands, Lifetime), some are financials/order-record shops with no crew or workflow discipline at all (A-R Roofing LLC). That difference is the headline: **you cannot compute one cross-company correlation and trust it** -- every metric here is reported either within an operating archetype, within an approval-timing group, or flagged as company-specific.

The data supports three solid things: (1) who starts fast **within their own timing group**, (2) who has trustworthy completion capture and who doesn't (this is the gate to any future predictive-scheduling product), and (3) a comparable cash-collection ratio. It does **not** yet support: cross-company absolute speed rankings, a clean cancellation/churn metric (no field exists for it), or verified completion times for the majority of companies (single-sourced, mostly office-marked). Several dollar-figure reconciliation gaps surfaced while assembling this scorecard -- flagged in Sec8 rather than smoothed over.

---

## 2. Per-company data-maturity scorecard

Full detail in `analysis-outputs/master_scorecard.csv`. Grade = **A** (fast, well-covered, real anchor, $ visible) -> **D** (broken anchor or artifact-level data); **EXCLUDED** = not analyzable.

| Company | Grp | Vol | Completion mode (cov%) | Start median (within-group) | Collection ratio | Grade | Top fix |
|---|---|---|---|---|---|---|---|
| Guns N' Hoses | A | 1,436 | crew-app (59.8% order-lvl) | 6.8d (100% cov) | 0.50~ | **A** | Extend crew-app discipline from logistics (62-85%) to Roofing/Gutters/Siding (12-26%) |
| TEC Western PA | A | 355 | order-status (77.3%) | 1.0d (98% cov) | 0.35 | **A** | Office-marking is fast (0.45d lag) -- add field verification for the remaining ~23% |
| The Exterior Company LLC | A | 206 | order-status (82.6%) | 5.0d (93% cov) | 0.52 | **A** | Same as TEC WPA -- near-0d office lag, add field verification |
| Bigfoot LLC | A | 54 | workflow-status (52.5%) | 5.4d (87% cov) | 0.25 | C | Formalize/cross-verify workflow-M4 discipline (order/crew-app capture is ~10%) |
| Arrowhead | A (flag) | 38 | order-status (61.8%) | 5.1d (89% cov) | no data | C | New office (5.5mo) -- keep building volume; no $ visibility yet |
| TEC-Hartford | A (flag) | 30 | order-status (100%, N=8 jobs) | 6.5d (100% cov) | 0.25 | C | Too thin (8 jobs) to act on -- monitor |
| Bigfoot-Orlando | A (flag) | 25 | workflow-status (45.0%) | 6.4d (100% cov) | 0.33 | C | Same pattern as Bigfoot LLC; small-N |
| Moss Roofing | B | 724 | order-status (69.8%) | 8.7d (90% cov) | 0.41 | B | Add field/crew-app verification (1.65d office lag, single-sourced) |
| Ridge Valley SWFL | B | 229 | order-status (81.3%) | 7.2d (98% cov) | no data | B | Add field verification (single-sourced) |
| Lifetime Roofing | B | 148 | workflow-status (85.0%) | 14.9d (100% cov) | 0.48 | B | Strong coverage but single-sourced -- add a cross-check |
| Golden Group | B | 45 | workflow-status (31.1%) | 8.6d (100% cov) | 0.95 | C | Build workflow-M4 discipline -- only 31% of jobs reach it |
| Ridge Valley Raleigh | B | 41 | order-status (83.3%) | 12.2d (100% cov) | no data | B | Add field verification |
| Moss-Cincinnati | B (flag) | 26 | order-status (56.2%) | 12.6d (90% cov) | 0.70 | C | Small-N (26); same brand fix as Moss |
| A-R Roofing LLC | C | 467 | order-status (73.4%) | 22.6d (86% cov) | 0.50* | B | Entirely office-marked, zero crew-app -- add field verification |
| Integrity Roofing | C | 473 | order-status (49.3%) | 19.3d (52% cov) | 0.33* | C | Adopt crew-app -- order-status alone under-covers |
| McClellands | C | 311 | workflow-status (40.1%) | 20.7d (59% cov) | 0.33 | C | Adopt crew-app -- only workflow M4 signal exists, no order/field signal |
| Ace Pro Roofing | C | 128 | order-status (69.5%) | 41.3d (98% cov) | 0.50 | B | Add field verification (single-sourced) |
| A-R St. Louis | C (flag) | 46 | order-status (38.5%) | 23.9d (42% cov) | 0.83+ | C | Poor capture (Tier 2) -- adopt crew-app or tighten marking |
| Exterior Retail | C (flag) | 37 | order-status (90%, N=10 jobs) | 55.9d (86% cov) | 0.54+ | C | New/small office -- report coverage, not medians, yet |
| TEC Connecticut | C (flag) | 35 | order-status (100%, N=9 jobs) | **DO NOT REPORT -- stale anchors** | 0.32+ | **D** | Re-verify approval timestamps (89% pre-2026) before any timing claim |
| Colony-Atlanta | C (flag) | 32 | workflow-status (54.5%) | 166.6d -- **ARTIFACT, ignore** (27% cov) | no data | **D** | Small-N + censoring artifact + no $ visibility -- build process before trusting any number |
| TEC Maryland | C (flag) | 21 | order-status (100%, N=6 jobs) | 38.8d (95% cov) | 0.51+ | C | Tiny volume -- coverage only, not medians |
| A-R Commercial | EXCLUDED | 27 | -- | -- | -- | **EXCLUDED** | 1 job / bulk-imported single approval date -- not a valid sample |

**Collection-ratio column is DIRECTIONAL ONLY** and superseded by the single authoritative source
`analysis-outputs/collection_ratio_authoritative.csv` (13a-based). It is method- and window-sensitive — do NOT treat any
per-company collection value as a hard KPI until re-run as a lifetime-matched query (see Sec6/Sec8). The `*`/`+` marks in
older drafts are moot; use the authoritative file.

---

## 3. Completion capture -- the gate to predictive scheduling

Completion is **not one field** -- it's whichever of three modes a company actually uses, each with its own coverage denominator (`completion_mode_wide.csv`, `completion_fix_recommendations.csv`):

- **crew-app (field, GPS-backed `LatestCompleteDate`)** -- Guns N' Hoses only, and only strong in its logistics trades (Dumpster 85%, QC 84%, Material Run 62% per `completion_capture_map.csv`); Roofing/Gutters/Siding still lag (12-26%).
- **workflow-status (job reaches Milestone 4)** -- McClellands (40.1%), Lifetime (85.0%), Bigfoot LLC/Orlando (52.5%/45.0%), Golden Group (31.1%), Colony-Atlanta (54.5%). These were *misdiagnosed* as "zero capture" in an earlier pass (Sec12 of the plan) before the workflow layer was found -- the corrected picture is in `completion_mode_wide.csv`.
- **order-status (office-marked `LaborCompleted`/`delivered` event)** -- Moss, A-R LLC, TEC WPA, Exterior, Ace Pro, Ridge Valley (all trades), Integrity, A-R St. Louis, Arrowhead, TEC-Hartford/Maryland/Connecticut, Exterior Retail. Coverage ranges 38-100%; office-marking latency is modest where measurable (TEC WPA 0.45d, Exterior ~0d, Moss 1.65d) -- the real problem is single-sourcing, not lag.

**Prescriptive tiers** (unchanged framework, corrected assignments):
1. **Adopt crew-app / build discipline** (weakest coverage, <50%): Golden Group, McClellands, A-R St. Louis, Integrity, Arrowhead.
2. **Add field verification to a working office process** (50-85% coverage, single-sourced): TEC WPA, Exterior, Moss, A-R LLC, Ace Pro, Ridge Valley (both), Lifetime, Bigfoot LLC/Orlando.
3. **Extend an existing field-verified process** (already healthy in its trade): Guns N' Hoses -- widen crew-app from logistics into Roofing/Gutters/Siding.

**Cross-cutting fact:** crew-app and office/order-status signals **co-occur on only 2.5% of orders** (89/3,500, per plan Sec12) -- for 15 of 19 companies they never co-occur. Completion is almost always a single unverified source. No company has real cross-validation today.

---

## 4. What the data can't tell you yet

- **Cancellation has no first-class field.** No `Jobs.IsCancelled`/`CancelledDate`, no canonical "Cancelled" milestone (the `Dead` milestone is lead-stage only). Only 2 order-jobs in the whole pull touched an optional per-company workflow status resembling cancellation. This is a **product/data gap**, not a metric StoneGrove currently lacks by chance -- nothing today lets a client see production churn.
- **Completion is single-sourced almost everywhere** (2.5% cross-check rate above) -- every completion number in Sec2 is one unverified signal, not a validated one.
- **Approval placement is inconsistent across companies** -- some stamp "Approved" at the moment production starts (making approval-to-start roughly equal mobilization speed), others stamp it weeks before a production order exists (making the same gap a real sales/scheduling delay). This was mis-read as a speed ranking earlier in the engagement and explicitly retracted (`ANALYSIS-PLAN.md` Sec13) -- see Sec5 for the fix.
- **Fix roadmap implied by the above:** (1) define a cancellation status/field, (2) drive crew-app adoption into the office-only shops, (3) pull `Companies.Created` + a wider milestone history to firm up tenure and anchor placement beyond the current ~3.5-month window.

---

## 5. Operational benchmarks -- WITHIN like-groups only

Approval-to-first-start spans 1-291 days across the roll-up, driven by *when* each company stamps "Approved," not by how fast they mobilize (`anchor_placement.csv`). Compare only within groups:

- **Group A -- go-time approvers** (approval roughly equals start; the number is a real speed proxy): TEC Western PA **1.0d** (N=78, 97.5% cov) is the fastest, followed by The Exterior Company **5.0d**, Bigfoot LLC/Orlando **5.4-6.4d**, TEC-Hartford **6.5d**, Guns N' Hoses **6.8d**, Arrowhead **5.1d** (new office, small-N).
- **Group B -- mixed**: Golden Group **8.6d**, Ridge Valley SWFL **7.2d**, Moss **8.7d**, Ridge Valley Raleigh **12.2d**, Moss-Cincinnati **12.6d** (small-N), Lifetime **14.9d**.
- **Group C -- early approvers** (approval stamped weeks before production exists -- this IS real elapsed sales-to-start time, not a speed defect): Integrity **19.3d**, McClellands **20.7d**, A-R Roofing LLC **22.6d**, A-R St. Louis **23.9d**, TEC Maryland **38.8d**, Ace Pro **41.3d**, Exterior Retail **55.9d**. Colony-Atlanta's 166.6d and TEC Connecticut's figure are excluded as artifacts (see Sec8).
- **Do not rank across groups** -- TEC WPA's "1 day" and Integrity's "19 days" are different clocks, not different speeds.

**Crew capture:** Guns N' Hoses is the only company with field-verified crew-app data end to end -- rework rate (`Reopen`) and genuine crew-adherence signal exist *only* for GNH (`ANALYSIS-PLAN.md` Sec9.9). Every other crew-scheduling company (TEC WPA, Bigfoot, Exterior, Lifetime) schedules crews but completes via office/workflow, not the app -- "schedules crews" does not mean "captures completion in the field."

---

## 6. Financial color

**Collection ratio** (received ÷ approved contract) is conceptually the cleanest cross-company cash comparison because it's *anchor-independent*. But the current numbers are **directional, not a hard KPI**: they're method- and window-sensitive (`13a` is a ~7-month payment slice measured against all-time approved contracts), and a company's per-job *median* can diverge sharply from its *aggregate* (Bigfoot LLC: 0.00 median vs ~0.52 aggregate). The single authoritative source is now `analysis-outputs/collection_ratio_authoritative.csv` (13a-based median received/approved); values cluster in a **~0.3-1.0 band** (partial collection on the active book), but treat them as directional.

**The deck-ready finding here is a data-integrity one, not a ranking:** **`08.MoneyReceived` under-reports receipts for *every* company** — the payment ledger (`13a`) shows more collected than `08` across the board (`08`÷`13a` = 0.27-0.87; A-R Roofing LLC worst, `08` saw only 27% of real receipts). The ledger is the source of truth; every `08`-based collection figure is deprecated. A clean **lifetime-matched** collection query (received-to-date ÷ approved-to-date) is the prerequisite before any per-company collection number goes to the client.

**Material-revenue lens:** Insurance work is materials-heavy (68% of dollars, 2.65 orders/job) and drives more AccuLynx material-order revenue than Retail or Repair work; labor-only shops (Guns N' Hoses) generate **zero** material-order revenue by design (`worktype_profile.csv`) regardless of job mix -- this is a structural, not a performance, fact.

---

## 7. Business-type & trade framing (descriptive only)

Job **category** (Residential/Commercial) is a non-differentiator -- every large company is 93-100% Residential; Commercial is a thin, uniform 3-4% slice everywhere except the excluded A-R Commercial branch (`ANALYSIS-PLAN.md` Sec17).

**Work type** (Insurance/Retail/Repair/New/Inspection) varies hugely by company -- TEC WPA is 88% Insurance, Exterior 74%, Lifetime 49%, Integrity 80% New, Moss/McClellands/Ridge Valley skew Retail/Repair (`orders_with_worktype.csv`). This *looked* like it could explain company performance differences. **It was tested and refuted:** within every company that runs both Insurance and Retail work, collection ratio and cycle time track each other almost exactly (no consistent ACV/depreciation lag) -- the pooled cross-company gap is a **composition artifact**, not a performance signal. What work type genuinely explains is **structural job composition** (Insurance jobs carry more orders and more material dollars per job) -- useful as context, not as a lever.

---

## 8. Caveats, exclusions, and reconciliation flags

**Structural caveats (carry forward from the plan, do not contradict):**
- Speed is comparable only **within** an approval-placement group (A/B/C) -- never across.
- Completion is per-company/per-mode with its own coverage denominator; never quote a cycle time without it.
- `08.MoneyReceived` is unreliable for **every company, not just A-R** — the ledger (`13a`, IsPaid=0) shows more receipts than `08` for all of them (`08`÷`13a` = 0.27-0.87). Base collection on `13a`/`06`; every `08`-based figure is deprecated.
- Cancellation has no first-class field anywhere in this extract -- a data gap, not a metric.
- **Excluded:** A-R Commercial Roofing, LLC (1 job, bulk-imported, degenerate).
- **Flagged, directional only:** TEC Connecticut (89% of anchors pre-2026, stale -- do not report day-counts), and all companies under ~50 orders (Arrowhead, TEC-Hartford, Bigfoot-Orlando, Moss-Cincinnati, A-R St. Louis, Exterior Retail, TEC Maryland, Colony-Atlanta).
- "Small = new" is false: only Arrowhead is genuinely new (5.5mo); McClellands is a fast-ramp (6mo tenure, 311 orders -- its youth does not mean its data is thin, its *completion capture* is just weak).

**Reconciliation problems surfaced while building this scorecard (NOT previously resolved in the plan -- flagging for the coordinator):**
1-3. **RESOLVED (coordinator, 2026-07-10).** Root cause of the 3-way disagreement: `08`-based numbers (deprecated — `08.MoneyReceived` under-reports receipts for *every* company, `08`÷`13a` = 0.27-0.87) fighting ledger-based numbers. Single authoritative source now computed and persisted: `analysis-outputs/collection_ratio_authoritative.csv` = median(received[`13a`] ÷ approved[`06`]) per job. **Caveat: this ratio is DIRECTIONAL, not a hard KPI** — method- and window-sensitive (`13a` ~7-mo payments vs all-time approved), so per-company absolute values wobble across definitions (that's why Integrity showed 0.33↔0.81↔1.00). **Bigfoot LLC's 0.00 is REAL and reproducible** — its per-job *median* is 0 (most jobs show no in-window payment) while its *aggregate* is ~0.52 ($261k received / $506k approved); median vs aggregate genuinely diverge. **A-R St. Louis** = the same `08`-phantom (aggregate collection healthy). **Prerequisite before any client cash KPI: re-run collection as ONE documented lifetime-matched query (received-to-date ÷ approved-to-date).**
4. **RESOLVED — GNH crew-app completion pinned to 59.8% (order-level, wider `14f`).** The spread was a grain/window mix (44.5% job-level, ~56.7% narrow order-level, 48.4% stale-10a artifact, 71.4% narrow window). Our unit is the order, so **59.8% order-level (`14f`) is the number to quote** — this is the representative, artifact-free figure.
5. **`excluded_smallN_companies.csv`** lists TEC Connecticut at N=17 and A-R Commercial at N=9 -- both *lower* than their final in-scope counts (35 and 27 respectively, per `company_tenure.csv`/`anchor_placement.csv`). This is not a contradiction -- it's a stale pre-wide-window snapshot -- but it should not be read alongside the final scorecard as if it were current.
6. **Trade archetype coverage gap:** `trade_archetypes.csv` only classifies 19 of the 23 final in-scope companies -- TEC Connecticut, TEC Maryland, Exterior Retail, and A-R Commercial have no trade-archetype row; marked "n/a" in the scorecard rather than guessed.

Net: items 1-4 resolved above; items 5-6 are minor read-carefully flags. The qualitative story in Sec1-Sec7 stands. The ONE thing still owed before a client-facing cash KPI: a single documented lifetime-matched collection query (received-to-date ÷ approved-to-date) — the current directional ratios in `collection_ratio_authoritative.csv` are fine for internal read, not for a hard external number.
