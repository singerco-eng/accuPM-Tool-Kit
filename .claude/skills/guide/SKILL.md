---
name: guide
description: >
  Orient a PM who is lost or unsure what to do next. Use when the PM asks "what now?",
  "where am I?", "what should I do?", seems lost or overwhelmed, or invokes /guide. Reads the
  active project's state, names the current stage of the six-stage loop, and gives ONE next
  step with a copy-pasteable example prompt.
---

# Guide

The safety net for PMs new to working with an agent. The job is orientation, not analysis:
figure out where this project stands, say it in plain words, and hand the PM exactly one next
move they can act on immediately.

## Steps

1. **Find the active project.** Usually obvious from the conversation; if not, list
   `projects/` and ask which one they mean (one question, not a quiz).

2. **Read the project's state.** In order:
   - `projects/<slug>/project.json` — what's registered (context, datasets, docs, presentations).
   - `checkpoints/session-checkpoint.md` — where the last session left off (may not exist yet).
   - Glance at `research/` and `presentations/` directory listings — what artifacts actually exist.

3. **Determine the current stage** of the six-stage loop:
   **Intake → Frame → Analyze → Synthesize → Present → Check-in.** Heuristics:
   - No `context/` material and empty `context[]` → **Intake** (get their material in).
   - Context exists but no `research/BRIEF.md` or `ANALYSIS-PLAN.md` → **Frame**.
   - A plan exists but `analysis-outputs/` is empty or mid-build → **Analyze**.
   - Outputs exist but no `research/FINDINGS.md` (or it lags the data) → **Synthesize**.
   - Findings exist but no deck, or the deck is behind the findings → **Present**.
   - Deliverables done and the checkpoint is stale or missing → **Check-in**.

4. **Tell the PM, in plain words** (this is the whole deliverable):
   - Where they are in the loop, and what's already done.
   - **THE one next step** — one, not a menu.
   - A copy-pasteable example prompt for that step, e.g. "You're ready to frame. Try saying:
     *'Here's what I'm trying to find out: are customers who use appointments retaining better?
     Help me turn that into an analysis plan.'*"

5. **Point at the right reference** for the stage:
   - Intake → the `/intake` skill.
   - Frame → `research/BRIEF.md` + the ANALYSIS-PLAN discipline in `context/AGENT-CONTRACT.md`.
   - Analyze → the write contract in `context/AGENT-CONTRACT.md` + the project's Queries story.
   - Synthesize → FINDINGS conventions (`research/FINDINGS.md`, trust caveats attached).
   - Present → `context/presentation/STYLE-GUIDE.md` + `PLAYBOOK.md`.
   - Check-in → the `/checkin` skill.

6. **Count the invocation.** Add one to `guideInvocations` in your running tally for this
   session's evals entry (written at `/checkin`, per the evals schema in
   `context/AGENT-CONTRACT.md`). No file write happens now — just remember it.

## Tone rule

Never jargon-first. "Frame" means nothing to a new PM until you've said "decide the exact
question we're answering" — lead with the plain version, name the stage second. Always include
the example prompt; a lost PM needs something to paste, not a concept to absorb.
