# Session checkpoint — pick up here

Rolling current-state doc, dated **2026-07-16**. Overwritten/updated at every check-in.
**This first entry is a BACKFILL** — synthesized from the research corpus (`CLAUDE.md`,
`research/ANALYSIS-PLAN.md`, `research/BRIEF.md`, `project.json`), not written at the end of a
live session. Section references (§N) point into `research/ANALYSIS-PLAN.md`, the append/retract
source-of-truth log — read its TL;DR header first, then offset-read the sections you need.

## TL;DR

Customer project for StoneGrove (AccuLynx account 10748), a roll-up of ~33–39 sub-companies of
which 19 are analyzable. Goal: trustworthy per-company production KPIs plus a data-hygiene gap
map. Phase 1 is closed (§10–§16): Thread A cycle times, trade archetypes, completion-capture
quality map, cash-cycle plumbing. A 2026-07-14 audit pass (§22) verified STORY.md reproduces
from sources. Customer-conversation deliverables exist: BRIEF, STORY, FINDINGS,
COMPANY-SNAPSHOTS, 8 registered datasets, a draft deck. Main open work: two re-pulls (06
coverage gap, clean 17b estimate items) and churn-gap-blocked open-book KPIs.

## Decisions locked

- 2026-07-09 — The Order (`OB_Order`) is the unit of production; no parent/child order
  structure exists; the Job is the parent, orders are independent trade/task rows (§0, §2).
- 2026-07-09 — Anchor everything on the Approved milestone (`MilestoneApprovedDate`, 100%
  populated). Leads, sales pipeline, first appointment are out of scope (§0).
- 2026-07-09 — Segment first: classify each sub-company on an observed-usage archetype matrix
  and correlate within archetype; never one correlation across all of StoneGrove (§0, §4).
- Scope: 19 analyzable sub-companies out of the ~33–39 roster (§3; exact date not recorded in
  the plan header).
- Completion-signal assignments LOCKED per company (§9.8; landed between 2026-07-09 and the
  2026-07-14 audit).
- 2026-07-14 — Audit corrections applied; STORY.md declared reproducible from sources (§22).
- Per-order "ready to build"/green-light idea CUT from STORY.md (§27b) — do not re-add without
  user direction.
- §24 RETRACTION stands: cancelled JOB exists in the product (used ~once); cancelled ORDER does
  not; "rescheduled crew" reframed as a changed labor order. Both are discovery questions for
  the customer, not product-gap claims.

## Schema/domain facts learned

- 22 facts → promoted to `context/acculynx/SCHEMA-NOTES.md` (repo root), each tagged
  `[stonegrove 2026-07-09]`. Grep that tag; do not restate or rediscover them. Topics covered
  there include order/status semantics, milestone views, money tables (incl. the deprecated
  `08.MoneyReceived` caveat), location→company mapping, and the `CRAPP_*` mobile-crew-app
  family. Full derivations live in `research/ANALYSIS-PLAN.md`.
- Anchor-integrity caveat (§13): promoted in general form to SCHEMA-NOTES (companies stamp
  Approved at different process points); the load-bearing per-metric carry rule is
  project-only — apply it to every Approved-anchored metric.
- Completion-signal assignment per company (§9.8) — project-only (customer behavior, not
  schema).
- Order sizing in squares computable on 57.8% of in-scope roofing orders; the
  WasteFactor/UnitFactor conversion machinery is degenerate (§23) — project-only.
- Supplier "named" is a proxy that inflates adoption ~1/3; ground truth is pull 19 (§25–§26) —
  project-only.

## Findings so far

Numbers trace to `analysis-outputs/`; sources are BRIEF.md and the ANALYSIS-PLAN TL;DR.

- ~4,800 production orders, March 25 – July 8 2026, 19 companies. Each company picked its own
  mix of four completion-recording places (Approved milestone, order statuses, mobile crew app,
  workflow statuses). Only 2.5% of orders record completion in two places, so every per-company
  completion number is one uncross-checked habit.
