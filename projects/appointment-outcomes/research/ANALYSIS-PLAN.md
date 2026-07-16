# Appointment Outcomes — Analysis Plan / Project Index

**Date:** 2026-07-16
**Status:** REFERENCE-ONLY. The analysis was run 2026-07-14 against the live SQL Server; the SQL pulls are preserved here, but there are zero CSV extracts on disk. Nothing in this project can be regenerated without live SQL Server access (`pulls/*.sql` are all `runnable: false`). The result CSVs listed in the FINDINGS doc lived in `~/Downloads/` and were never copied into the project.

## What exists

**Pulls** (`pulls/`, 8 files, T-SQL, aggregate-only by design — row-level pulls on these tables are prohibitively slow):

| Ordinal | File | What it answers |
|---|---|---|
| 20a | `20a-appointment-outcomes-summary.sql` | Platform-wide adoption and volume headline |
| 20b | `20b-appointment-outcomes-by-company.sql` | Usage per company |
| 20c | `20c-appointment-outcomes-definitions.sql` | Outcome definitions (seeded trio vs custom) |
| 21 | `21-appointment-outcome-adoption.sql` | Adoption by company, monthly since March release |
| 22 | `22-outcome-usage-depth.sql` | Usage depth + custom outcomes (22a/22b/22c) |
| 23 | `23-company-mrr.sql` | Company → parent-account MRR and tenure |
| 24 | `24-one-day-custom-outcome.sql` | One-day triers × custom-outcome overlap |
| 25 | `25-enterprise-mrr-usage.sql` | Top-20 enterprise MRR × usage |

**Docs:**
- `research/FINDINGS-appointment-outcomes.md` — the complete written record: schema facts (CalEvents family, seeding gotcha, MRR dedupe rule), headline numbers, segment/MRR tables, custom-outcome signal, usage archetypes, open leads. Self-contained; read this first.

**Presentations:**
- `presentations/adoption-review.deck.json` — Adoption Review deck (status: ready), built from the findings. Registered in `project.json` and in the workbench DB.

**No datasets.** `project.json` `datasets[]` is empty on purpose; there is nothing to load into DuckDB.

## Open questions (carried from FINDINGS)

- What was the June catalyst behind the 384-company first-time adoption spike?
- Per-company penetration across ALL adopters (21 ∩ 22c join) — only computed for the top 12.
- Outcome-name taxonomy clustering; branch-level usage rollup to parent accounts.
- If analysis resumes: re-run pulls 20a–25 and this time save the extracts into `analysis-outputs/` so the project stops being reference-only.
