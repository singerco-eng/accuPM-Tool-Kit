# POC Charter — the experiment this repo runs

This repo is not a product. It is a proof-of-concept built to answer a research question, and
the code in it is explicitly disposable — a vibe-coded shell that a real engineering effort
will replace. What the POC produces that matters is (a) evidence about whether the tool works,
(b) evidence about how PMs learn to work agentically, and (c) the contracts and knowledge that
transfer to the real build. This document states the hypothesis, what gets measured, how the
pilot runs, and what counts as success.

## Hypothesis

An agent-interfaced, disk-first toolkit accelerates a PM's research→presentation cycle AND
teaches the agentic process while doing it. Two claims, tested together:

1. **Acceleration.** A PM working the six-stage loop (Intake → Frame → Analyze → Synthesize →
   Present → Check-in) with the agent as the interface and disk as the source of truth gets
   from raw customer/feature data to an owner-usable deck faster than their old way.
2. **Teaching.** Because every step is visible (files on disk, prompts in a transcript, a
   fixed check-in ritual), PMs new to AI internalize the agentic process — they need less
   guidance each session and can eventually run the loop unassisted.

## What is measured

### The evals stream (schema v1)

Every check-in appends one entry to `projects/<slug>/checkpoints/evals.json` (append-only;
never edit past entries). Entry shape — this is evals schema v1, the research contract:

```jsonc
{
  "date": "YYYY-MM-DD",
  "session": "<one-line label>",
  "stage": ["intake" | "frame" | "analyze" | "synthesize" | "present" | "checkin", ...],
  "metrics": {
    "sqlAttempts": 0, "sqlCorrections": 0, "deckRevisions": 0,
    "connectorFetches": 0, "connectorCacheHits": 0,
    "questionsAsked": 0, "guideInvocations": 0
  },
  "pm": {
    "useful": 1-5, "confidence": 1-5,
    "rework": "<what needed rework, or none>",
    "timeSavedEstimate": "<PM's rough estimate vs their old way>",
    "notes": "optional"
  },
  "notes": "optional"
}
```

The `pm` block is optional per entry (a PM may decline to answer); every field is
defensive-parsed by readers. The four PM questions are FIXED — never reworded, so answers stay
comparable across sessions and across PMs:

1. Useful session, 1-5?
2. Confidence you could do this again without help, 1-5?
3. Did anything need rework — what?
4. Roughly how long would this have taken you the old way?

Agent-side metrics are self-assessed per session, honesty over flattery: honest zeros are
fine, and the numbers are never gamed to look better.

### Learning-curve reads

The per-PM trend across sessions is the teaching evidence. The reads:

- **Confidence-to-repeat trajectory** — `pm.confidence` should rise session over session.
- **Clarifications and guide invocations declining** — `questionsAsked` and
  `guideInvocations` should fall as the PM internalizes the loop.
- **Deck revisions declining** — `deckRevisions` should fall as PMs learn to frame before
  they present.
- **Self-reported time-saved** — `pm.timeSavedEstimate` per session, read as a distribution,
  not a point estimate.

`tools/export-evals.mjs` flattens every entry across all projects into one CSV/JSON dataset
for these cuts.

## Cohort design

- The owner pre-seeds one project per PM, scaffolded from that PM's own UserVoice/Pendo
  feedback backlog — real questions the PM already owns, not toy data.
- The first session is owner-guided: the owner sits with the PM through one full loop.
- After that, use is voluntary. Whether a PM comes back unprompted is itself a signal (and a
  bias — see limitations).

## Pilot gate

Before any internal PM touches the tool, the owner runs 2-3 full cycles on the shipped tool,
end to end. The gate criteria, all of which must hold on two consecutive cycles:

- Zero `src/` edits needed mid-cycle — the instrument did not need patching to finish a loop.
- `/guide` always gave a correct next step at every point the owner invoked it.
- Evals recorded cleanly at every check-in (valid schema-v1 entries, no manual repair).

If a cycle fails a criterion, fix the cause and restart the count.

## Success criteria (directional, stated honestly)

These are directional reads on a small cohort, not statistical claims:

- PMs complete the full six-stage loop unassisted by roughly session 3.
- Time-saved reports are positive — PMs consistently estimate the old way would have taken
  longer.
- Decks are judged usable by the owner — a deck coming out of the loop could go in front of
  its intended audience with at most light edits.

## Known limitations

- **Voluntary-use selection bias.** PMs who continue using the tool are the ones it worked
  for; the evals stream under-represents the PMs it lost.
- **Self-reported time-saved.** "How long would this have taken the old way" is an estimate
  against a counterfactual nobody ran. Treat it as directional.
- **Shared-repo promotion conflicts.** Multiple PMs promoting learnings into `context/` in one
  git repo will collide; merge conflicts are owner-refereed, which does not scale past a pilot.
- **Single-site, single-org.** One company, one domain (AccuLynx), one owner doing the
  guiding. Nothing here generalizes beyond that without a second site.

## The three zones and their fates

| Zone | Where | What it is | Fate |
|---|---|---|---|
| Instrument | `src/`, `tools/`, `package.json` | the vibe-coded app shell and scripts | disposable — zero preservation obligation; the real build replaces it |
| Evidence | `projects/` | investigations, checkpoints, evals, decks | must survive byte-for-byte, or migrate losslessly; the evals history is never dropped |
| Knowledge | `context/` | domain facts, doctrine, style guides, contracts | transferable — feeds the real build's requirements |

The rebuild acceptance criterion and keep-vs-discard ranking live in `docs/HANDOFF.md`.
