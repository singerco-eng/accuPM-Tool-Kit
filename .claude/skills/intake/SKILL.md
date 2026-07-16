---
name: intake
description: >
  File PM-supplied reference material into a project — the librarian protocol. Use when the PM
  offers ANY material (files, pasted notes, Zoom recordings, UserVoice/Pendo exports, links) or
  asks how to add material to a project. Raw goes to context/attachments/ verbatim, a distilled
  note goes beside it, both get registered in project.json context[].
---

# Intake

The librarian protocol. Every piece of material a PM hands over gets filed the same way: the
raw artifact preserved verbatim as evidence, a distilled note written beside it as the working
copy, and both registered so no agent ever has to rediscover them. The PM's only job is to hand
things over — filing is yours.

## Steps

1. **Receive or locate the material.**
   - Pasted text, uploaded files, links → take them as given.
   - Zoom recording mentioned → pull the transcript via the Zoom connector
     (`search_meetings` / `get_meeting_assets`), don't ask the PM to export it.
   - Data from any MCP connector (Pendo, Linear, …) → cache it under
     `projects/<slug>/connectors/<connector>/` per the connector-cache doctrine in
     `context/AGENT-CONTRACT.md`, and register it in `connectors[]` — connector data follows
     that path, not `context/`.
   - **Org-wide snapshot exports** (a UserVoice suggestions export is the pattern — recognize
     by shape/filename) → route to their SOURCE PROJECT via its loader
     (`node tools/load-uservoice.mjs <export.csv>` → `projects/uservoice/`), not into the
     requesting project's context. Then register the refresh per that project's CLAUDE.md
     ritual. Project-specific extracts still go to the requesting project. The rest of these
     steps cover PM-supplied material.

2. **File the raw artifact** under `projects/<slug>/context/attachments/<filename>` —
   **verbatim, never edited**. The raw file is evidence; if it's ever disputed, this is what
   settles it. Pasted text gets saved as a file too (pick a plain descriptive name, e.g.
   `attachments/2026-07-16-stonegrove-call-notes.md`).

3. **Write a distilled summary note** beside it: `context/<note-slug>.md`. Three short parts:
   - **What it is** — one line of provenance (source, date, who).
   - **What it says** — the substance, compressed. Keep numbers directional if they are.
   - **What questions it raises** — 1-3 bullets; these feed the Frame stage.

   The note is what agents load in future sessions; the raw is what they check when the note
   isn't enough. Distill honestly — a note that flatters the material poisons every later read.

4. **Register BOTH in `project.json` `context[]`**, one entry each:
   ```json
   { "file": "context/stonegrove-call-summary.md", "title": "StoneGrove call — summary",
     "kind": "note", "addedAt": "2026-07-16", "note": "distilled from attachments/2026-07-16-stonegrove-call-notes.md" }
   { "file": "context/attachments/2026-07-16-stonegrove-call-notes.md",
     "title": "StoneGrove call — raw notes", "kind": "attachment", "addedAt": "2026-07-16",
     "note": "verbatim PM notes; summary in context/stonegrove-call-summary.md" }
   ```
   The `note` fields cross-link the pair so neither is orphaned.

5. **Flag global-worthy facts.** If the material contains something true beyond this project
   (a schema fact, a domain definition, a presentation taste rule), say so now and queue it for
   the promotion pass at `/checkin` — destination per `context/AGENT-CONTRACT.md` "Pointer,
   don't copy".

6. **Close the loop with the PM.** Tell them, plainly: what was filed, where, and one suggested
   next question the material raises — e.g. "Filed the call notes and a summary. They mention
   crews skipping the mobile app on small jobs — want to check whether the data backs that up?"

## Inbox sweep contract

Dumped files never rot. At **session start** and at **/checkin**:

1. List the files under `projects/<slug>/context/` (including `attachments/`).
2. Compare against `project.json` `context[]`.
3. Any file not registered → run steps 3-6 above on it (distill if it's raw, register, tell
   the PM what you found).

PMs are told they can drop files into the Context tab and walk away — this sweep is what makes
that promise true.