- Labor funnel spread: TEC Western PA / The Exterior Company / TEC-Hartford mark 74–78% of
  labor complete same-day (the model process); Moss, A-R, Ridge Valley do the same 2–6 days
  behind; six companies assign crews and schedule 95–100% of labor orders then mark zero
  complete ("done" lives in a job-level workflow stage); Guns N' Hoses closes 60% in the crew
  app but reads 1.5% at the order because the app never updates the order.
- Supplier integration: 68% of material orders name an integrated supplier but only 44.9% are
  truly placed through one (~66% of named); $1.6M of material orders carry no supplier at all;
  390 named-only orders are the second convertible bucket (§25–§26, pull 19).
- Cancellation has no home at the order level; the job-level version was used once in 2,289
  jobs; changed labor orders leave no history. Framed as discovery questions (§24).
- Pilot KPIs shippable today for the 7 high-fidelity markers: install cycle time, schedule
  adherence, mobilization (§27). Open-book KPIs (WIP aging, backlog) blocked by the churn gap.
- Trust caveats: collection ratio, completion latency, and downpayment datasets are
  directional-only (see project.json trust flags); the §13 anchor caveat applies to every
  Approved-anchored metric; SWFL + Arrowhead are wholly absent from the 06 extract, so any
  money/approval finding excludes them until the re-pull (§22).

## File map

- `research/ANALYSIS-PLAN.md` — living source of truth; append/retract log §0–§28 with a
  TL;DR + section-index header (added 2026-07-16). Offset-read, never whole.
- `research/STORY.md` — narrative briefing; has its own TL;DR header; audit-verified.
- `research/BRIEF.md` — presentation brief for the StoneGrove product/leadership conversation.
- `research/FINDINGS.md` — findings doc (registered in project.json; not re-verified in this
  backfill).
- `research/COMPANY-SNAPSHOTS.md` — per-company snapshot cards (§28), paired with
  `analysis-outputs/company_snapshots.csv`.
- `analysis-outputs/` — 8 registered CSVs; grain and trust flags in project.json `datasets[]`.
  Disk is the source of truth; browser OPFS/DuckDB is unreadable to a headless agent.
- `pulls/` — 10 reference-only T-SQL files (01–15) documenting the source extract;
  non-runnable in DuckDB.
- `presentations/stonegrove-production-review.deck.json` — deck, status draft.
- `checkpoints/` — this file (rolling) + `log.md` (append-only), introduced 2026-07-16.
- Repo root: `context/AGENT-CONTRACT.md` (write contract, connector-cache rules, big-file read
  guards) and `context/acculynx/SCHEMA-NOTES.md` (promoted schema facts).

## Deliverable status

- BRIEF.md → written; one-page takeaway plus the five conversation questions in place.
- STORY.md → written; passed the 2026-07-14 audit (reproduces from sources, corrections
  applied).
- FINDINGS.md → present; state not re-verified in this backfill.
- COMPANY-SNAPSHOTS.md + company_snapshots.csv → newest deliverable (§28).
- Deck `stonegrove-production-review` → draft (per project.json).
- Datasets → 8 registered; three flagged directional-only (collection ratio, completion
  latency, downpayment).

## Open items

- Re-pull the 06 extract: SWFL + Arrowhead wholly absent — coverage gap found in the §22 audit.
- Clean 17b estimate-items re-pull still owed (order sizing, §23).
- Open-book KPIs (WIP aging, backlog) blocked by the churn gap (§27).
- Customer discovery questions (BRIEF §1): where to improve at the order level, whether
  upstream changes need to reach the order, what production events they need to track, their
  end-goal KPIs, and whether they want/can standardize (one playbook per business type?).
- Decide whether to size/pitch conversion of the 390 named-only supplier orders (§25–§26).
- Do NOT re-add the per-order green-light idea (§27b cut).
