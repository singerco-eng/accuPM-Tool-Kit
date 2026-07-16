## TL;DR (for agents — read this, then offset-read sections below)

*Navigational aid inserted 2026-07-16. Not part of the analysis log. Everything below the divider is the original append/retract-discipline log: sections are chronological, and later sections retract or supersede earlier ones — on conflict, the latest section wins. Do not edit history; append.*

**Current state (as of 2026-07-16):**

- Scope: StoneGrove roll-up (account 10748), 19 analyzable sub-companies; the Order is the unit of production; everything anchored on the Approved milestone; segment first, never one correlation across all companies (§0, §4).
- Phase 1 closed (§10–§16): Thread A cycle times, trade archetypes, completion-capture quality map, cash-cycle plumbing. §13 anchor-integrity caveat is load-bearing — carry it into every metric.
- Completion-signal assignments LOCKED per company (§9.8). Mobile Crew App schema found (§9.9); app completions never reach the order.
- Audit pass 2026-07-14 (§22): STORY.md reproduces from sources; corrections applied. SWFL + Arrowhead are wholly absent from the 06 extract — coverage gap, needs re-pull.
- Order sizing in squares PROVEN (§23): computable on 57.8% of in-scope roofing orders; conversion machinery is a facade (WasteFactor/UnitFactor degenerate); clean 17b estimate-items re-pull still owed.
- RETRACTION (§24): cancelled JOB exists in the product (used ~once); cancelled ORDER does not; "rescheduled crew" reframed as changed labor order. Both are discovery questions, not product-gap claims.
- Supplier integration (§25–§26): name proxy inflates adoption ~1/3 (68% named vs 44.9% truly placed; ground truth = pull 19). $1.6M no-supplier leakage survives; second convertible bucket = 390 named-only orders.
- Pilot KPIs (§27): install cycle time, schedule adherence, mobilization shippable today for the 7 high-fidelity markers; open-book KPIs (WIP aging, backlog) still blocked by the churn gap.
- Per-order "ready to build"/green-light idea CUT from STORY.md (§27b) — do not re-add without user direction.
- Newest deliverable (§28): per-company snapshot cards (COMPANY-SNAPSHOTS.md + company_snapshots.csv).
- Sibling docs in research/: STORY.md (the narrative briefing), COMPANY-SNAPSHOTS.md, BRIEF.md, FINDINGS.md. Numbers trace to analysis-outputs/.

**Section index** (line numbers include this header; if offsets drift, grep the section title):

- ~L66 — Section 0 — Executive framing
- ~L86 — Section 1 — Data model & grain
- ~L110 — Section 2 — Resolved: parent orders
- ~L122 — Section 3 — Company roster & scope decisions
- ~L150 — Section 4 — Archetype matrix (segmentation)
- ~L174 — Section 5 — Metric spec, Threads A–F
- ~L230 — Section 6 — Data-quality & window constraints
- ~L249 — Section 7 — Phase-2 re-pull recommendations
- ~L263 — Section 8 — Sequenced execution plan
- ~L280 — Section 9 — Refinements v2 (9.8 locked completion signals at +50, 9.9 crew app at +63, 9.12 decisions locked at +117)
- ~L413 — Section 10 — Phase-1 results, Thread A
- ~L442 — Section 11 — Trade archetypes & comparability
- ~L469 — Section 12 — Completion-capture quality map
- ~L493 — Section 13 — ANCHOR-INTEGRITY problem (load-bearing caveat)
- ~L512 — Section 14 — Cash-cycle plumbing (14b at +13, 14c at +23)
- ~L545 — PRIORITY DATA NEEDS (Phase-2) — window assessment
- ~L564 — Section 15 — Milestone data + refined completion model
- ~L601 — Section 16 — Wider-window re-run + Phase-1 close
- ~L630 — REMAINING (small)
- ~L634 — Section 17 — Job classification layered
- ~L654 — COMMERCIAL vs RESIDENTIAL segmentation axis
- ~L667 — Section 18 — Order-level ready-to-build gate
- ~L684 — Section 19 — Order size + estimate-to-order flow (19b units correction at +12, 18c results at +22)
- ~L726 — Section 20 — Instruction text, checklists, crew-app enablement
- ~L741 — Section 21 — PROVEN: worksheet changes during/after production
- ~L758 — Section 22 — AUDIT PASS (four verification agents)
- ~L782 — Section 23 — PROVEN: order sizing in squares + item adoption
- ~L805 — Section 24 — RETRACTION: cancellation & reschedule framing
- ~L820 — Section 25 — PROVEN + REFRAMED: supplier integration name proxy
- ~L844 — Section 26 — PROVEN: integration ground truth (pull 19)
- ~L863 — Section 27 — PROVEN: pilot KPIs for high-fidelity markers (27b cut at +20)
- ~L889 — Section 28 — Per-company snapshot cards

---

# StoneGrove Production Data — Analysis Plan & Metric Spec

**Account:** StoneGrove roll-up, AccuLynx `AccountNumber 10748`
**Phase:** Analysis design (NOT dashboarding). Goal: establish which correlations/KPIs are
real and cleanly measurable per sub-company, and how to compute them.
**Date:** 2026-07-09
**Status:** Draft v1, based on full profiling of all 13 extract files.

---

## 0. Executive framing

StoneGrove is a **multi-location roll-up of ~33 named sub-companies** that each run
production differently. The core analytical error to avoid is computing one correlation
across all of StoneGrove. Instead:

1. **Segment first** — classify each sub-company on an operating-model matrix derived from
   *observed usage in the data* (not configuration).
