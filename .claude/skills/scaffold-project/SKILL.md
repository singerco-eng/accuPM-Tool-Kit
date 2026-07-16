---
name: scaffold-project
description: >
  How the agent scaffolds a new project in the accu_ds PM Toolkit: create projects/<slug>/ with
  project.json + CLAUDE.md + the standard folders, drop derived CSVs into analysis-outputs/,
  then run "Sync project" in the app. Use when starting a new customer or feature project, or
  when adding a dataset to an existing project's disk layout. Doc/skill only — no code runs.
---

# Scaffold a new project

PMs start with `/start-project` — this skill is the mechanical recipe it executes.

Projects live on disk under `projects/<slug>/`. **Disk is the source of truth** — the browser's
OPFS/DuckDB is a derived cache and is unreadable to a headless Claude. Every dataset the app
shows must exist as a CSV on disk under its project.

Agent doctrine (write contract, connector-cache rules, folder taxonomy, big-file read guards) is
single-sourced in **`context/AGENT-CONTRACT.md`** — read it before working a project; this skill
only covers the scaffolding mechanics.

## 0. Decide which entities exist (agent-only)

Entity management is agent-only — the app is a pure viewer of org structure; PMs request org
changes from the agent (owner decision 2026-07-16, doctrine in `context/AGENT-CONTRACT.md`
"Org structure"). At scaffold time decide:

- **Project** — always. Every investigation gets one.
- **Feature entity** — when the work is about a product feature. Add it to
  `projects/registry.json` `features[]` (`{ slug, name, description, scope, released_on }`;
  `scope` is `platform` or `customer-derived`), set the manifest's `feature.slug` to it, and add
  a `projectFeatures[]` link (`{ project_slug, feature_slug }`) — keep manifest and registry
  consistent.
- **Customer entity** — ONLY for a named-account engagement, i.e. you'll be working that
  account's data over time (StoneGrove is the example). Add to registry `customers[]` and set
  the manifest's `customer` block. Most feature projects have NO customer.
- **Never bulk-create entities from pull data** — company names in extracts stay in the data.

`projects/registry.json` is agent-edited on disk (read-only in the app); edit the JSON
directly, preserve formatting, and make sure it still parses.

## 1. Pick a slug
Lowercase, hyphenated, stable. It is the disk folder name AND the universal key throughout the
app (there are **no** uuids anywhere). Examples: `stonegrove-production` (customer),
`appointment-outcomes` (feature).

## 2. Create the folder skeleton
```
projects/<slug>/
  project.json          # the contract (see below)
  CLAUDE.md             # project orientation + write contract
  pulls/                # human-named reference SQL (T-SQL, non-runnable)
  research/             # ANALYSIS-PLAN.md (source of truth) + BRIEF/STORY/FINDINGS/… (agent analysis)
  context/              # USER-supplied orientation (PM-authored) — <note-slug>.md + attachments/<file>
                        #   read FIRST for framing; distinct from research/. Indexed in project.json context[]
                        #   only created on demand; written by the app's Context area (guarded dev-only write)
  analysis-outputs/     # derived CSVs
  presentations/        # <name>.deck.json — deck = Slide[] of { id, layout, props }; layouts +
                        #   rules in context/presentation/STYLE-GUIDE.md; all text lives in props
  connectors/           # cached MCP-connector fetches (Linear/Pendo/BigQuery/…) — doctrine in
                        #   context/AGENT-CONTRACT.md; only created on demand
  checkpoints/          # agent session handoffs — session-checkpoint.md (rolling) + log.md (append-only);
                        #   convention in context/AGENT-CONTRACT.md "Check-ins"; created at first check-in
  queries.json          # app-written saved queries (StoredQuery[]) — do NOT scaffold; the app
  charts.json           # app-written saved charts (StoredChart[]) — creates both on first save
```

## 3. Write `project.json` (schema summary)
Keyed on `slug`, never a uuid. `tableName` is **authoritative** — Sync applies it verbatim to
DuckDB; it is NOT derived from a sanitize rule. Namespace table names by project slug
(`sg__master_scorecard`, `apptout__adoption`) to satisfy the global-UNIQUE `table_name`.

```json
{
  "schemaVersion": 1,
  "slug": "<slug>",
  "name": "<Display Name>",
  "kind": "customer | feature | mixed | scratch",
  "customer": { "slug": "<customer-slug>", "acculynxAccount": "<account#>" },
  "feature":  { "slug": "<feature-slug>" },
  "features": [],
  "datasets": [
    { "displayName": "Master Scorecard",
      "file": "analysis-outputs/master_scorecard.csv",
      "tableName": "<slugprefix>__master_scorecard",
      "grain": "one row per company", "source": "derived", "trust": {} }
  ],
  "pulls": [
    { "ordinal": "02", "file": "pulls/02-orders.sql", "humanName": "Production Orders (master extract)",
      "sourceTable": "orders", "dialect": "sqlserver", "runnable": false }
  ],
  "docs": [ { "file": "research/FINDINGS.md", "kind": "findings" } ],
  "presentations": [],
  "connectors": [],
  "context": [
    { "file": "context/goals-and-scope.md", "title": "Goals & scope", "kind": "note",
      "addedAt": "2026-07-15", "note": "PM's framing of the engagement" }
  ]
}
```
- `kind` must be `scratch`, OR carry a `customer`/`feature`. (One sanctioned exception:
  meta-research projects like `poc-effectiveness` may be `feature` with no entity binding —
  they study the tool itself, not a product feature.)
- `datasets[].source` is typically `derived` (Claude-written CSV) or `pull`.
- `trust` flags: `deprecated`, `directional_only`, `stale`, `not_measurable`.
- Reference pulls are `runnable: false`, `dialect: "sqlserver"` — browsable, not executable.
- `connectors[]` is optional (cached MCP fetches — doctrine in `context/AGENT-CONTRACT.md`): each
  entry is `{ connector, file, query?, fetchedAt?, freshness?, trust?, note? }` — omit until you
  actually cache one.
- `docs[]` (`{ file, title?, kind }`) indexes research markdown; the Documents tab **live-reads**
  these files from disk via `/project-files` — no import step.
- `context[]` is optional (user-supplied orientation): each entry is
  `{ file, title, kind:'note'|'attachment', addedAt?, note? }`, pointing at a file under `context/`.
  These are PM-authored via the app's **Context** area (written to disk through a guarded, dev-only
  endpoint); leave it `[]` when scaffolding. Read `context/` FIRST for orientation — it is *what the
  human told me about this project*, distinct from `research/` = *what I (agent) concluded*.

## 4. Write `CLAUDE.md`
Keep it short (≤25 lines): project facts only — the question/goal, datasets by human name +
grain + trust, scope decisions — plus one pointer line to `context/AGENT-CONTRACT.md` for the
write contract and connector-cache doctrine. Do not restate global doctrine.

## 5. Drop the data + Sync
Put derived CSVs in `analysis-outputs/`, add a matching `datasets[]` entry for each, then run
**"Sync project"** in the app. Sync reads `project.json` over `/project-files/<slug>/*`, ingests
each CSV into DuckDB under its declared `tableName`, and caches the bytes in OPFS (idempotent —
safe to re-run any time; the manifest is the only registration step).
