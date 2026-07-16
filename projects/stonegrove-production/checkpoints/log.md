# Session log — stonegrove-production

Append-only. One entry per session: `## <date> — <one-line summary>` plus 3–8 bullets. Never
rewrite past entries. The rolling current-state doc is `session-checkpoint.md` beside this file.

## 2026-07-16 — Backfill: checkpoint convention introduced

- `checkpoints/` created retroactively. `session-checkpoint.md` was synthesized from the
  research corpus (CLAUDE.md, ANALYSIS-PLAN.md, BRIEF.md, project.json), not from a live
  session.
- No per-session history is reconstructed here. The deep chronological record is
  `research/ANALYSIS-PLAN.md` (§0–§28, append/retract discipline; on conflict the latest
  section wins). Its TL;DR + section-index header, added 2026-07-16, is the entry point.
- State at backfill: Phase 1 closed (§10–§16), audit passed 2026-07-14 (§22), §23–§28
  proven/retracted/shipped per the ANALYSIS-PLAN header.
- Schema facts were already promoted to `context/acculynx/SCHEMA-NOTES.md` under the
  `[stonegrove 2026-07-09]` tag before this convention existed.
- project.json gained a `checkpoints[]` block registering both files.
- Going forward: overwrite/update `session-checkpoint.md` and append one dated entry here at
  every check-in.