2. **Correlate within archetype** — only run a metric where its prerequisite data exists
   (e.g. don't measure "approval → first crew start" for a company that never schedules crews).
3. **Anchor everything on the "Approved" milestone** (`MilestoneApprovedDate`, 100% populated).
   Production = everything at/after Approved. Leads, sales pipeline, first appointment are
   explicitly OUT of scope.

The unit that equals production is the **Order** (`OB_Order`). Orders are material and/or
labor. There is **no parent/child order structure** (see §2). The **Job is the parent**;
orders are independent trade/task rows grouped by `JobID`.

---

## 1. Data model & grain

```
Job (JobID)  ── LocationId → sub-company
 ├──< Order (OrderID)                 [02orders.csv]  material and/or labor, $, crew, dates
 │      └──< OrderStatusEvent          [03.csv]        draft/submitted/approved/ordered/assigned/…
 │      └──  OrderChangeHistory (CDC)  [04.csv]        reschedules — 5-day window only
 ├──< ApprovalGroup                    [06.csv]        worksheet $ + approval date (the go-ahead)
 ├──< WF_JobStatus                     [05.csv]        workflow status history (only some companies)
 ├──< Payment                          [07.csv]        44-day window
 ├──< Message (metadata only)          [09.csv]        44-day window, no text
 └──  Job money summary                [08.csv]        1 row/job: MoneyReceived, CurrentMilestone, anchor date
```

**Universal join key:** `JobID`. **Segmentation key:** `LocationId` (≡ `CompanyID` ≡ `CompanyId`,
confirmed 100% consistent across 02/07/08/09).

**Grain note — three different job universes:**
- Order universe (02orders): **2,093 jobs / 4,213 orders**.
- Workflow universe (05): far larger (e.g. Moss 9,442 jobs) — many jobs have statuses but no order in the pull.
- Analyzable set for any order↔workflow correlation = the **intersection** (jobs with both).

---

## 2. Resolved question: parent orders

`OrderTypeID` is `1` on all 4,213 rows — a dead column, no parent/child signal. Empirically,
a Job accumulates multiple independent orders (Roofing, Dumpster, Gutters, QC, Material Run…),
each independently flagged `HasMaterials` / `HasLabor`. Material vs. labor progress is tracked
*within* an order as two parallel status tracks (`CurrentMaterialStatusEventID` /
`CurrentLaborStatusEventID`), not as separate parent/child rows.

**Model to build on: flat Job → many Orders. The Job is the parent.**

---

## 3. Company roster & scope decisions

Authoritative name source = `02orders.csv` `LocationId → LocationName`.
(NOT `08.CompanyName` — that column is per-job customer text, 50% blank, non-unique.)

**In-scope analysis companies (order volume ≥ ~85, real production activity):**

| Company | Orders | Character (from raw flags) |
|---|---|---|
| Guns N' Hoses | 1,454 | Pure labor, 100% crew-scheduled, deepest horizon (81d); **$0 on orders**, few completions |
| Moss Roofing | 611 | Split mat/labor orders, moderate crews, heavy workflow + messaging |
| A-R Roofing LLC | 440 | Heavy combined orders, moderate crews, strong $ |
| TEC Western PA | 386 | Labor-heavy, high crew scheduling + most reschedules |
| The Exterior Company LLC | 280 | Labor-heavy + combined |
| McClellands Contracting & Roofing | 235 | Combined orders, **zero crew scheduling**, best workflow dwell coverage, strong $ |
| Integrity Roofing | 211 | Mixed orders, low crew use, workflow user |
| Bigfoot Roofing & Construction | 106 | — |
| Lifetime Roofing | 85 | Highest message volume/job |
| Ace Pro Roofing | 60 | — |
| Colony Roofers (Atlanta/Dallas/Tampa) | ~130 combined | Workflow users |

**Excluded:**
- **National Contractors LLC** (3,233 jobs, 0 orders, 3 payments) — service/HOA account, not production. Hard-exclude from all cross-company stats.
- **Sandbox/test** locations (Moss Sandbox, McClellands Sandbox) and **singleton** branch rows (≤3 orders).
- Investigate but likely park: high-message LocationIds present in 08/09 but **absent from the order pull** (e.g. `b567729a`, 6,775 msgs / 70 jobs) — candidate "orders-not-used" archetype; confirm before including.

---

## 4. The archetype matrix (segmentation)

Classify each in-scope company on booleans/scores computed from data. **Driven by usage, not config.**

| Dimension | Signal (how to compute) |
|---|---|
| **Schedules crews?** | % of orders with non-null `CrewID` AND `CrewStartDate`; active crew roster in 01a via `SubcontractorCompanyID` |
| **Uses workflow statuses?** | rows in 05 for the location; distinct StatusIds used; **dwell-computable** = fraction with non-null `EndDate` |
| **Tracks order $?** | % of orders with non-zero `TotalMaterials`/`TotalLabor` |
| **Order style** | mix of material-only / labor-only / combined (both flags) |
| **Messaging intensity** | messages per job (09, 44-day window) |
| **Financials-only?** | approvals present (06) + milestone dates (08), but crew=no AND workflow-usage=low |

**Provisional archetypes (confirm by computing the above):**
- **A. Crew-calendar shops** — schedule crews, deep horizon, order-date-driven. *Guns N' Hoses, TEC Western PA, Moss.*
- **B. Workflow-status shops** — run production through WF statuses, don't lean on crew calendar. *McClellands, Integrity, Colony.*
- **C. Combined-order / financials shops** — combined orders + strong $, light on both crew calendar and workflow. *A-R LLC.*
- **D. Excluded / service** — National Contractors, sandboxes.

Every metric below is reported **per company, grouped by archetype**. The headline deliverable is
often the *difference between archetypes*, not the absolute number.

---

## 5. Metric spec by analysis thread

Notation: **T0 = `MilestoneApprovedDate`** (job Approved milestone; 100% populated). Cross-check
against worksheet approval = `06.LastApprovedDate` where `CurrentApprovalGroupStatusTypeId = 4`
(=Approved, 84% of groups) and `ApprovalGroupTitle = 'Worksheet'`.

### Thread A — Approval → first production start  *(CLEANEST; do first)*
- **Metric:** `first_start_lag_days = T1 − T0`, where
  `T1 = min over the job's orders of {CrewStartDate, SupplierStartDate, LaborAssignedDate, first 'ordered' material event}`.
- **Also:** `approval_to_completion_days = Tc − T0`, `Tc = max{LaborCompletedDate, 'completed'/'completed_labor'/'delivered' event}`.
- **Joins:** 08 (T0) → 02orders by JobID (order dates) → 03 by OrderID (status-event dates, names via 01d).
- **Scope:** all in-scope companies that have both an approval date and ≥1 order on the job.
- **Output:** per-company median/p25/p75 lag; distribution; count of censored jobs (started but not completed in window).
- **Caveat:** completion is 77% null (jobs in progress) → completion-side metric is right-censored; report as "of jobs that completed."

### Thread B — Crew scheduling horizon & capacity  *(archetype A only)*
- **Booking horizon:** `CrewStartDate − max(T0, order CreatedDate)` — how far out they schedule from go-ahead.
- **Forward book:** distribution of future `CrewStartDate` vs. today (2026-07-09). Guns N' Hoses reaches +81d, Moss +68d, TEC WPA +60d.
- **Capacity/load:** orders per crew per week over the calendar; crew roster size from 01a (`SubcontractorCompanyID` join, active = no `Deleted`). Utilization = scheduled crew-days ÷ available crew-days.
- **Scope:** companies with ≥ some threshold of `CrewID`-populated orders. **Exclude McClellands** (0 crew scheduling).
- **Caveat:** crew `Status` codes (1–5) need a lookup to label active/available; `CompanyID` in 01a is 98% blank — must join via `SubcontractorCompanyID`.

### Thread C — Workflow status (M3) vs. ordering  *(archetype B only)*
- **Milestone framework (consistent across companies):** M1 Lead · M2 Contract/Approval · **M3 Production (Pre-Production → Materials Ordered → Ready to Schedule → Scheduled → Work in Progress)** · M4 Completion · M5 Invoicing · M6 Post-close.
- **Metrics:**
  - `approval_to_M3_entry` = first 05 status with `MilestoneId = 3` − T0.
  - `M3_to_first_order` = first order CreatedDate − M3-entry (does the WF status lead or lag the order?).
  - **Dwell time per M3 status** = `EndDate − CreatedDate` (only where EndDate present).
  - Ordering of WF status vs. order events on a shared timeline.
- **Joins:** 05 (StatusId → 01e for Name/MilestoneId/Sequence, location-filtered) ∩ 02orders/03 on JobID.
- **Scope:** intersection jobs (both WF statuses and orders). Dwell only for companies with EndDate coverage (McClellands best ~36%; two large locations have **0% EndDate → no dwell**).
- **Caveat:** 76% of 05 rows lack EndDate → dwell is a minority-of-jobs metric; state coverage explicitly per company.

### Thread D — Messaging silence → cancellation  *(most constrained)*
- **Cancellation lives ONLY in the workflow layer** — no order-status cancellation exists. Identify per-company `WorkflowStatusId`s named like "CXL/Postponed", "Cancellation Fees" in 01e, then find their events in 05.
- **Metric:** for jobs that hit a cancellation status, message rate in the N days *before* the cancel event vs. the job's own baseline (change-point / trailing-volume drop in 09).
- **Joins:** 05 (cancel statuses) → 09 by JobID (message timeline) → T0 for lifecycle position.
- **Scope:** only workflow-using companies that *define and use* a cancellation status. Enumerate them before promising this metric.
- **Caveats (stacked):** (1) messages clipped to **44 days** → only ~6 weeks of pre-cancel runway; (2) only **41.8% of jobs have any message** in-window; (3) `ContactId` 99.9% null → no per-contact analysis; (4) `MessageType` is 86% "General Comment" → treat as volume, not typed events. **Deliverable = "does the signal exist," not a production predictor.** Flag a full-history re-pull as prerequisite for a real model.

### Thread E — Reschedule / build-date churn  *(proof-of-concept only)*
- **Metric:** per order, count of distinct `CrewStartDate` values across CDC rows (04); % of orders with ≥1 move; days moved.
- **Scope:** whatever appears in the 5-day CDC slice (Jul 3–7). TEC Western PA is the mover (30/88).
- **Caveat:** **CDC retention collapsed the window to 5 days** → this is a demonstration of the metric, not a rate. Requires a matched-cadence re-pull (see §7).

### Thread F — Cross-company KPIs / throughput / financial velocity  *(the spine deliverable)*
Per company, per archetype:
- **Throughput:** orders completed / week; jobs reaching M4 / week.
- **Cycle time:** Thread A medians (approval→start, approval→complete).
- **Financial velocity:** `MoneyReceived` (08) and payments (07) vs. `ApprovedPriceTotal` (06); days approval→first payment.
- **Reschedule rate** (Thread E, caveated).
- **WF discipline** (archetype B): dwell adherence, M3 progression rate.
- **Output:** a normalized scorecard so companies are comparable *within* archetype despite different tooling.

---

## 6. Data-quality & window constraints (carry into every metric)

| Field / file | Issue | Impact |
|---|---|---|
| `08.ContractAmount` | **0.0 on every row** | Use `06.ApprovedPriceTotal` + `08.MoneyReceived` for contract value |
| `08.CompanyName` | Per-job customer text, 50% blank | Never use as company dict; use `02.LocationName` |
| `06` RCV/ACV/Depreciation | 0.0 on every row | Insurance $ unusable in this extract |
| `06 → 08` join | Only 39.6% resolve | Join approvals to orders via `02orders.JobID` instead where possible |
| `07`, `09` | **Hard-clipped to 44 days** (May25–Jul8) | No long-run trends; caps Threads D & financial-velocity-over-time |
| `04` (CDC) | **5-day window** (retention trim) | Thread E is POC only |
| `LaborCompletedDate` | 77% null | Completion metrics right-censored |
| `05.EndDate` | 76% null | Dwell only for minority; 2 large locations 0% |
| `09.ContactId` | 99.9% null | No contact-level messaging analysis |
| Order status | **No cancellation state exists** | Cancellation only via workflow layer (Thread D) |
| `CurrentMilestone` (08), `01a.Status` codes | Numeric, no dictionary in extract | Need AL milestone + crew-status lookups to label |
| `01f.csv` | Never exported (only .sql) | Trade-name resolution incomplete; re-export if trade breakdown needed |

---

## 7. Re-pull recommendations for Phase 2 (real analysis / dashboard)

1. **Widen the window to full job history** (or ≥12 months) — especially for messages (09),
   payments (07), and status events (03). The 44-day clip is the single biggest limiter.
2. **Schedule the CDC pull (04) on a matched cadence** (every few days) to actually capture
   reschedules; current retention makes rate estimation impossible.
3. **Export the milestone-code and crew-status lookup tables** (label `CurrentMilestone` 3–8,
   `01a.Status` 1–5) and re-export `01f` (order trade names).
4. **Pull the cancellation `WorkflowStatusId` set per company** explicitly (from 01e) so Thread D
   has a clean event definition.
5. Confirm the identity of high-message, no-order locations (e.g. `b567729a`) — include or exclude.

---

## 8. Sequenced execution plan

1. **Build the shared join layer** (Python/pandas): location dict, JobID→Location map (union of
   02/07/08/09), T0 table (MilestoneApprovedDate + worksheet approval), order-event long table
   (03 joined to 01d), WF long table (05 joined to 01e). Persist as parquet/CSV for reuse.
2. **Compute the archetype matrix** (§4) → lock each company's classification.
3. **Thread A** (approval→first start) across all in-scope — the clean win, validates the anchor.
4. **Thread F scorecard** skeleton from A + financials.
5. **Threads B & C** within their archetypes.
6. **Thread D** feasibility (enumerate cancel statuses, test signal on the 6-week window).
7. **Thread E** POC + write the re-pull ask.
8. Review findings → decide Phase-2 re-pull scope → (later) dashboard.

Each numbered step is a candidate sub-agent dispatch with a tight, data-scoped brief.

---

## 9. Refinements v2 (review 2026-07-09)

### 9.1 The AccuLynx billing lens explains the data shape
AccuLynx monetizes the **material order**. A labor-only shop that does no material ordering
(e.g. Guns N' Hoses) therefore has no billing incentive to maintain the order record — so it
won't mark labor complete and its order dollars sit at $0. **Implication:** the order record is
NOT the source of truth for completion at such companies; the crew calendar / Mobile Crew App is.
This is *why* completion must be defined per company.

### 9.2 Completion = per-company diagnostic, then metric (hard rule)
Do NOT apply one completion definition across companies — it manufactures false cycle times.
- **Step 0 diagnostic:** for each company, measure coverage of every completion signal:
  order `LaborCompletedDate`, order `CrewEndDate`, order events `completed_labor` / `delivered`
  / `completed`, **Mobile Crew App-derived signals**, and job workflow **M4 (Completion)** /
  `CurrentMilestone`=Completed. Pick that company's most-covered reliable signal.
- **Mandatory reporting rule:** never quote a cycle-time stat without the **denominator**
  (% of jobs that had any completion signal). A median on 8% of jobs is not a KPI.

### 9.3 Mobile Crew App as a completion source
No dedicated app-events table is expected in this extract, but the app writes back into the
order (`CrewEndDate`, labor dates, `assigned`/`completed_labor` events). For crew-scheduling
companies these app-driven fields are likely the ONLY usable completion signal. Add app-derived
signals to the completion-flag set. (Availability being confirmed by diagnostic dispatch.)

### 9.4 Two separate KPIs — never collapse them
- **Production time** = Approved (T0) → labor complete (operational).
- **Cash cycle** = Approved (T0) → fully collected, `MoneyReceived ≥ ApprovedPriceTotal` (financial).
These diverge (retainage, insurance depreciation recovery, collections). Report both, separately.

### 9.5 Anchor Phase 1 on START dates, not completions
Start dates are broadly populated; completions are sparse and inconsistent. So Phase 1 leans on
**approval → first start** (Thread A) and start-date correlations, which are honest on sparse data.
Completion-anchored metrics run only where §9.2 says a company has a trustworthy signal.

### 9.6 Cancellation — refined definition
No order cancellation exists; an order only **deletes** (`IsDeleted`) or has its **status reverted
backward**. The true cancel/dead signal is a **job-level dead/cancelled workflow status** (enumerate
per company from 01e). Order deletion + status reversion are secondary corroborating signals.
- **Blocked idea (noted):** "are jobs cancelled *after* orders complete?" — not answerable, because
  we have no reliable order-completion concept. May partially re-open for crew companies IF §9.3
  yields a usable app-based completion date.

### 9.7 New thread — worksheet/supplement change timeline vs. start
We have financial worksheet + amendment/supplement history (06: `ApprovalGroupTitle` =
Worksheet / Amendment: Change Order / Supplement / Discount / Upgrade, with `CreatedDate` /
`LastEditedDate` / `LastApprovedDate`). Because many companies populate start dates, correlate the
**timing/volume of worksheet & supplement changes** against **first start date** and re-approval
events. Question: do supplements cluster before or after production start, and does supplement
churn correlate with reschedules or delayed starts? Priority: medium (interesting, not blocking).

### 9.8 Completion-signal assignments (LOCKED, from diagnostic 2026-07-09)
Diagnostic finding: `CrewEndDate` and `LaborCompletedDate` are **substitutes per company**, not
complements — the archetype split shows up directly in completion coverage. Assignments:

| Regime | Companies | Completion signal | Coverage | Notes |
|---|---|---|---|---|
| Crew-calendar | Guns N' Hoses, TEC Western PA, The Exterior Company, Bigfoot, Lifetime, Colony | **past-dated `CrewEndDate`** (≤ today) | 77–100% | "Presumptively complete" = scheduled window closed, NOT verified. Label as such. |
| Financials/combined | A-R Roofing LLC, Moss (borderline), Ace Pro | overall `completed` / `delivered` event (03) | 55–61% | Moss ≈ tie between CrewEndDate (59.7%) and completed event (54.3%). |
| Workflow-only | McClellands, Integrity | M4 workflow entry (05, MilestoneId=4) | 22–26% | **Weak. McClellands has NO usable completion signal — do not report completion time for it.** |

`LaborCompletedDate` and the `completed_labor` event are ≈2% coverage at crew-calendar shops — do NOT
use them as a cross-company completion field; they are near-dead exactly where CrewEndDate is strongest.

### 9.9 Mobile Crew App data FOUND (full schema, pull pending) — supersedes CrewEndDate proxy
The full DB schema (`table-schema.csv`, 1,229 tables) revealed the real Mobile Crew App tables — the
`CRAPP_*` family, keyed by `SectionID` (bridge `dbo.OB_Section` → `OrderID`). Pull queries written to
`10-crew-app-completion.sql` (tenant-scoped, windowed 2026-05-25→07-08, load-safe). Once pulled:
- **`dbo.vwOrderSectionActionEvents.LatestCompleteDate` = the real, GPS-backed completion timestamp.**
  For crew-calendar shops this **replaces the presumptive `CrewEndDate` proxy** in §9.8. Re-anchor their
  completion metrics on `LatestCompleteDate`; keep past-dated `CrewEndDate` as fallback where app data absent.
- **New crew-efficiency KPIs** (didn't exist before): `LastReopenDate` → **rework rate**;
  `LastMissedCheckInDate` / `LatestMissedCompleteEvent` → **schedule-adherence / no-show rate**. Add to
  the crew-calendar archetype scorecard (Thread B/F).
- `EventType` (CRAPP_ActionEvents) **DECODED empirically** (2026-07-09, by matching 10b ActionDate to
  10a named dates): **0=Check-In, 1=Complete, 2=Reopen(rework), 3=Missed Check-In, 4=Missed Complete.**

**Crew-app data pulled (10a.csv=completion view, 10b.csv=action events).** 4,066 events, 15 locations,
616 jobs, 1,420 orders, full 44-day span. Completion coverage (`LatestCompleteDate`) per location:
- **Guns N' Hoses: 83.9%** (1,084 sections) — was 1.9% via LaborCompletedDate. TRANSFORMED; use crew-app as primary completion.
- TEC Western PA 66.7%, Bigfoot 53.8%, Moss 33.8%, Exterior Co 27.9%. GNH = 73% of all crew-app activity.
- Ace Pro / TEC branches / Colony: crew-app check-ins present but 0% completes (don't close out) — no completion gain.

**Trust caveat:** "Missed Check-In" (type 3) is high even where completion is high (GNH 39.9% missed vs 83.9% complete)
→ it means "check-in step skipped," NOT no-show. Downgrade as adherence KPI. **Trustworthy new signals = Complete (1)
and Reopen (2, rework rate).** `CRAPP_CheckIns` table (Query 3 / 10c) is empty for this tenant — check-ins live in
ActionEvents via EventType=0; drop 10c.

Correction to earlier note: the *original 13-file extract* had no app table and app-usage wasn't derivable
from crew-record shape; the *full schema* does have it. Real completion is now obtainable, not just proxied.

### 9.10 Supplemental pulls written (`11-supplemental-pulls.sql`)
- `dbo.Milestones` + `dbo.JobMilestones` — decodes numeric `CurrentMilestone`; **`Milestones.ProgressType`
  may bucket open/complete/cancelled → candidate clean job-level dead/cancelled signal** (unblocks Thread D
  at the milestone layer, alongside the workflow-status approach in §9.6).
- `dbo.vwJobsLastMileStones` — cleaner per-job completion proxy for non-crew-app shops (McClellands, Integrity).
- `worksheet.ApprovalGroup` — modern worksheet/change-order header for the supplement-timeline thread (9.7).

**Confirmed schema gaps:** no crew `Status` code lookup; **no crew capacity/scheduling/availability table
exists** — capacity (Thread B) must be *derived* from crew dates + counts, not pulled.

### 9.11 Trade analysis (new thread)
AccuLynx has three trade concepts — job trade, order trade, crew trade. **We care about the ORDER trade**
(the trade attached to the production unit; confirm wording). Order trade = `02orders.TradeID`.
- Metrics per company/archetype: order volume, dollars, cycle-time (approval→start, approval→completion),
  and reopen/rework rate — **broken out by trade** (Roofing, Gutters, Siding, Repair, Dumpster, QC, etc.).
- Question: does trade mix explain cross-company differences in cycle time / completion coverage?
- **Trade source RESOLVED (2026-07-09):** `OB_Order.TradeID` (GUID) → **`dbo.TradeManagers.TradeManagerID`**,
  `TradeManagers.Name` = trade label. "Trade Manager" is AccuLynx's **custom-trade system**, so trades are
  **per-company** objects (has `CompanyID`) — which is why order TradeIDs had **0/200 overlap with `IN_Trades`**
  (`01f` all-null) and why `OB_OrderItem.TradeName` only held `CUSTOM`/blank item flags (a red herring).
  **One trade per order (mandated).** Corrected pull = `01g-order-trades.sql` (LEFT JOIN to TradeManagers).
- **Bonus discovery — `dbo.vwProductionOrders` is a goldmine view** (one row per order) that pre-resolves
  `TradeManagerName` AND carries the full status-timestamp set we need for Thread A: `ApprovedMilestoneCreatedDate`
  + `ApprovedMilestoneAge`, `MaterialOrderedCreatedDate`, `LaborAssignedCreatedDate`, `LaborCompletedCreatedDate`,
  `MaterialDeliveredCreatedDate`, `CurrentMilestone`, `TotalMaterials/Labor`, `HasMultipleOrders`, `CompletedOrdersCount`.
  Consider pulling it to collapse several manual joins (02+03+trade) into one extract.

### 9.12 Decisions locked (2026-07-09) & data status
- **Thread A start metric = BOTH** combined first-start + split material-start / labor-start.
- **Missed check-in (EventType 3/4) = DROPPED** as a KPI (crews skip the step; not a no-show signal).
- **Completion per company** per §9.8/§9.9: crew-app `LatestCompleteDate` for Guns N' Hoses (83.9%) & other
  crew shops; overall `completed`/`delivered` event for financials/combined shops; **no completion metric for McClellands.**
- **Data in hand:** 01–09 (44-day window), 10a (crew-app completion view), 10b (crew-app events, EventType decoded),
  01g (order trades via TradeManagers — real names, in).
- **Chosen Thread-A backbone:** `12-production-orders.sql` (`vwProductionOrders`, pending export as 12.csv) —
  pre-resolved trade + status timestamps + order-level approved anchor, aligned 1:1 to 02orders' population.
- **Data pending/failed:** 10c (empty, dropped); 11a/b/c (milestone dict + cancelled/dead + worksheet detail — did
  not run, retry later); 12.csv (to export next).
- **Cancellation thread (D):** still blocked — no order cancellation, and job-level dead signal depends on the
  failed 11-series (`Milestones.ProgressType`) or workflow dead statuses. Deferred until that data lands.

---

## 10. Phase 1 results — Thread A (run 2026-07-09)
Backbone: `12.csv` (3,500 in-scope orders, 19 companies ≥20 orders). Outputs saved:
`threadA_archetypes.csv`, `threadA_cycletimes.csv`, `threadA_trade.csv`, `trade_normalization_mapping.csv`.

**Trustworthy result — approval→first-start (uniformly defined, ~70% coverage, cross-company comparable):**
TEC Western PA 4.0d (benchmark) · Bigfoot-Orlando 6.5 · Exterior Co 11.0 · Moss 12.6 · Guns N' Hoses 15.4 ·
Lifetime 15.6 · A-R LLC 21.7 · McClellands 27.7 · Ace Pro 30.0. Overall median 14.6d (p25 6, p75 31.5).
→ **Crew-calendar shops start faster than financials-combined shops.**

**Directional only — approval→completion:** overall 28.6d median BUT 37.8% censored (no completion signal),
uneven (Integrity 67%, Colony-Atlanta 65% censored). Colony-Atlanta "166d" = small-N/censoring ARTIFACT, ignore.
Completion definition differs by archetype (crew-app vs order-event) → compare WITHIN archetype only, not across.

**Key caveats locked for all downstream work:**
1. **Trade mix confounds company comparison** — GNH Roofing starts 6.8d vs its QC 32.2d; A-R is 89% Roofing,
   GNH carries heavy Dumpster/QC/Material-Run. **Cross-company KPIs must be trade-controlled.**
2. First-start = the clean comparable KPI; production-time = within-archetype/directional until window widens.
3. Negative-day starts (pre-approval mobilization) real: Bigfoot 15.6%, TEC-Hartford 20% — surface, don't drop.
4. McClellands: 0% on every completion signal — footnote/exclude from completion roll-ups, never report as 0.
5. Trade normalization must keyword-match the FULL raw string (Ridge Valley bug: naive dash-truncation → 90% "Other").
6. Small-N tail (15 locations, 76 orders <20 threshold) excluded — surface as coverage gap if "all locations" asked.
7. **Completion-marking LATENCY bias:** office-marked completion (financials/order-record shops) logs "when someone
   entered it," not "when the crew finished" — so faster-looking completion may be attentive data entry, not faster
   work. Crew-app completion (field-captured, e.g. Guns N' Hoses) is near-real-time and lower-lag. Do NOT compare
   completion across the two capture modes as if equivalent. This latency gap is itself a client deliverable: it maps
   which companies have trustworthy completion capture — a prerequisite for the client's clean-data + predictive-scheduling goal.

---

## 11. Trade archetypes & comparability (run 2026-07-09)
Two independent axes now established: OPERATING archetype (how tracked: crew-app vs office-record, §4/9) and
TRADE archetype (what business). Outputs: `trade_mix_by_company.csv`, `trade_archetypes.csv`, `trust_matrix.csv`,
`comparability_summary.csv`, `gnh_trade_breakdown.csv`.

**Trade archetypes (peer groups for comparison):**
- Pure Roofing (7): A-R LLC, A-R St.Louis, Arrowhead, Colony-Atlanta, Golden Group, Integrity, Lifetime
- Roofing+Ancillary (4): Ace Pro, Bigfoot, Bigfoot-Orlando, Ridge Valley SWFL
- Full Exterior (4): Moss, Moss-Cincinnati, McClellands, Ridge Valley Raleigh
- Full Exterior + Logistics Hybrid (3): TEC Western PA, TEC-Hartford, The Exterior Company
- Labor/Logistics-Only (1): Guns N' Hoses — **pure zero-material labor sub**, 58% logistics (Dumpster/Material Run/QC/Repair);
  $ lives in `HasMoney`, NOT TotalLabor/TotalMaterials (which are $0) → GNH $-analysis needs a different source.

**Trust verdict (the discipline):** TIME-TO-START = the only cross-company-comparable metric (HIGH at 16/19).
TIME-TO-ORDER = HIGH for material shops except A-R LLC (5.1% coverage — real capture gap). TIME-TO-COMPLETE =
comparable in ZERO archetypes (office-marked→LOW by design; crew-app per-trade coverage ~0). **Completion is blocked
on capture quality, not trade grouping — this is THE gate to predictive scheduling.**

**Comparable now (trade-controlled Roofing approval→start medians):** Pure Roofing 8.6–21.5d (Colony-Atlanta 182d = artifact,
ignore); Roofing+Ancillary 6.5–12.4d + Ace Pro 40.6d (real slow outlier, 97% cov); Full Exterior 11.5–27.7d (McClellands slowest);
Hybrid 1–3d (**verify Roofing-specific, not logistics-blended**). GNH not cross-comparable (sole member).

**Trust is per (company, TRADE, metric) — NOT uniform per company:** TEC WPA captures ~0% of Roofing completions via app
(its app data is logistics trades); GNH captures Dumpster/QC 61–84% but Siding/Gutters 12–26%. Assess trust at that grain.

---

## 12. Completion-capture quality map (run 2026-07-09) — the predictive-scheduling gate
Outputs: `completion_capture_map.csv` (55 cells), `completion_latency.csv`, `completion_fix_recommendations.csv`, `tec_start_verification.csv`.

**REFRAME:** office-marking latency is modest where measurable (Moss 1.65d median, TEC WPA 0.45d, Exterior ~same-day).
The real problem is **coverage + single-sourcing**: crew-app and office completion signals **co-occur on only 2.5% of orders
(89/3,500); for 15/19 companies they NEVER co-occur** → the two systems track disjoint order populations, so completion is
almost always a SINGLE unverified source, and often absent. No cross-validation exists anywhere.

**Capture landscape:** 4 GOOD / 18 OFFICE-LAGGED / 17 PARTIAL / 16 POOR cells.
- FIELD-VERIFIED (GOOD) = ONLY Guns N' Hoses logistics (Dumpster 85%, QC 84%, Material Run 62%).
- POOR/blackout (0% either signal): Golden Group, Lifetime, Colony-Atlanta, Bigfoot (both), McClellands (all trades ≤25%).

**TEC start finding RESTATED as Roofing-specific (verified):** TEC WPA Roofing-only **1.0d** (N=64, 95% cov), Exterior **2.0d**
(N=37, 92% cov) — the earlier all-trades medians (8–14d) UNDERSTATED roofing speed; slow ancillary trades (Repair 69–145d,
Siding 100d — verify real vs small-N) dragged them up. TEC WPA & Exterior = defensible fast-roofing benchmark.

**PRESCRIPTIVE TIERS (the client deliverable):**
- Tier 1 — build completion process from scratch (~0% capture): Golden Group, Lifetime, Colony-Atlanta, Bigfoot (LLC+Orlando).
- Tier 2 — poor capture, adopt crew-app: McClellands, A-R St.Louis, Integrity.
- Tier 3 — office-only single-source, add field verification: TEC WPA, Exterior, A-R LLC, Ace Pro, Moss, Ridge Valley-Raleigh, TEC-Hartford.
- Tier 4 — healthy/field-verified: Guns N' Hoses logistics (extend to its Gutters/Siding, 12–26%).

---

## 13. ANCHOR-INTEGRITY problem (run 2026-07-09) — load-bearing caveat
**The Approved milestone is NOT placed at a consistent process point across companies**, so approval→start is
NOT a comparable operational-speed metric cross-company. Evidence (Roofing orders, `order-created − approval` gap):
- **Go-time approvers** (approve = create order = start, all batched): TEC Western PA 0.4d, The Exterior Company 0.5d
  → their "1–2 day start" is an artifact of WHEN they stamp approval, not mobilization speed.
- **Early approvers** (approve weeks before the production order exists): Integrity 22d, Lifetime 15.7d, Ace Pro 36d
  → their approval→start IS real elapsed time.
- Mixed: A-R LLC approves at order-creation (0.7d) but schedules 3 wks out (start 21d); GNH 6.8d.

**Consequence:** TEC's 1d vs Integrity's 21d are different clocks — do NOT rank companies on "speed" via approval→start.
**RETRACTION:** earlier framing of TEC WPA/Exterior as a validated "fast roofing benchmark" is withdrawn — unproven.
Even `created→start` varies (TEC ~0, A-R ~20), so no single two-event gap is apples-to-apples.

**Fix / priority:** get the `11`-series `JobMilestones` history working (contract-signed → prospect → approved
timestamps) to map each company's process SHAPE and either pick a consistent anchor or segment by approval-placement.
Until then: within-company trends OK; cross-company absolute-speed comparison is UNSAFE. This is now the top data need.

---

## 14. Cash-cycle plumbing (run 2026-07-09)
Outputs: `money_plumbing_schema.csv`, `cashcycle_firstpass.csv`; pull written `13-cashcycle-money.sql`.
- **`HasMoney` (12.csv/vwProductionOrders) = job-level money-received AMOUNT** (=`08.MoneyReceived`), not a flag.
  **GNH-safe revenue rule: use `HasMoney`/`08.MoneyReceived`, never order `TotalMaterials/Labor`** (generalizes to labor/logistics shops).
- **`HasPayment` does NOT exist** in the schema. `worksheet.InvoiceCache` (`AmountCollected`+`PaidDate`) = best unpulled dated-money source.
- **The 44-day payments clip was SELF-INFLICTED (our WHERE clause), not a table limit** → `13-cashcycle-money.sql`
  query A re-pulls JobPayments at ~7 months (fixes timing censoring); query B = worksheet.Invoice/InvoiceCache dated cross-check.
- **collection_ratio = MoneyReceived/ApprovedContract is ANCHOR-INDEPENDENT → comparable cross-company:**
  Integrity 0.81 · GNH 0.50 · TEC WPA 0.45 · Moss 0.41 · McClellands 0.33.
- **A-R LLC 0.00 was a FALSE ALARM (corrected):** A-R actually received $4.35M in-window (07, IsPaid=False) — MORE than
  Moss ($2.8M). The 0.00 came from `08.MoneyReceived` NOT reflecting A-R's receipts that `07` plainly shows. → **`08.MoneyReceived`
  is unreliable (at least for A-R); base collection metrics on `07`/`13a` (JobPayments received side), NOT `08`.**

### 14b. Cash-cycle COMPLETE — 13a/13b in (run 2026-07-09)
`13a.csv` (73,279 rows, JobPayments) confirmed WIDER window **2025-12-01 → 2026-07-08 (~7mo)** — the self-inflicted clip is fixed.
`13b.csv` (14,768 invoices w/ InvoiceCache: `PaidDate`, `AmountCollected`; note `PaymentReceivedDate`/`RecordedDate` empty).
- **A-R correction CONFIRMED on trustworthy source:** A-R received **$15.36M / 904 jobs**, collection ratio **0.50** (peer-normal). `08.MoneyReceived` artifact, closed.
- **COLLECTION RATIO = the clean anchor-independent cash KPI** (received `13a` IsPaid=False / approved `06`): GNH 0.50 · A-R 0.50 · Ace Pro 0.50 · Lifetime 0.49 · Moss 0.42 · Exterior 0.41 · TEC WPA 0.35 · McClellands 0.33 · Integrity 0.33. Clusters 0.33–0.50 (≈⅓–½ of approved value collected on active book).
- **Payment TIMING is anchor-polluted** (same as start-timing): % paid BEFORE approval is high — GNH 43%, Integrity 74%, Ace Pro 30% (deposits precede the approval stamp). approval→payment NOT cross-comparable; collection ratio IS.
- **NEW FLAG: Bigfoot collection ratio 0.00** — approved contracts but ~$0 received in 13a; verify (real uncollected vs capture gap, like the A-R phantom).
- Timing (clean cohort, approval inside window): median approval→1st-payment ~1 day; **negatives for GNH/Integrity (−1d)
  = deposits before approval → same anchor-integrity issue as §13.** Truncated-cohort 37d figure is a window artifact, do not report.

### 14c. Collection ratio RESOLVED (2026-07-10) — directional, not a hard KPI
Consolidation surfaced a 3-way disagreement (08-based vs 13a-based vs job_collection_detail). Resolved:
- **`08.MoneyReceived` under-reports receipts for EVERY company** (08÷13a = 0.27–0.87; A-R worst at 0.27). Not just A-R —
  systemic. Ledger (`13a` IsPaid=0) is the sole source of truth; all 08-based collection figures deprecated.
- Single authoritative source persisted: `analysis-outputs/collection_ratio_authoritative.csv` = median(received[13a] ÷ approved[06]) per job.
- **Ratio is DIRECTIONAL — method/window-sensitive** (13a ~7mo payments vs all-time approved) → absolute values wobble
  (Integrity 0.33↔0.81↔1.00 across methods). Cluster ~0.3–1.0. **Bigfoot 0.00 is real**: per-job MEDIAN 0 (most jobs
  no in-window payment) vs AGGREGATE ~0.52 — median≠aggregate. **Before any client cash KPI: re-run as ONE lifetime-matched
  query (received-to-date ÷ approved-to-date).** GNH crew-app completion pinned to **59.8% order-level** (14f).

## PRIORITY DATA NEEDS (Phase-2) — WINDOW ASSESSMENT (2026-07-09)
The core order/production pull is a ~44-day ACTIVITY window. This hurts TIMING/RATE metrics (heavy right-censoring,
no throughput/seasonality, in-flight-biased sample) but NOT structural findings (archetypes, capture mode, trade mix,
cancellation gap, money plumbing are all robust). Widening is the top accuracy upgrade. Priority:
1. **Orders `02`/`12` + status events `03` → 12 months** — #1: kills censoring, unlocks throughput/seasonality,
   representative cycle-times. One-line window change (OR-activity logic already handles backfill).
2. **Milestone history `11` → 12 months** — resolves anchor-PLACEMENT (§13); `11-milestones.csv` currently 44-day.
3. **Workflow statuses `05` → 12 months** — completion coverage + dwell times.
4. **`Companies.Created`** (tiny lookup) — cleanly answers new-vs-established; retires the guessing (see below).
5. `13-cashcycle-money.sql` already widened to ~7mo (§14b). Skip re-widening `04` CDC unless retention extended.

**New-vs-established companies:** small companies split — MANY are likely new (first order 2026: Colony Dallas/Tampa,
TEC Delaware, Golden Group, Bigfoot-Orlando, A-R KC/St.Louis, TEC-Hartford) but SOME are old low-volume branches
(TEC Connecticut Jul'25, TEC Maryland Sep'25, Exterior-Allentown/Retail). `first_order` is window-confounded (lower
bound, not onboarding date) → need `Companies.Created` to confirm. NOTE: zero-financial ≠ new — GNH/Lifetime/Golden
$0-materials is the labor-only MODEL, not newness.

---

## 15. Milestone data + refined completion model (run 2026-07-09)
Data in: `11a.csv` (milestone dictionary), `11-milestones.csv` (16,354 job-milestone transitions, 44-day windowed).
Outputs: `workflow_status_usage_by_company.csv`, `completion_mode_refined.csv`, `mcclellands_deepdive.csv`, `workflow_production_timing.csv`.

**MILESTONE DICTIONARY (decodes `08.CurrentMilestone` & `12.CurrentMilestone`):**
`1 Lead · 2 Prospect · 3 Approved · 4 Completed · 5 Invoiced · 6 Closed · 7 Dead · 8 Deleted`.
ProgressType buckets: 1={Lead,Prospect} pre-sale · 2={Approved,Completed} production · 3={Invoiced,Closed} billing · **4=Deleted · 5=Dead** (the cancel/dead buckets).

**COMPLETION MODEL REFINED TO 3 MODES (supersedes §12's 2-mode tiering):**
- crew-app (field): Guns N' Hoses only.
- **workflow-status (job M4): Lifetime 73.8%, Bigfoot 51.4%, Bigfoot-Orlando 35.3%, Golden 30%, Colony-Atlanta 25%, McClellands 25%** — these were WRONGLY tiered "no capture/build from scratch" in §12; their completion lives in WF_JobStatuses, not orders. **CORRECTION.**
- order-status: Moss, A-R LLC, Integrity, TEC WPA, Exterior, Ace Pro, Ridge Valley (order LaborCompleted/Delivered, 49–77%).
- 5 companies use ZERO workflow (pure order-only): A-R LLC, A-R St.Louis, Arrowhead, Ridge Valley Raleigh & SWFL.
- BOTH layers (cross-validation candidates): Moss, Moss-Cincinnati, Integrity, McClellands.
- Quirk: M3 "In Production" statuses often skipped (Bigfoot goes 2→4); discipline appears at M4 completion, not M3.

**THREAD D (cancellation) — REOPENED/BLOCKED (corrected 2026-07-09):** Earlier "production never cancels" was WRONG
reasoning — it measured the Dead milestone, but per Corey **Dead is LEAD-STAGE ONLY; post-lead kills are "Cancelled,"
a different concept.** Investigation found: **NO canonical Cancelled state exists** — no "Cancelled" milestone (dict has
none), no `Jobs.IsCancelled`/`CancelledDate` field (Jobs has only CurrentMilestone/QBSyncStatus/BalanceSheetStatus),
and `AccountCancellation*` tables are AccuLynx-billing-StoneGrove noise. Cancellation is captured ONLY via optional
per-company workflow statuses (`CXL/Postponed` M2, `Cancellation Fees` M5, `DEAD`/`Canceled Appointment` M1) — and only
**2 order-jobs** touched any in-window. **Conclusion: production cancellation is NOT reliably captured anywhere** →
Thread D blocked by a data-capture GAP, not by absence of the phenomenon.
**PRESCRIPTIVE FINDING (serves the opinionated-AccuLynx agenda):** AccuLynx has no first-class post-approval
"job cancelled" state, so customers cannot analyze production cancellation/churn. Product/data gap worth surfacing.
(Rough proxy if ever needed: all-orders-deleted `OB_Order.IsDeleted` per job — noisy, not a real fix.)

**ANCHOR:** milestone Approved(3) == `12.ApprovedMilestoneCreatedDate` 100% same-day (n=620) — value triple-validated.
BUT 11-milestones is 44-day-windowed (0 order-jobs had both Prospect+Approved in-window) → anchor-PLACEMENT problem (§13)
UNRESOLVED; needs the wider milestone pull above.

**Workflow production timing (directional, small N):** T0→first-M3 ≈ 0d (approval-coupled, same anchor issue, 0% negatives);
M3→M4 duration: Colony 6.2d, Lifetime 19.4d, Moss-Cincinnati 23.0d.

---

## 16. WIDER-WINDOW re-run + Phase-1 close (run 2026-07-09, on 14a–14e ~3.5mo)
Outputs: `anchor_lifecycle.csv`, `anchor_placement.csv`, `company_tenure.csv`, `completion_mode_wide.csv`,
`threadA_cycletimes_wide.csv`, `firmed_up_summary.csv`.

**ANCHOR PROBLEM RESOLVED — by segmentation (§13 closed).** Wider milestones exposed approval placement:
approval→start spans 1–291 days (290×), driven by WHEN companies stamp Approved, not speed. Compare ONLY within:
- **Group A go-time approvers** (Approved≈start; approval→start IS a valid speed proxy): TEC WPA (1d), Exterior (5d),
  Bigfoot LLC/Orlando (5–6d), TEC-Hartford (6.5d), Guns N' Hoses (6.8d), Arrowhead. (Some negative starts = production before approval logged.)
- **Group B mixed (7–15d):** Ridge Valley SWFL/Raleigh, Golden, Moss/Moss-Cincinnati, Lifetime.
- **Group C early approvers (19–41d real sales gap):** Integrity, McClellands, A-R LLC, A-R St. Louis, Ace Pro.
- **Do NOT rank across groups.** TEC WPA fast-start is real WITHIN Group A (the defensible version of the earlier retracted benchmark).

**COMPLETION FIRMED UP:** McClellands N/A→**40% via workflow M4** (median ~62d) — the un-measurable company is now
reportable-directional. Golden Group 0→31%, Arrowhead→55%. Order-status shops tightened (Ridge Valley SWFL +10→64%,
Raleigh 78%, Moss 67%, TEC WPA 74%, A-R 77.5%) as censoring dropped.

**RESOLVED — crew-app widened (`14f`, supersedes 10a):** Guns N' Hoses crew-app completion = **59.8%** on the
consistent wider window (the 48.4% was the stale-10a artifact; 71.4% was the narrower, more-optimistic set — 59.8% is
the representative number). **Crew-app COMPLETION is GNH-only** — every other crew-scheduling company is ≤13% (Bigfoot 13%,
TEC WPA 4.8%, Exterior 3.9%, Lifetime/Bigfoot-Orlando 0%): they SCHEDULE crews but COMPLETE via order-status/workflow.
Confirms the 3-mode model — "schedules crews" ≠ "completes via crew app." Use crew-app completion for GNH only.

**TENURE ("small=new" REFUTED):** only Arrowhead genuinely new (5.5mo). Small offices (TEC Maryland 110mo, TEC Connecticut
98mo, A-R Commercial 137mo) are OLD low-volume branches. McClellands = fast-ramp (6mo, 311 orders, 2nd-highest volume).

**DATA-QUALITY EXCLUSIONS:** A-R Commercial = 1 job / bulk-imported single approval date (237d median meaningless) — EXCLUDE.
TEC Connecticut 89% anchors pre-2026 (stale) — flag, don't report day-counts. New small offices: report coverage, not medians.
Minor: 7.28% of 14e StatusIds don't map to a MilestoneId; 10 new TradeNames need adding to the normalization map.

## REMAINING (small):
1. Re-pull `10a` crew-app at wider window (@start=2026-03-25) → fixes GNH completion consistency. Last data loose end.
2. Extend trade normalization map for 10 new labels; investigate 160 unmapped workflow StatusIds if workflow dwell matters.

## 17. Job classification layered (15-series in, run 2026-07-09)
Defaults (IsGlobal): Category {1 Residential, 2 Commercial, 3 Property Management}; WorkType {1 Insurance, 2 Repair,
3 Retail, 4 Warranty, 5 New, Inspection…}. Coverage on order-jobs: category 97%, worktype 96% — clean.
- **CATEGORY is a non-differentiator:** every big company is 93–100% Residential; Commercial is a thin uniform ~3–4%
  slice (A-R Commercial the lone commercial-heavy branch, already excluded). Residential/commercial does NOT explain company variation.
- **WORK TYPE mix varies hugely by company:** Insurance% 0→86% (TEC WPA 86, Exterior 73, Lifetime 51, A-R 39, GNH 34;
  Moss/McClellands/Ridge Valley retail/repair; Integrity 81% New). This LOOKED like the explanatory variable.
- **TESTED & REFUTED (within-company controls, run 2026-07-09):** work type does NOT explain the company/archetype
  performance differences.
  - Insurance-vs-Retail collection gap (pooled 0.55 vs 0.80) is a **COMPOSITION ARTIFACT** — within every company with
    both, Insurance = Retail to 3 decimals (A-R 1.0/1.0, GNH 0.50/0.50, Moss 1.0/1.0). No ACV/depreciation collection lag.
  - Insurance-vs-Retail cycle time: NO consistent direction (within-company Δ flips −26→+19.5d across 6/7 companies).
  - "TEC fast" SURVIVES conditioning: insurance-only, TEC 8d start vs Moss 31 vs GNH 33 → a real company effect, NOT an
    insurance illusion (my earlier "TEC = insurance effect" guess was WRONG). [Anchor-placement still confounds cross-company timing.]
- **What work type DOES explain = structural job COMPOSITION:** Insurance = materials-dominant (68% of $) + multi-order
  (2.65/job); New = ~pure roofing (81%), 7 companies; Repair = leanest (1.4/job). Ties to billing lens: insurance = more
  material orders = more AccuLynx material-cut revenue. Use work type as a DESCRIPTIVE segment, not a performance explainer.
- Data fact: this tenant has ZERO multi-worktype jobs (schema allows many-to-many; unused here). GNH's uniform 0.50
  collection across worktypes = payment-window artifact (13a ~7mo), flag before quoting.

## COMMERCIAL vs RESIDENTIAL — segmentation axis (down the line)
Commercial jobs are structurally different (ONE job = many phased orders) and NOT comparable to residential (many
1–2-order jobs) on orders-per-job, cycle time, or $. A-R Commercial (1 job / 27 orders) is the pure case — excluded not
as bad data but as a different SEGMENT. **112/2,289 jobs have ≥6 orders** (commercial-signature) portfolio-wide, so
commercial work lurks inside nominally-residential shops. BUT orders-per-job is CONFOUNDED — also inflated by GNH's
labor/logistics task-splitting (69 big-order jobs, its model not commercial) and TEC's multi-trade full-exterior work.
**CORRECTION — explicit classification DOES exist (was missed in original pack):** `dbo.JobCategories` +
`dbo.JobJobCategories` (Residential/Commercial) and `dbo.WorkTypes` + `dbo.JobWorkTypes` (Insurance/Retail) —
clean lookup+bridge, many-to-many, per-company-custom + global (`IsGlobal`). Pull written = `15-job-classification.sql`
(→ 15a categories, 15b worktypes, 15c job→cat bridge, 15d job→worktype bridge). This SUPERSEDES the orders-per-job
inference — segment commercial/residential and insurance/retail directly once pulled. (`JobDetails.InsuranceCompanyID`
corroborates insurance.) Note: orders-per-job is still a useful *structural* signal but classification is the clean cut.

## 18. Order-level "ready to build" gate — worksheet sections by trade (opened 2026-07-13)
User-directed new thread (internal presentation phase). Job-level gates (Approved milestone, workflow stages) don't
capture "this ORDER is cleared to build." Schema supports a per-order gate:
- **`worksheet.SectionCache`** = per-section `TradeId` + `ApprovedPriceTotal/ApprovedCostTotal` + RCV/ACV/Depreciation
  (+Approved variants), `ApprovalGroupId`, `JobId` → join to `OB_Order.TradeID` via `TradeManagers` within the job =
  order's OWN approved value (not job blanket 06 total).
- **`worksheet.ApprovalGroupStatus`** (+`ApprovalGroupStatusType` lookup) = per-group approval timing.
- **Estimates**: `dbo.EST_Estimates` (IsPrimary, Version, `UseOrderPricing`) + legacy `EB_Estimate` → estimate-vs-order
  behavior per company.
- 06 fact: 96% of jobs have exactly ONE approval group ("Worksheet"); rest are amendments (Change Order 386,
  Supplement 52) → section is the right grain; amendments = supplement timeline (ties to §9.7).
- **Pull written: `16-worksheet-sections.sql`** (16a sections, 16b status history, 16c estimates, 16d EB counts). NOT yet run.
- Verify on run: (1) SectionCache.TradeId ∩ TradeManagers.TradeManagerID > 0; (2) % sections trade-tagged per company
  (adoption metric for scorecard); (3) same-trade multi-order jobs need an allocation rule (GNH task-splitting).
- Proposed derived gate: trade section approved + deposit received (per-company config) + crew scheduled ⇒ per-order
  "green light" — the opinionated replacement for job-level workflow completion gating. Presentation: STORY.md Part 3.

## 19. Order SIZE (physical) + estimate->order flow (opened 2026-07-13)
Question: can we size an order from DB data, given $ is confounded by pricing? Findings:
- **Crew span is NOT a size proxy** — roofing installs booked as ~1-day blocks (median 1.0d, p25 0.4/p75 1.0, n=1,306 with spans of 2,613 roofing orders, 14d).
- **Material $ spreads** (roofing p25/med/p75 = $2.1k/$4.0k/$6.0k, n=1,178) — usable for WITHIN-company tiers only.
- **Right ruler = `OB_OrderItem.CalculatedAmount` + `CustomerUnit` ('SQ' = squares)** — physical, cross-company-comparable.
  `EB_EstimateItem` has identical shape + same `MaterialChargeID`/`LaborChargeID` catalog refs.
- **No estimate->order FK exists.** Explicit link is estimate->WORKSHEET only (`worksheet.Item.EstimateSectionItemId`);
  worksheet->order is trade-level (§18). Estimate-vs-order size = catalog-charge matching per job, not a join.
- **Pull written: `17-order-items.sql`** (17a order items, 17b estimate items). NOT yet run. Verify: CustomerUnit spellings;
  % orders WITH line items per company (adoption metric — overridden-total orders are dark); EB_ vs EST_ system usage (16d).
- Known trap re-confirmed: `OB_OrderItem.TradeName` is an item-type flag, not the trade.

### 19b. Units correction (2026-07-13): order items are in ORDERED units, not squares
- `OB_OrderItem` quantities are in the ordered unit (shingles = bundles, typically). Do NOT assume 'SQ'.
- **Conversion is stored, per line: `dbo.OB_Charge` (ChargeID = OB_OrderItem.Material/LaborChargeID) carries
  OrderUnit vs CustomerUnit + `UnitFactor` + `WasteFactor`.** Catalog source of truth: `CAT_Products`/`CAT_Labor`/
  `CAT_Skus` (OrderUnit vs EstimateUnit, UnitConversion, OrderUnitQty/EstimateUnitQty); ABC dictionary:
  `ABC_Skus.EstimateUOM/OrderUOM/EstimateConversionFactor`.
- Method: normalize every convertible line to estimate units (squares) via UnitFactor; WasteFactor lets ordered-qty
  be decomposed into roof size + waste. Custom lines without ChargeID are unconvertible → report native unit + coverage.
- `17-order-items.sql` updated with 17c (OB_Charge) and 17d (CAT_Products/CAT_Labor) pulls.

### 18c. 16a-c RESULTS (run 2026-07-13, subagent; outputs: worksheet_section_adoption.csv,
### section_order_join_coverage.csv, worksheet_vs_milestone_timing.csv, estimate_usage_by_company.csv)
- **Trade dictionary VERIFIED shared:** 100% of non-blank SectionCache.TradeId resolve in TradeManagers (0 orphans).
- **Tagging adoption 74.4% overall**; per-company 8%(Lifetime)–98%(A-R StL); TEC WPA 29%, Exterior 49%, Golden 59%.
- **Order→approved-value coverage: 37.5% of 4,814 orders** match a section with ApprovedPriceTotal>0 via (JobId,TradeId).
  ≥64% at 8 companies (Arrowhead 82, Bigfoot-Orl 80, A-R StL 76, Bigfoot 76, A-R 70, McC 67, AcePro 64, Golden 64);
  GNH 23% (order volume dilutes), Lifetime 5%, **RV SWFL 0 — uses NO worksheets or estimates at all** (explains its
  missing ApprovedPriceTotal/deposit gap in downpayment_by_company.csv).
- Matched (job,trade) pairs: 75.8% single-order → allocation clean for 3/4 of pairs.
- **Money reconciles:** sections sum to 06 group ApprovedPriceTotal within 1% on 96.8% of matched groups.
- **NEGATIVE result — timing:** worksheet approval (16b status 4) lands median +0.45d AFTER ApprovedMilestone (p25 0.00
  p75 0.69; recurring ~0.5d medians may be a timezone offset between sources). NOT an earlier "released to production"
  signal; per-trade gate adds money precision, not anchor timing. Status IDs seen: 1-4 plus rare 5/7/8 (13 rows, undecoded).
- **Estimates:** 32.4% of jobs 2+ non-deleted estimates; RV Raleigh reviser outlier (med 3/job, 62% multi, 18% deleted);
  UseOrderPricing is company-level binary (0% or 100%), not per-estimate; 16c.Version constant 3 (useless — use
  EstimateNumber as revision proxy); Deleted = GUID-or-blank not bool; TEC-Hartford & RV SWFL zero estimates.
- Structural gap re-confirmed at schema level (§ prev turn): NO order↔worksheet/estimate FK anywhere (OB_Order has
  ResourceLibraryID/TemplateName — orders born from templates). Only 57% of ALL orders sit in single-order (job,trade)
  pairs (76% among MATCHED pairs). Product fix: stamp SectionId/ApprovalGroupId on order at creation.

## 20. Instruction text, checklists, crew-app enablement, worksheet items (opened 2026-07-13)
Where work-content text lives (schema-confirmed): `OB_Order.ProductionNote` / `.CrewInstructions` (labor->crew) /
`.SupplierInstructions`; item grain `OB_OrderItem.Description/Note`. **FIND: `OB_Checklists` + `OB_ChecklistItems`
(via OB_Section) = per-order labor-ticket checklist WITH per-item `Completed` flag** — an unexplored granular
completion/scope signal. Job-level: `WF_JobChecklistItems` (CompletedDate). Crew-app ENABLEMENT (vs usage):
`CRAPP_Invites` (per-company status) + `CRAPP_SubcontractorSettings` (incl. SignatureRequestOnComplete).
Worksheet content = `worksheet.Item` (Title/Description/Quantity/TradeId) — VERSIONED (RevisionDate,
PreviousVersionId) unlike SectionCache (LastEdited==Created on 100% of 16a rows — cache useless for change detection).
**Pull written: `18-notes-checklists.sql`** (18a note coverage, 18b text samples truncated, 18c checklists,
18d crew-app enablement, 18e worksheet items + revision volume). NOT yet run.
Current-data fact: crew-app USAGE = 9 of 19 in-scope companies have any 14f activity (GNH, Moss, Bigfoot x2,
Exterior, Ace Pro, TEC WPA, Colony-Atl, TEC-Hartford); enabled-but-unused requires 18d.
Question this thread serves: do notes/checklists/worksheet items describe the same "jobs to be done," and can
worksheet-item revisions (change events) be tied to scheduled orders (change-awareness vision, §prior turn).

## 21. PROVEN: worksheet changes during/after production (run 2026-07-13)
Output: analysis-outputs/worksheet_change_during_production.csv (06 x 14d x 16b).
- 06.LastEditedDate is LIVE (84.7% differ from Created) — unlike SectionCache (§20).
- **90% of amendments created AFTER first crew start** (62% during work, 28% after last completion mark; 10% before).
  155 amendments / 132 worked jobs. Golden 42 amendments vs 45 orders(!), Moss 39, Lifetime 36, A-R 19.
- 16.9% of original worksheets edited after first crew start (343/2,030; 135 post-completion-mark).
- 25.5% of approval groups re-approved 2+ times; 36% of groups on worked jobs have latest approval AFTER crew start.
- Caveats: during/post split approximate (office-paperwork completion marks; unmarked jobs counted "during");
  group LastEdited may include status churn.
- Notes context (§20 results): checklists = ZERO adoption account-wide; ProductionNote dead (9 orders); ALL instruction
  text lives in CrewInstructions (60-65% genuine scope; per-company coverage in notes_checklist_coverage.csv);
  SupplierInstructions empty everywhere — superseded by structured OrderDeliveryDetails (delivery method/window/address).
- Deck: STORY.md Part 3 new section "One job, two descriptions — and the money moves while the crew works".
- Product chain implied: section->order link -> generate crew scope from worksheet items -> checklist as byproduct ->
  per-item field completion -> change-awareness loop. USER-CONFIRMED product facts: order items importable from estimate;
  order templates; order (or free-form) importable INTO worksheet — so alignment at creation exists; drift is the gap.

## 22. AUDIT PASS (2026-07-14) — four parallel verification agents vs analysis-outputs/ + raw extracts
Overall: STORY.md reproduces from sources almost everywhere (all 19-row tables, funnels, buckets, deposits,
766/7d material lead time, GNH app splits, amendment stats all verified to rounding). Corrections applied to STORY.md:
- **RETRACTED: "Ridge Valley SWFL uses no financial worksheets or estimates."** FALSE — SWFL has 247 worksheet
  sections (74/75 jobs, approved money) + 357 estimates (51/75 jobs) in 16a/16c under spelling
  "Ridge Valley Exteriors, LLC. - SWFL Operations" (analysis filtered on "Inc."; 18a aliased this variant, 16a/16c didn't).
  Real cause of uncomputable deposits: **SWFL and Arrowhead are wholly ABSENT from the 06 extract** (0 of their
  16a approval groups appear in 06.csv) — extract-coverage gap, needs re-pull/investigation, not a business fact.
- CDC reschedule retention is **~5 days** not ~8 (04.csv ChangeTime span 07/03–07/07; plan already said 5d).
- "Labor $ blank everywhere" overstated: TotalLabor populated on 29% of orders (McClellands 90%, Integrity/A-R ~58%);
  blank at GNH — crew-league point survives for GNH only.
- Exclusion rationale: only TEC Connecticut is a stale-anchor exclusion; TEC Maryland + Exterior Retail are small-N
  (6/10 order-jobs per scorecard) — footnote fixed.
- Softenings: McClellands crew assignment = 1/284 not literally never; "2,289 approved jobs" is a SQL-side
  portfolio count (local extracts: 1,731–2,245) — provenance noted; GNH labor-complete unified to 1.5%;
  GNH scorecard coverage annotated order-level 60% vs job-level 45%; 2.5 workflow table denominator
  (order-bearing in-window jobs) footnoted; Colony "Upload Completed" status added; ProductionNote
  "effectively empty (18 rows/~10k)"; manual-delivery "never" claims carry thin denominators (Integrity n=4,
  McClellands n=17); 3 Holds / 5,017 marked account-wide.
- Known definitional bands left as-is (fine): GNH 60% app completion (57–63% by window), 1.7% rework (1.6–2.5%
  by denominator), GNH MR-on-install-jobs 99% (96–100% by install definition), 36% late approvals (32–36% by method).
Next: 17-order-items pull still pending (squares/sizing); then Sonnet rewrite of STORY.md into presentation
brief (BRIEF.md) — structure agreed with user 2026-07-14.

## 23. PROVEN: order sizing in squares + item adoption (17-series pull, run 2026-07-14)
Inputs: 17a (47,766 OB_OrderItem rows), 17c (120,547 OB_Charge), 17d1/17d2 (catalogs). 17b (estimate items)
came back TRUNCATED (800 rows, A-R only) AND with 100%-null charge-ID/unit columns — re-pull needed.
Outputs: analysis-outputs/order_items_adoption.csv, roofing_size_squares.csv, order_squares.csv (2,522 per-order rows).
- ADOPTION IS BIMODAL: 16/19 companies build orders from items at 80–100%; GNH (1/1,436), Lifetime, Golden = 0%
  (typed totals; structurally unmeasurable item-level). Material-bearing orders 97.3% items vs labor-bearing 53.8%.
- SQUARES WORK: computable on 1,458/2,522 in-scope roofing orders (57.8%; 74.8% excl. the dark three).
  Account median 28 SQ (IQR 18–39) — passes residential sanity. Company medians 17 (McClellands) to 36 (Arrowhead).
  Method: max positive SQ line per order (accessory lines share the SQ unit — 2nd/1st line ratio median 0.83,
  so do NOT sum SQ lines); + BD÷3 heuristic for 264 orders (~±25% risk; 46 catalog charges use 4 BD/SQ).
  OUTLIER: Colony-Atlanta median 121 SQ (raw lines 50–158) — commercial/multifamily or entry convention; segregate.
- CONVERSION MACHINERY IS A FACADE (product finding): WasteFactor = 0.0 on ALL charge lines, ApplyWaste false on
  ALL items (waste NOT back-out-able; possibly export artifact — verify); UnitFactor degenerate 1.0 on 97.75% of
  lines (only 12% of genuinely-differing-unit lines carry a real factor); catalogs hold conversions (~90% usable)
  but charge IDs overlap catalog IDs 0% and item text is empty — NO join from order line to catalog row.
  STORY.md's earlier "conversion isn't guesswork" paragraph RETRACTED/rewritten accordingly.
- ESTIMATE-VS-ORDER: A-R pilot only. Charge-ID bridge untestable (nulls). Fallback: 12 A-R jobs with SQ lines both
  sides → median ordered/estimated ratio 1.0, 50% within ±10%. Works in principle; needs clean 17b.
- Empirical unit mechanics: items stored in ORDER unit (matches charge OrderUnit 86%); where UnitFactor≠1,
  CustomerAmount is already converted (squares) and CalculatedAmount is the ordered unit (bundles; ratio ≈3.0).
- STORY.md updated: Part 3 sizing section rewritten with findings; Part 4 KPI table gained a
  size-normalized-throughput row; "Still pending" now = clean 17b re-pull + WasteFactor production check.

## 24. RETRACTION (2026-07-14, PM-corrected): cancellation & reschedule framing
User (AccuLynx PM) corrected STORY.md's intro claim "two production events have no home: a cancelled job and a
rescheduled crew" — WRONG on both halves:
- **Cancelled JOB exists in the product.** What does NOT exist is a cancelled ORDER. The 1-in-2,289 stat now reads
  as: job-level path exists but ~unused → open question whether churn is off-platform OR happens at order
  granularity (one trade dies, job lives) with nowhere to go. "Does order-level cancel granularity matter?" is a
  StoneGrove discovery question, not a product-gap claim.
- **"Rescheduled crew" is a misnomer → it's a changed LABOR ORDER** (reschedule, re-crew, re-scope): we don't
  track the diff on the labor order; CDC retention ~5d is the only trace. Broader than reschedules.
- **New framing point (user):** orders aren't linked to financials or the estimate in ANY way — own entity — so
  upstream changes can't surface downstream; manual process today. UNKNOWN whether customers lose work to this;
  treat as discovery question, not measured pain.
STORY.md updated: short-version line, intro bullets (split into two), Part 3 "Give order-level churn a home,"
change-awareness paragraph (+honest unknown), Part 4 churn KPI row.

## 25. PROVEN + REFRAMED: supplier integration is a NAME PROXY; the leakage is NO-supplier orders (run 2026-07-14)
Trigger: user (PM) — we earn the cut on INTEGRATED supplier volume; asked (a) is "integrated" programmatically
knowable, (b) who orders through us but not integrated, and what's that worth.
- **Programmatic ground truth EXISTS but isn't extracted**: dbo.SRS_Orders / Beacon_Orders / ABC_Orders
  (AccuLynxOrderID -> OB_Order.OrderID; one row = integration-PLACED order) + Supplier_OrderHistory(LiveOrder)
  + SRS/ABC/Supplier_Events. All "via integrated" figures to date = SupplierName substring matching (proxy).
  **19-supplier-integration.sql drafted** to fix this.
- **Proxy overstates**: only 62% of integrated-NAME orders carry a delivered mark (McClellands 28% on 292
  SRS-named orders — likely manual entry under an integrated name). If truly integration-placed, webhook
  (GPS + drop-off photo) should mark ~all.
- **REFRAME of "orders outside integrated suppliers"**: named non-integrated suppliers = 20 orders / ~$7K
  account-wide, ZERO SRS/Beacon/ABC trade-name variants (no Suncoast/Heritage/Allied etc.). The real bucket is
  **NO supplier attached: ~455 orders / ~$1.59M material value** — A-R LLC $644K/350, Colony-Atl $529K/19,
  Bigfoot $181K/27, A-R StL $137K/44, Bigfoot-Orl $95K/15. Where that spend lands = pull-19/discovery question.
  Output: analysis-outputs/nonintegrated_supplier_audit.csv.
- **Labor funnel denominator made explicit**: "marked complete" = % of ALL labor-bearing orders. Scheduled-only
  denominator lifts A-R 67.5→90.0, TEC LLC 77.7→90.3, TEC WPA 73.6→81.6, Moss 64.2→77.6; zero-completion
  companies stay zero. Output: labor_completed_denominators.csv.
- STORY.md edits: 2.3 materials table re-captioned (name-proxy caveat, "manual suppliers"→"no/other supplier"),
  A-R claim reworded ($644K no-supplier), 2.1 new commercial-bucket paragraph (the $1.6M one-liner), GNH
  "arguably better delivery evidence" EASED (integrated webhook has GPS+photo — parity, not advantage; user
  correction), labor-table denominator note, Part 4 A-R bullet + Still-pending updated. REMOVED per user: the
  2.2 and 2.5 "Process question for StoneGrove" call-outs (implied by the standardization framing).

## 26. PROVEN: integration GROUND TRUTH (pull 19 run 2026-07-14; 19a SRS 976, 19b Beacon 660, 19c ABC 750, 19d OrderHistory 2,384)
Output: analysis-outputs/integration_ground_truth.csv. 19d ≈ union of 19a-c (99% agree); LiveOrder all-True (uninformative).
19a-d are ALL-TIME; only 771/2,405 placed orders fall in the 14d universe — conclusions scoped to 14d.
- **Name proxy inflates adoption ~1/3**: 1,161 integrated-NAME material orders → 771 (66.4%) truly placed, 390 named-only.
  Zero false negatives (every placed order carries the name). Account-wide: 68% of 1,718 material orders carry an
  integrated name, only **44.9% truly placed**.
- Truly-placed share by company: Moss 99.5%, Ace Pro 99%, Integrity 80%, McClellands 51%, **TEC WPA 15%,
  Exterior Co 1.5%** — TEC brand NAMES integrated suppliers but places outside the integration, then hand-marks
  deliveries (76–81% of named-only). "A-R is the only manual habit" claim REVISED: manual habits = A-R + TEC brand.
- **Webhook auto-marks ORDERED (99.7%), not DELIVERED**: delivered on placed = 77.7% overall; by supplier feed
  SRS 88.3 / ABC 80.8 / Beacon-QXO 66.2. Named-only delivered bimodal: hand-markers (TEC 76-81%) vs 0%
  (McClellands, Integrity, Moss). McClellands' 28% blended rate fully explained (51% named-only QXO at 0% +
  placed half on weak Beacon feed; its "SRS-named" label in §25 was wrong — supplier is QXO).
- **$1.6M no-supplier leakage SURVIVES**: 0 of 557 no-supplier material orders appear in 19a-d.
  Second convertible bucket: 390 named-only orders (already buy from integrated suppliers; easiest conversion).
- STORY.md updated: Part 1 materials design bullet (ordered vs delivered nuance), 2.3 caption rewritten to
  ground truth (3 findings), "what this table says" rewritten (McClellands explained; manual habit = A-R + TEC),
  2.1 leakage paragraph (+390 named-only bucket), Still-pending (pull 19 closed).

## 27. PROVEN: pilot KPIs for high-fidelity markers + STORY.md restructure (2026-07-14, user-directed)
Question (PM): for the 7 companies that mark labor complete reliably (TEC x3, Moss, RV x2, A-R), can we derive the
KPIs they'd want, or does missing cancel/reschedule still block? Output: analysis-outputs/pilot_kpis_highfidelity.csv.
- SHIP TODAY: install cycle time (crew start->labor completed; 52-77% coverage; medians TEC WPA 1.0d, TEC 1.4,
  Moss 2.5, A-R 2.7, RV 7.4-7.6; artifacts 0-2%); schedule adherence (TEC median 0d lag, same-day confirmed
  82-83% within 1d for WPA/Hartford, Exterior Co next-day; Moss/A-R ~2d and RV ~6d = slippage+marking latency,
  directional); mobilization (go-time TECs only: 12-27d medians).
- STILL BLOCKED BY CHURN GAP: open-book KPIs (WIP aging, backlog, completion-rate-of-book). Open unmarked orders
  >30d old with no possible explanation: A-R 41% (17% >60d), Moss 32%/12%, Exterior Co 22%/11%. Clean books:
  TEC WPA (1% >60d), TEC-Hartford, RV SWFL. Blocker holds EVEN for disciplined markers.
- Throughput blocked by cohort-window ramp (12-43% of book approved in final 3 wks), not by habits — needs
  rolling/longer extract, no product change.
- STORY.MD RESTRUCTURE (user-directed): section 2.5 "The job file" DELETED (essentials folded into 2.3's
  "everything except the last click" bullet — company %s + same-status-different-meaning point); per-order
  green light + sizing + 16-series prose REPLACED by compact "Ideas to pressure-test in the research
  conversation" (3 bullets, each ending in an Ask); sizing REFRAMED per user: valuable but hard — ordering
  locked in the monolith, NO TEAM OWNS ORDERING, conversion machinery unpopulated, we could not do the
  conversion the designed way. Part 4 gained "We tested it" pilot-KPI subsection; document now lands on
  "what we're opinionated about + which KPIs a company like StoneGrove teaches us to build."

## 27b. User-directed cut (2026-07-14): per-order "ready to build"/green-light research idea REMOVED from STORY.md
Part 3 "Ideas to pressure-test" now has two bullets only — order size (squares) and estimate->order drift —
keeping the research conversation focused on ORDERING. The worksheet-trade-money joinability facts (37.5% /
64-82% at eight companies) remain documented in §16-era outputs (section_order_join_coverage.csv) if the
per-order-gate idea ever revives; do not re-add it to the story without user direction.

## 28. NEW DELIVERABLE (2026-07-14): per-company snapshot cards — the "we know you" layer
Outputs: analysis-outputs/company_snapshots.csv + COMPANY-SNAPSHOTS.md (presentation-ready cards, volume-desc,
7 lines each: Scale / Trades / Crews / Peak / Typical job / Mix / Distinctive). Purely descriptive — precedes
the process critique in the eventual deck.
Notables: GNH peak week 192 crew starts (typical ~58), 54% own-logistics-fleet book; Colony-Atl median 121 SQ
(commercial-scale inside a retail label); Lifetime = one sub (C&S Home Improvement) on 100% of labor, $26K
median ticket; TEC WPA & Exterior Co share top dumpster sub (Affordable Hauling ~27% at both); Golden highest
median contract $27,930; Moss-Cinci median contract $2,500 (repair-forward).
Gaps handled: contract/deposit n/a for RV SWFL + RV Raleigh + Arrowhead (absent from 06 — Raleigh newly
confirmed absent too); squares n/a where <10 sized orders; peak on approval-basis (flagged) for Integrity,
McClellands, Ace Pro, A-R StL; 18 CrewIDs missing from 01a lookup (share shown without name).
Fixed post-agent: A-R card's bogus "350 of 716" denominator → 350 no-supplier material orders / ~$644K / 78%
hand-marked. NOTE for BRIEF.md: snapshots become the warm-up section before the process story.
