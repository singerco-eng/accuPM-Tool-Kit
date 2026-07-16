# POC Effectiveness — project orientation

Meta-research project: the toolkit studying itself. The question is whether this POC
accelerates a PM's research→presentation cycle and teaches the agentic process — the
hypothesis, measures, cohort design, pilot gate, and success criteria are stated in
**`docs/POC-CHARTER.md`** (the charter is the source of truth; this project executes it).

Doctrine (write contract, folder taxonomy, check-ins): **`context/AGENT-CONTRACT.md`**.

## What lives here
- `research/BRIEF.md` — the hypothesis and why it matters, keyed to the charter.
- `research/ANALYSIS-PLAN.md` — how effectiveness will be judged (living, append/retract).
- Data source: `tools/export-evals.mjs` flattens every project's
  `checkpoints/evals.json` (schema v1) into one CSV/JSON dataset — no pulls, no SQL Server.

## Bindings
Kind `feature` with NO feature entity and no registry entries — this is research about the
tool, not a product feature. Do not create entities for it.

## Deliverable
The eventual deliverable is a FINDINGS DECK in `presentations/` answering the charter's
hypothesis from the evals dataset. It does not exist yet — build it only when the pilot has
produced enough sessions to read.
