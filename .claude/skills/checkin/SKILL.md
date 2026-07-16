---
name: checkin
description: "End-of-session project check-in: update checkpoints/session-checkpoint.md + append checkpoints/log.md for every project touched this session, sweep unregistered context/ files, ask the PM the four fixed questions, append a full evals entry, promote global learnings to context/, flag stale connector caches. Use when ending a work session on a project or when the owner says 'check in'."
---

# Check-in

End-of-session handoff procedure. The doctrine (template, promotion rules, staleness rule,
evals schema v1, inbox sweep) lives in `context/AGENT-CONTRACT.md` § "Check-ins (agent
session handoffs)" — this skill is the operational sequence. Run it for every project
touched this session.

## Steps

1. **Identify projects touched.** Run `git status --porcelain -- projects/` and extract the
   project slugs with changed files. Ignore `_db-export`. Also include any project whose files
   you changed this session even if already committed.

2. **Inbox sweep.** For each touched project, list the files in `projects/<slug>/context/`
   and compare against `project.json` `context[]`. Any file on disk that is not registered is
   inbox: run the `/intake` distill+register pass on it — read it, distill a title and a
   one-line orientation note, append a `context[]` entry
   `{ "file", "title", "kind", "addedAt", "note" }`. Never delete, move, or rewrite the PM's
   files; if a file is unreadable, register it with a note saying so.

3. **Write the checkpoint pair** for each touched project:
   - `checkpoints/session-checkpoint.md` — overwrite/update to current state, dated today.
     Sections in order: `## TL;DR` (3-6 lines), `## Decisions locked` (dated bullets),
     `## Schema/domain facts learned` (each tagged "→ promoted to
     `context/acculynx/SCHEMA-NOTES.md`" or "project-only"), `## Findings so far` (trust
     caveats attached), `## File map`, `## Deliverable status`, `## Open items`.
   - `checkpoints/log.md` — APPEND one entry: `## <date> — <one-line session summary>` plus
     3-8 bullets (what happened, what changed, what was learned). Never rewrite old entries.

4. **Deck feedback (conditional).** If a deck was presented or reviewed since the last
   check-in, ask the PM: "how did it land — anything cut or questioned?" Append the answer to
   that deck's `project.json` `presentations[]` entry as a `feedback[]` item
   `{ "date": "YYYY-MM-DD", "note": "<plain-language outcome>" }` — append-only, never edit
   past entries. If no deck was shown, skip this step silently.

5. **Ask the PM the four fixed questions** — verbatim, never reworded (the fixed wording is
   what makes answers comparable across sessions):
   1. Useful session, 1-5?
   2. Confidence you could do this again without help, 1-5?
   3. Did anything need rework — what?
   4. Roughly how long would this have taken you the old way?
   Record the answers in the evals entry's `pm` block (step 6). If the PM declines or is not
   present to answer, omit the `pm` block entirely — never invent, infer, or backfill answers.

6. **Append an evals entry** to `checkpoints/evals.json` (create the file with `[]` if
   missing; append-only, never edit past entries). One object per session — schema v1, per
   the contract in `context/AGENT-CONTRACT.md`:
   ```json
   { "date": "YYYY-MM-DD", "session": "<one-line session label>",
     "stage": ["intake", "analyze"],
     "metrics": { "sqlAttempts": 0, "sqlCorrections": 0, "deckRevisions": 0,
       "connectorFetches": 0, "connectorCacheHits": 0, "questionsAsked": 0,
       "guideInvocations": 0 },
     "pm": { "useful": 4, "confidence": 3, "rework": "none",
       "timeSavedEstimate": "half a day the old way", "notes": "optional" },
     "notes": "optional one-liner" }
   ```
   `stage[]` lists which stages of the six-stage loop the session touched: `intake` | `frame`
   | `analyze` | `synthesize` | `present` | `checkin`. `guideInvocations` counts skill/guide
   invocations this session. Counts are self-assessed for THIS session — honest zeros are
   fine; do not game the numbers.

7. **Promotion pass.** For each schema/domain fact learned this session, decide: global or
   project-only? Global schema facts → `context/acculynx/SCHEMA-NOTES.md`; presentation
   process learnings → `context/presentation/PLAYBOOK.md`. Also sweep this session's saved-
   query revision notes (wrong join, deprecated field, recast grain) for promotion. Every
   promoted fact gets a provenance tag (e.g. `[mlappt 2026-07-16]`). Update the checkpoint's
   fact tags to match.

8. **Register in project.json.** If the project's `project.json` has no `checkpoints[]` key,
   add one; ensure both files are listed and bump `updatedAt` to today:
   ```jsonc
   "checkpoints": [
     { "file": "checkpoints/session-checkpoint.md", "updatedAt": "<today>" },
     { "file": "checkpoints/log.md", "updatedAt": "<today>" }
   ]
   ```

9. **Connector-cache freshness.** For each `connectors[]` entry, compare `fetchedAt` +
   `freshness` TTL against today. Expired → set `trust.stale: true` on the entry (do not
   delete the cached file). Note flagged caches in the checkpoint's Open items.

10. **Suggest a commit.** Git is the backup. List the changed files, propose a one-line commit
   message. Do NOT commit without owner approval.

11. **Staleness sweep (one line per claim).** If this session changed anything a doc asserts
    as a count or inventory (layout count, route list, dataset count in root/project
    `CLAUDE.md` or plan docs), flag each now-wrong claim so it gets fixed rather than
    drifting.
