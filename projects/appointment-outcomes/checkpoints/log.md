# Session log — Appointment Outcomes

Append-only. One entry per session, newest last. Never rewrite prior entries.

## 2026-07-16 — Backfill: first checkpoint, reconstructing the 2026-07-14 analysis session

- BACKFILL entry. The `checkpoints/` convention landed after this project's only analysis
  session; this entry reconstructs that session from the project files.
- 2026-07-14 (actual session): ran the adoption analysis against the live SQL Server —
  8 aggregate-only pulls (20a–25) written and executed. Result CSVs were consumed from
  `~/Downloads` and never copied into the repo; project has been reference-only since.
- 2026-07-14: wrote `research/FINDINGS-appointment-outcomes.md` (the complete written record)
  and built `presentations/adoption-review.deck.json` (status `ready`, numbers inline in
  props so it renders without datasets).
- 2026-07-14: learned the outcome schema — `CalEventOutcomes.EventId → CalEvents.EventID`
  (legacy `CalendarEvents` join matches zero rows) and the seeding gotcha (every company
  seeded its own default trio, so custom ≠ `CompanyId IS NOT NULL`).
- 2026-07-16 (this session): created `checkpoints/session-checkpoint.md` and this log;
  registered both in `project.json` `checkpoints[]`. No pull, doc, or deck content changed.
