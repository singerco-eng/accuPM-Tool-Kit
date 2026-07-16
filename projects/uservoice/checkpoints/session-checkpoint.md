# Session checkpoint — uservoice

Updated: 2026-07-16 (project creation).

## TL;DR
Source project created and loaded from the 2026-07-16 UserVoice admin export (18.3MB, 19,343
rows). Scrubbed per policy (4 email columns + Account Revenue dropped), normalized into
`uv__ideas` (4,638 ideas) and `uv__feedback` (4,508 records). Ready to serve slices to PM
projects and to be queried directly in the workbench after a Sync.

## Decisions locked
- 2026-07-16: UserVoice is a snapshot connector — manual export, standard connector discipline.
- 2026-07-16: scrub policy — no email addresses in the repo; Account Revenue dropped
  (untrusted; source DB / vwPCAMRRBillingSummary is the revenue truth).
- 2026-07-16: one source project; other projects take derived slices, never full copies.

## Schema/domain facts learned
- Export grain is idea × feedback-record; idea-level fields are denormalized across rows.
  About 14,800 rows carry no Feedback ID (idea/vote rows). → project-only fact.
- "Appointment Outcome" has no definition in the official reporting glossary
  (context/acculynx/reporting-glossary.md) — already noted globally.

## Findings so far
None yet — corpus loaded, no analysis run. Top-vote themes unexplored (candidate first
question for a pilot run).

## File map
- connectors/uservoice/2026-07-16-suggestions.csv — scrubbed full snapshot (32 columns)
- analysis-outputs/uv-ideas.csv — one row per idea
- analysis-outputs/uv-feedback.csv — one row per feedback record
- tools/load-uservoice.mjs (repo root) — the reusable loader

## Deliverable status
- Datasets: registered, awaiting first in-app Sync.
- Docs/decks: none (source project — analysis happens in consuming projects).

## Open items
- Run "Sync project" in the app to ingest uv__ tables into DuckDB.
- Build the votes-delta (idea velocity) artifact when a second snapshot exists.
- First pilot-run candidate question: what story do the top-voted idea clusters tell?
