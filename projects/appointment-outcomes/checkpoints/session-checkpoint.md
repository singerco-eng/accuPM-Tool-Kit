# Session checkpoint — Appointment Outcomes

2026-07-16 — **BACKFILL.** Written after the fact to bring this project onto the
`checkpoints/` convention. State is reconstructed from `CLAUDE.md`,
`research/ANALYSIS-PLAN.md`, `research/FINDINGS-appointment-outcomes.md`, and
`project.json`, not from a live session. The analysis itself ran 2026-07-14.

## TL;DR

- Adoption analysis of the platform Appointment Outcomes feature (released 2026-03-25),
  run 2026-07-14 against the live AccuLynx SQL Server. Analysis complete, deliverables done,
  nothing in flight.
- Data layer is **reference-only**: 8 T-SQL pulls (20a–25) on disk as browsable SQL, **zero
  CSV extracts** — the result CSVs were consumed from `~/Downloads` during analysis and never
  copied in. Nothing regenerates without live SQL Server access.
- Two finished deliverables: `research/FINDINGS-appointment-outcomes.md` (the complete written
  record) and the adoption-review deck (status `ready`; its data slides carry their numbers
  inline in props, so it renders with zero datasets).
- Open items are optional follow-ups (June-spike catalyst, full penetration join, extract
  re-pull), not blockers.

## Decisions locked

- 2026-07-14 — Queries are **aggregate-only by design** (GROUP BY server-side); row-level
  pulls on these tables are prohibitively slow.
- 2026-07-14 — Segment definitions: **habitual** = 10+ distinct usage days; **light** = other
  use in last 30 days; **churned** = no outcome in 30+ days; **never** = calendar events but
  zero outcomes.
- 2026-07-14 — **"Truly custom"** = outcome names beyond the seeded trio
  (Reschedule / No-Show / Completed). `IsSystemOutcome` / `CompanyId IS NOT NULL` do NOT mean
  customized (see seeding gotcha below).
- 2026-07-14 — MRR is always **deduped by ParentCompanyAccountID** (billing is
  parent-account level; branches share one bill).
- 2026-07-16 — Project stays **reference-only**: `project.json` `datasets[]` empty, pulls
  `runnable: false`. If extracts ever land: CSVs → `analysis-outputs/`, slug-namespaced
  `tableName` (`apptout__*`), then "Sync project". `23-company-mrr` is a shared billing lookup
  and can also attach to StoneGrove Production as `role='reference'`.

## Schema/domain facts learned

- Outcomes live in the NEW `dbo.CalEvents` family; legacy `dbo.CalendarEvents` is dead
  → in `context/acculynx/SCHEMA-NOTES.md` (carried under the mlappt provenance tag).
- `dbo.CalEventOutcomes` (EventId, OutcomeId, CreatedDate = when applied, InstanceDate for
  recurrences) joins `EventId → CalEvents.EventID`; joining to
  `CalendarEvents.CalendarEventID` matches zero rows and scans forever → project-only
  (documented in FINDINGS).
- `dbo.CalOutcomes` = outcome definitions; `CompanyId NULL` = global system row → project-only.
- Seeding gotcha: at rollout every company was seeded its OWN copies of the 3 defaults;
  11,163 companies hold exactly that trio; the global rows have 0 applications → project-only.
- MRR/seats/tenure: `vwPCAMRRBillingSummary` (one row per parent account,
  `lastBillAmount` ≈ current MRR) via `Companies.ParentCompanyAccountID`
  → promoted to `context/acculynx/SCHEMA-NOTES.md`.
- Aggregate-only rule (row-level pulls prohibitively slow)
  → promoted to `context/acculynx/SCHEMA-NOTES.md`.

## Findings so far

All figures as of 2026-07-14; July numbers are partial-month pacing, not totals.

- 16,321 outcomes applied YTD across 16,246 appointments and 880 companies. Monthly:
  Mar 56 → Apr 3,284 → May 3,267 → Jun 6,105 → Jul pacing ~8,300. Volume still accelerating.
- June spike: 384 first-time companies (2× any other month). Catalyst unidentified.
- Against the 2,347-company calendar-adoption base: 37% tried, 25% currently active (594),
  ~4% habitual.
- Adoption is shallow: median company applied 2 outcomes ever; 71% ≤5; 47% of triers used it
  exactly one day; top 10 companies = 43% of all volume. Cohort retention into July 27–48%.
- MRR (deduped by parent account; universe 4,958 billing-active accounts, $10.41M): the 10% of
  accounts engaged hold 32% of MRR; adopters skew big (habitual avg $14.8K MRR / 92 seats vs
  never $8.4K / 63). Tenure has no effect on adoption — won't self-fix via new cohorts.
- Custom-outcome signal: only 130 companies created outcomes beyond the seeded trio;
  customizers are 3.4× more likely to become habitual and retain better — **correlation, not
  causation**. 41 companies configured custom outcomes and never applied any (warm CS list).
- Three usage archetypes from outcome names: sales-disposition CRM (power users), simple
  completion logging (highest penetration, 40–60%), off-label pre-appointment confirmation.
  Penetration even among top users is 17–43% of appointments.

## File map

- `project.json` — contract; `datasets[]` empty on purpose; 8 pulls, 1 doc, 1 deck,
  checkpoints registered.
- `CLAUDE.md` — orientation: reference-only doctrine + extract-landing procedure.
- `pulls/20a…25-*.sql` (8 files) — reference T-SQL, SQL Server dialect, `runnable: false`.
- `research/ANALYSIS-PLAN.md` — project index, reference-only status, open questions.
- `research/FINDINGS-appointment-outcomes.md` — the complete written record (schema facts,
  numbers, MRR tables, archetypes, leads); self-contained, read first.
- `presentations/adoption-review.deck.json` — adoption-review deck; numbers inline in props.
- `checkpoints/session-checkpoint.md` + `checkpoints/log.md` — this handoff + append-only log.
- No `analysis-outputs/`, `connectors/`, or `context/` folders — never created.

## Deliverable status

- `research/FINDINGS-appointment-outcomes.md` → **done** (indexed in `docs[]`, live-read by
  the Documents tab).
- `presentations/adoption-review.deck.json` → **ready** (registered in `project.json` and the
  workbench DB; renders without datasets — data slides are props-inline).
- Datasets → **none by design** (reference-only decision above).

## Open items

- Identify the June catalyst behind the 384-first-time-company spike.
- Per-company penetration across ALL adopters (21 ∩ 22c join) — computed only for the top 12;
  needs the extracts.
- Outcome-name taxonomy clustering; branch-level usage rollup to parent accounts (usage was
  company-level, MRR account-level).
- CS target lists: 41 configured-but-never-used; 235 churned accounts by MRR ($752K at stake);
  low-penetration whales (Gurnee Illinois — $32.9K MRR, 6.9% penetration).
- First-session funnel leak (47% one-day users) — candidate for product work.
- If analysis resumes: re-run pulls 20a–25 against live SQL Server and this time save extracts
  into `analysis-outputs/` + register `datasets[]`, ending reference-only status.
- Promote the outcome-specific schema facts (CalEventOutcomes join, seeding gotcha) into
  `context/acculynx/SCHEMA-NOTES.md` with an apptout provenance tag — currently trapped in
  FINDINGS.
