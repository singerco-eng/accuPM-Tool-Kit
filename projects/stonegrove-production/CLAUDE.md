# StoneGrove Production — project orientation

Customer project for **StoneGrove** (AccuLynx account `10748`), a roll-up of ~33-39
sub-companies. Goal: trustworthy per-company production KPIs + data-hygiene gaps.

## Source of truth
- **`research/ANALYSIS-PLAN.md` is the living source of truth.** Read it first — it and
  `research/STORY.md` carry TL;DR headers (summary + section index); offset-read, don't read whole.
- **OPFS/DuckDB in the browser is UNREADABLE to a headless Claude. Disk is the source
  of truth.** Every dataset the app shows must exist as a CSV on disk under this project.

## Datasets (by human name → file, grain)
- **Master Scorecard** — `analysis-outputs/master_scorecard.csv` — one row per in-scope company.
- **Company Snapshots** — `analysis-outputs/company_snapshots.csv` — one row per profiled company.
- **Jobs Per Company** — `analysis-outputs/jobs_per_company.csv` — order/job counts + orders-per-job.
- **Collection Ratio (authoritative)** — `analysis-outputs/collection_ratio_authoritative.csv` — 13a-based, directional-only.
- **Completion Latency** — `analysis-outputs/completion_latency.csv` — completion-signal lag, directional-only.
- **Downpayment by Company** — `analysis-outputs/downpayment_by_company.csv` — deposit % of contract, directional-only.
- **Labor / Material Profile by Company** — `analysis-outputs/labor_material_profile_by_company.csv`.
- **Estimate Usage by Company** — `analysis-outputs/estimate_usage_by_company.csv`.

`table_name` for each dataset comes from `project.json` — **not** from any sanitize rule. Sync
applies it verbatim. This project is grandfathered **un-prefixed** (e.g. `master_scorecard`);
newer projects namespace by slug (e.g. `mlappt__…`).

The 10 reference pulls in `pulls/*.sql` are T-SQL (SQL Server dialect), **reference-only /
non-runnable** — they document how the source extract was produced, they do not run in DuckDB.

## Doctrine
Write contract, connector-cache rules, and big-file read guards: **`context/AGENT-CONTRACT.md`**
(single source — includes the append/retract discipline that preserves caveats like deprecated
`08.MoneyReceived`). Global schema facts promoted from this project live in
`context/acculynx/SCHEMA-NOTES.md`.
