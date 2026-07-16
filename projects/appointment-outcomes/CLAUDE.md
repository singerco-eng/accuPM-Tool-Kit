# Appointment Outcomes — project orientation

Feature project for the platform **Appointment Outcomes** feature (slug
`appointment-outcomes`).

## Doctrine
Write contract, connector-cache rules, and folder taxonomy: **`context/AGENT-CONTRACT.md`**.

## Reference-only data, finished deliverables
The data layer is **reference-only**: the 8 pulls (`20a`-`25`) live in `pulls/*.sql` as
browsable T-SQL (SQL Server dialect), non-runnable, and there are **no CSV extracts on disk**
(the result CSVs were consumed from ~/Downloads during analysis and never copied in —
regeneration needs the live SQL Server). `datasets` in `project.json` stays empty until
extracts land. Details: `research/ANALYSIS-PLAN.md`.

The deliverables are done despite that: `research/FINDINGS-appointment-outcomes.md` (indexed in
`docs[]`, live-read by the Documents tab) and the **adoption-review deck**
(`presentations/adoption-review.deck.json`, status `ready`) — its data slides carry their
numbers inline in props, so the deck needs no datasets to render.

## If extracts are ever obtained
Drop the CSVs into `analysis-outputs/`, add matching `project.json` `datasets[]` entries
(slug-namespaced `tableName`, e.g. `apptout__adoption`), then run **"Sync project"**.
`23-company-mrr` is a shared billing lookup and can also attach to StoneGrove Production
(`role='reference'`, zero byte duplication).

## Source of truth
OPFS/DuckDB is unreadable to a headless Claude — **disk is the source of truth**. `table_name`
comes from `project.json`, not a sanitize rule.
