---
name: start-project
description: >
  Guided interview for starting a new investigation with a PM. Use when a PM wants to start
  looking into something new, says "new project", or brings a question that has no project yet.
  Asks what they're investigating, decides the entities, then executes the scaffold-project
  skill and hands off to /intake and /guide.
---

# Start a project

The conversational front door to `scaffold-project`. That skill is the mechanical recipe
(folders, `project.json`, registry edits) — this one is the interview that produces its
inputs. Never make the PM answer questions the recipe doesn't need.

## The interview

Three questions, in order, plain words:

1. **"What are you trying to find out?"** Push gently for a question, not a topic —
   "appointments" is a topic; "do companies that adopt appointments retain better?" is a
   question. One sentence is enough; it becomes the seed of `research/BRIEF.md` later.

2. **Decide the entities yourself** — don't ask the PM to classify. Apply the entity doctrine
   in `context/AGENT-CONTRACT.md` "Org structure":
   - Every investigation gets a **project**. Pick the slug (lowercase, hyphenated, stable).
   - Work about a product feature → create/bind a **feature entity** (registry `features[]` +
     manifest `feature.slug` + `projectFeatures[]` link). Set `kind: "feature"`.
   - A named-account engagement — working that account's data over time — → a **customer
     entity** (StoneGrove is the example). Most projects have no customer.
   - Neither → `kind: "scratch"` is fine; investigations can grow entities later.
   - Never bulk-create entities from pull data.

   Confirm your read in one line ("This sounds like a feature investigation about
   appointments — I'll set it up that way") rather than interrogating.

3. **"What material do you already have?"** Call notes, exports, recordings, a Slack thread,
   a hunch — anything counts, and "nothing yet" is a fine answer. Whatever they name gets
   filed via `/intake` after scaffolding, not pasted into the interview.

## Execute the scaffold

Run the `scaffold-project` skill with the interview's answers — slug, kind, entities, display
name. That skill owns the mechanics (folder skeleton, `project.json` schema, registry edits,
Sync); **reference it, don't restate it here.** Write the project `CLAUDE.md` with the PM's
question as the stated goal.

## SEED-PROJECT pattern (owner use)

When the owner is onboarding a PM, pre-seed one project per PM from that PM's own
UserVoice/Pendo feedback before their first session:

- Scaffold the project as above, in the PM's product area.
- UserVoice slices come from the `projects/uservoice/` source project's derived tables:
  filter `uv__ideas`/`uv__feedback` by Labels/Category for the PM's product area, write the
  small slice CSV into the new project's `analysis-outputs/` with provenance naming the
  snapshot date. Other feedback data (Pendo, …) caches under `connectors/` per the doctrine.
  File a distilled context note about what's in the seed either way.
- Write a **starter `research/BRIEF.md`** with 2-3 candidate questions the feedback suggests —
  questions only, phrased so the PM has to choose and sharpen one.
- **NEVER pre-do the analysis.** No queries run, no findings drafted, no deck. The interesting
  work is the teaching moment — a pre-answered project teaches the PM to be an audience, and
  the point is to teach them to be a driver.

## Hand off

1. If the PM named material in the interview, run `/intake` on it now.
2. Then invoke `/guide` so the PM hears, in plain words, where the new project stands (usually
   Intake or Frame) and gets one concrete next prompt to try.
3. Remind them once: `/guide` any time they feel lost, `/checkin` before they stop.
