# Agent contract

The single source of agent doctrine for this repo. Root `CLAUDE.md` and every per-project
`CLAUDE.md` point here instead of restating these rules. If a rule needs to change, change it
here — nowhere else.

## Pointer, don't copy

State a fact in exactly one file; everywhere else, link to it. Duplicated doctrine drifts —
this repo previously carried four divergent copies of the write contract. The homes:

- Agent doctrine → this file.
- Schema facts → `context/acculynx/SCHEMA-NOTES.md` (with provenance tags).
- Business glossary → `context/acculynx/domain.md`; report-field definitions →
  `context/acculynx/reporting-glossary.md`.
- Deck rules → `context/presentation/STYLE-GUIDE.md` (brand) + `PLAYBOOK.md` (process).
- Project facts → that project's `CLAUDE.md` and `research/ANALYSIS-PLAN.md`.

When a project session learns something global (a join that works, a dead column, a T-SQL
gotcha), promote it to the matching `context/` file with a provenance tag — don't leave it
trapped in project files.

## Disk taxonomy (per project, under `projects/<slug>/`)

| Folder | Contents | Written by |
|---|---|---|
| `context/` | PM-supplied orientation (notes + attachments) — read FIRST for framing | the PM, via the app's Context editor |
| `research/` | agent analysis — `ANALYSIS-PLAN.md` + BRIEF/STORY/FINDINGS/… | agent |
| `checkpoints/` | agent session handoffs — `session-checkpoint.md` (rolling) + `log.md` (append-only); see "Check-ins" below | agent |
| `connectors/` | cached MCP-connector pulls (see doctrine below) | agent |
| `analysis-outputs/` | derived CSVs — what the workbench ingests | agent |
| `presentations/` | `<name>.deck.json` decks (deck = `Slide[]`) | agent |
| `pulls/` | reference T-SQL (SQL Server dialect, non-runnable) | agent, from source extracts |

`project.json` is the contract that indexes all of it (datasets, pulls, docs, presentations,
connectors, context, checkpoints) — keyed on slug, no uuid.

## Org structure (agent-curated)

Entity management is **agent-only** (owner decision 2026-07-16): the app is a pure viewer of
org structure, and PMs never create, edit, or archive projects, features, or customers in the
UI — they ask the agent, and the agent edits `projects/<slug>/project.json` and
`projects/registry.json` directly on disk. The rules:

- **Every investigation gets a project** (`projects/<slug>/`, per the `scaffold-project` skill).
- **Create a feature entity** (registry `features[]`) when the work is about a product feature,
  and bind the project to it (manifest `feature.slug` + registry `projectFeatures[]`, kept
  consistent).
- **Create a customer entity only for named-account engagements** — working that account's data
  over time (StoneGrove is the example). Most projects have no customer.
- **Never bulk-create entities from pull data.** Company names that appear in extracts stay in
  the data; an entity exists because the PM is engaged with it, not because it showed up in a CSV.

- **`research/ANALYSIS-PLAN.md` is the living source of truth** — append/retract, never overwrite
  (retraction discipline preserves caveats, e.g. deprecated fields).
- Derived results → `analysis-outputs/`; prose → `research/`; decks → `presentations/`
  (styled per `context/presentation/STYLE-GUIDE.md`, process per `PLAYBOOK.md`).
- **Deck creation is agent-led** (owner decision 2026-07-16): ask who the deck is for and what
  it should accomplish, record free-text `intent` + `audience` in the manifest
  `presentations[]` entry — never hardcoded types; consistency comes from checking corpus
  precedent, not an enum (procedure: `PLAYBOOK.md` § "Deck intent & precedent").
- **Deck feedback:** after a deck is presented/reviewed, append `{ date, note }` to that
  entry's `feedback[]` (append-only, deck-level only).
- After changing a dataset, update `project.json` and run **"Sync project"** in the app.
  `datasets[].tableName` is authoritative — Sync applies it verbatim; namespace by slug prefix.
- Keep every soft metric's **trust caveat** attached (`directional_only`, `stale`, …) — the UI and
  slide layouts surface caveats as first-class; never launder a directional number into a hard KPI.
- **Fetched connector/MCP data → disk.** When you pull project data from a connector (Linear, Pendo,
  BigQuery, …), cache it under `projects/<slug>/connectors/` per the doctrine below — don't
  re-fetch it live every turn.

## Big-file read guards

- **`context/acculynx/table-schema.csv`** (773KB, 1,229 tables): **grep it, never Read it whole.**
  A naive full read costs ~29k tokens. `SCHEMA-NOTES.md` beside it is the curated layer — check
  it first.
