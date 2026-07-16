# Brief — does the toolkit work, and does it teach?

This is the meta-research project for the POC itself. The full charter is
`docs/POC-CHARTER.md`; this brief restates the question and why it matters.

## The hypothesis (from the charter)

An agent-interfaced, disk-first toolkit accelerates a PM's research→presentation cycle AND
teaches the agentic process while doing it. Two claims:

1. **Acceleration** — a PM gets from raw customer/feature data to an owner-usable deck faster
   with the agent as the interface than their old way.
2. **Teaching** — because every step is visible and the check-in ritual is fixed, PMs new to
   AI need less guidance each session and can eventually run the six-stage loop
   (Intake → Frame → Analyze → Synthesize → Present → Check-in) unassisted.

## Why it matters

The code in this repo is disposable by design — a real engineering effort will replace it.
What justifies that effort is the evidence this project collects: if the evals stream shows
PMs completing the loop unassisted by around session 3, reporting positive time-saved, and
producing decks the owner judges usable, the real build has a validated shape to implement
(the disk contracts, the loop, the check-in ritual). If the evidence goes the other way, that
is worth knowing before an engineering team commits — either result is a return on the POC.

The secondary payoff is organizational: the same evals stream is a longitudinal record of PMs
learning to work agentically, which the company needs to understand independent of this
specific tool.

## Evidence base

Every project's `checkpoints/evals.json` (schema v1 — see the charter), flattened into one
dataset by `tools/export-evals.mjs`. The four fixed PM questions are never reworded, so
per-PM trends stay comparable across sessions.

## Deliverable

The eventual deliverable of this project is a findings deck in `presentations/` answering the
hypothesis from the exported evals dataset. It is not created until the pilot has produced
enough sessions to read; see `research/ANALYSIS-PLAN.md` for how it will be judged.
