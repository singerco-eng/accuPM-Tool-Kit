# Analysis plan — how POC effectiveness will be judged

Living source of truth for this project — append/retract, never overwrite (doctrine:
`context/AGENT-CONTRACT.md`). Created 2026-07-16 alongside `docs/POC-CHARTER.md`.

## The measures (charter §"What is measured")

The charter is authoritative; this plan operationalizes it. Effectiveness is judged on:

1. **Learning curve, per PM** — across that PM's sessions:
   - `pm.confidence` trajectory (should rise),
   - `questionsAsked` + `guideInvocations` (should fall),
   - `deckRevisions` (should fall).
2. **Acceleration** — `pm.timeSavedEstimate` per session, read as a distribution
   (self-reported, directional only — see caveats).
3. **Completion** — whether PMs run the full six-stage loop unassisted by ~session 3, read
   from the `stage[]` coverage of their entries plus owner observation.
4. **Output quality** — decks judged usable by the owner (qualitative gate, recorded in this
   project's checkpoints as sessions happen).

## Data source

`tools/export-evals.mjs` output (`evals-export.csv` / `.json`) — one row per evals-schema-v1
entry across all `projects/<slug>/checkpoints/evals.json` files. Re-export before any
analysis session; the export is derived and disposable, the per-project `evals.json` files
are the evidence. If a cut is worth keeping, snapshot it into `analysis-outputs/` with a
matching `datasets[]` entry so the workbench can load it.

## Planned cuts

- **Per-PM trends** — each metric and each pm.* answer over session index (1st, 2nd, 3rd…
  session for that PM), one small-multiple per PM. The session→PM mapping comes from the
  project slug (one pre-seeded project per PM, per the charter's cohort design).
- **Stage funnel** — count of sessions touching each of the six stages; where do sessions
  stall or stop short of Present?
- **Time-saved distribution** — all `pm.timeSavedEstimate` answers, parsed into rough hours
  where possible, shown as a distribution with the raw text preserved.
- **Rework themes** — qualitative grouping of `pm.rework` answers; recurring themes are
  requirements for the real build.
- **Agent-effort trends** — `sqlAttempts` vs `sqlCorrections`, `connectorFetches` vs
  `connectorCacheHits` over time (does the knowledge layer reduce agent thrash?).

## Trust caveats (attach to every read)

- All time-saved numbers are self-reported estimates against an unrun counterfactual:
  `directional_only`.
- Voluntary use biases later sessions toward PMs the tool worked for.
- Cohort is single-site, single-org, owner-guided at session 1 — no generalization claims.

## Open questions

- How is "unassisted" scored — zero owner interventions, or zero blocking ones? Needs an
  owner ruling before session data accumulates.
- Do we track PM identity beyond the project slug (a PM might get a second project)? If so,
  where — manifest field or a mapping note in this project's `context/`?
- What is "enough sessions" to build the findings deck? Proposed: every pilot PM past
  session 3, or 6 weeks after pilot start, whichever comes first — owner to confirm.
- Whether `guideInvocations` can be counted reliably by the agent (it self-reports; /guide
  runs may happen in sessions that never check in).