- **Research files >20KB** carry a TL;DR header: the first ~40-55 lines are a current-state
  summary plus a section index with line offsets. Read the header, then offset-read the section
  you need. Currently applied to `projects/stonegrove-production/research/ANALYSIS-PLAN.md` and
  `research/STORY.md`. When a research file you're writing crosses 20KB, add the same header
  (label it a navigational aid, not part of the append/retract log).
- **`projects/material-and-labor-appointment-investigation/analysis-outputs/03-rep-calendar-clutter-ratio.csv`**
  (535KB, ~4.5k rows) is the one non-aggregate CSV in the repo: query it via DuckDB or grep,
  never read it whole. Its `datasets[]` entry carries the same warning.

## Connector-cache doctrine (fetching from MCP connectors)

This tool is **local-first by design** — everything a project needs lives on disk under
`projects/<slug>/`; the app makes no remote calls at all. MCP connectors
(Linear, Pendo, BigQuery, …) are a capability of *your Claude session*, not of the app or the
browser. So when you fetch project data through one, **persist it to disk** — a fresh headless agent
can then reuse it (and the app too, if a later phase surfaces it), and you don't burn tokens
re-pulling the same data over MCP every turn. This is the same "disk is the source of truth" rule
the Golden rule states, extended to external data.

**Where it lands:**
```
projects/<slug>/connectors/<connector>/<query-slug>.<ext>   # e.g. connectors/bigquery/mrr-by-month.csv
```
Register each cached pull in `project.json` `connectors[]` (provenance + freshness) so it is
discoverable and trustable:
```jsonc
"connectors": [
  { "connector": "bigquery", "file": "connectors/bigquery/mrr-by-month.csv",
    "query": "SELECT month, mrr FROM billing.mrr_monthly ORDER BY month",
    "fetchedAt": "2026-07-15T14:00:00Z",
    "freshness": "30d",                         // TTL, or "volatile" | "stable"
    "trust": { "directional_only": true } }     // reuse the dataset trust vocabulary
]
```

**The rules:**
1. **Cache-first.** Before fetching project data from a connector, check `connectors/<connector>/`.
   If a cached copy exists and is within its `freshness` TTL (and not marked `stale`), **read the
   disk file instead of re-fetching.**
2. **Write-through.** After a fetch, write the result to `connectors/<connector>/<query-slug>.<ext>`
   and record its provenance (connector, query, `fetchedAt`) in the `project.json` `connectors[]`
   entry — don't embed provenance *inside* a `.csv` (keep data files clean so they stay loadable);
   use a sidecar `<query-slug>.meta.json` if you want provenance beside a non-CSV file.
3. **Good identification — cache-worthy vs. always-live.** This is a judgment call; make it in the
   local-first spirit. **Cache** data that is expensive/large *and* reasonably **stable** and reused
   across the session — historical metrics, closed periods, entity/schema lists, an org's project
   list. **Fetch live** (don't cache) for fast-moving state (today's open-issue count, the current
   sprint) or trivial one-off lookups, or whenever the user asks for the latest.
4. **Freshness / refresh.** Respect each item's TTL; refetch when it's stale or when the user says
   "refresh"/"latest", and bump `fetchedAt`. Overwriting a cache with a fresh pull of the *same*
   query is fine; if a *different* query makes an old cache obsolete, set `trust.stale` on the old
   entry rather than leaving it looking current.
5. **Provenance & trust.** Every cached file records where it came from and when, and keeps its trust
   caveats (a directional Pendo number stays directional) — never launder cached external data into
   a hard fact.

### Snapshot connectors (no API/MCP — human transport)

Some sources (UserVoice) have no API or MCP server: the "fetch" is a **manual export a human
hands to /intake**. The discipline is identical — provenance (`exportedAt` from the export's
timestamp), freshness TTL, trust caveats, registration in `connectors[]` — only the transport
differs. Two extra rules:

- **Bulk org-wide snapshots get ONE source project.** `projects/uservoice/` is the pattern:
  the scrubbed snapshot under `connectors/<name>/`, normalized derived datasets under
  `analysis-outputs/` (e.g. `uv__ideas`, `uv__feedback`), loaded via a reusable script
  (`tools/load-uservoice.mjs`). A refresh registers the new dated snapshot and marks the old
  one `trust.stale`. Other projects take **derived slices** (filtered CSVs with provenance
  naming the snapshot date) — never copies of the full corpus.
- **Scrub at intake, standing policy: no email addresses in the repo.** Drop email columns AND
  mask email-looking strings inside free text; drop untrusted columns (UserVoice's Account
  Revenue) with a trust note naming the trusted alternative (source DB / `vwPCAMRRBillingSummary`).

## Query discipline

`queries.json` (the workbench's saved analyses) is **agent-organized** — the app shows the
story read-only. Two rules keep it a story instead of a scrap heap:

- **Every saved query carries a plain-English `purpose`** — the question it answers, not a
  restatement of the SQL.
- **Every meaningful edit appends a revision** `{ "date", "note", "sql" }`, where the note
  captures what changed and **why** — wrong join, deprecated field, recast grain. These
  why-notes are prime promotion candidates: sweep them at check-in for schema/domain facts
  that belong in `context/acculynx/SCHEMA-NOTES.md` (with provenance tags).

## Check-ins (agent session handoffs)

`checkpoints/` is the agent-authored handoff home — the counterpart to `context/`, which stays
PM-supplied. (The first real check-in landed its handoff files in `context/`; that violated the
taxonomy and is why this section exists.) Three files — two markdown, one JSON:

- **`checkpoints/session-checkpoint.md`** — rolling current-state doc. Overwritten/updated at
  every check-in; it always describes *now* and carries the check-in date near the top. Sections,
  in this order:
  1. `## TL;DR` — 3-6 lines: where this project stands right now.
  2. `## Decisions locked` — bullet list, each dated.
  3. `## Schema/domain facts learned` — one line per fact, each tagged either
     "→ promoted to `context/acculynx/SCHEMA-NOTES.md`" or "project-only".
  4. `## Findings so far` — bullets, trust caveats attached.
  5. `## File map` — what lives where in this project, one line per artifact.
  6. `## Deliverable status` — docs/decks/datasets: name → state.
  7. `## Open items` — unresolved questions, next steps.
- **`checkpoints/log.md`** — append-only session log. Each entry is
  `## <date> — <one-line session summary>` followed by 3-8 bullets (what happened, what
  changed, what was learned). Never rewrite or reorder old entries.
- **`checkpoints/evals.json`** — append-only JSON array of agent self-reported session
  metrics, one entry per check-in (create the file with `[]` if missing; never edit past
  entries). The owner wants to see how many tries things take — honesty over flattery; do not
  game the numbers, and honest zeros are fine. Written directly on disk at check-in (no
  middleware write path); the app's Check-ins tab reads it via `/project-files`. Entry shape
  (schema v1):
  ```jsonc
  { "date": "YYYY-MM-DD", "session": "<one-line session label>",
    "stage": ["intake", "analyze"],   // six-stage-loop stages this session touched:
                                      // intake | frame | analyze | synthesize | present | checkin
    "metrics": { "sqlAttempts": 0, "sqlCorrections": 0, "deckRevisions": 0,
      "connectorFetches": 0, "connectorCacheHits": 0, "questionsAsked": 0,
      "guideInvocations": 0 },        // guideInvocations = skill/guide invocations this session
    "pm": { "useful": 4, "confidence": 3, "rework": "none",
      "timeSavedEstimate": "half a day the old way", "notes": "optional" },
    "notes": "optional one-liner" }
  ```
  The `pm` block records the PM's answers to the **four fixed questions**, asked verbatim at
  every check-in. Never reword them — the fixed wording is what makes answers comparable
  across sessions:
  1. Useful session, 1-5?
  2. Confidence you could do this again without help, 1-5?
  3. Did anything need rework — what?
  4. Roughly how long would this have taken you the old way?
  The `pm` block is optional: if the PM declines or is not present to answer, omit it
  entirely — **never invent, infer, or backfill PM answers.** All fields are defensively
  parsed by the app, so pre-v1 entries (no `stage`, no `guideInvocations`, no `pm`) stay
  valid as written.

**When to check in:** at the end of any session that changed a project's files; before a long
pause; whenever the owner asks. The `/checkin` skill (`.claude/skills/checkin/`) runs the full
procedure.

**Inbox sweep.** `context/` is the PM's drop-box, and files land there without being
registered. At session start and again at `/checkin`, list `projects/<slug>/context/` against
`project.json` `context[]`; every unregistered file gets the `/intake` distill+register pass
(read it, distill a title and a one-line orientation note, append a `context[]` entry). Never
delete, move, or rewrite the PM's files during the sweep.

**Promotion step.** The check-in is where project learnings escape the project: schema/domain
facts → `context/acculynx/SCHEMA-NOTES.md`; presentation process learnings →
`context/presentation/PLAYBOOK.md`. Every promoted fact gets a provenance tag (e.g.
`[mlappt 2026-07-16]`). Mark each fact in the checkpoint as promoted or project-only so the
next agent knows what is already global.

**Staleness rule.** The checkpoint carries its date. A checkpoint older than the newest
`research/` file is stale — trust the files, then bring the checkpoint current at the next
check-in.

**Commit nudge.** Git is the backup — there is no other. Suggest committing the project's
changes as part of every check-in (list the files, propose a message). Never commit without
owner approval.

Register both files in `project.json` `checkpoints[]`:
```jsonc
"checkpoints": [
  { "file": "checkpoints/session-checkpoint.md", "updatedAt": "2026-07-16" },
  { "file": "checkpoints/log.md", "updatedAt": "2026-07-16" }
]
```
