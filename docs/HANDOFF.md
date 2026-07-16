# HANDOFF — AccuLynx PM Toolkit (POC → dev team)

The first-read document is `docs/POC-CHARTER.md` — it states the experiment this repo exists
to run, what the evals measure, and which parts of the repo are disposable versus evidence.
Read it before this one.

Then read this if you are evaluating or rebuilding this tool. The one thing to internalize:
**the disk contracts and the doctrine around them are the product; the React shell is one
disposable implementation.** You can rebuild the UI in any framework — keep the files.

## 0. Keep-vs-discard ranking, and what "correct rebuild" means

In descending order of preservation obligation:

1. **Evals + evidence** (`projects/` — checkpoints, `evals.json`, research, decks, datasets).
   This is the research output; losing it voids the POC.
2. **Disk contracts** (the manifest schema, folder taxonomy, checkpoint/evals shapes — §2).
   These are the spec a rebuild implements.
3. **Knowledge corpus** (`context/` — domain facts, doctrine, style guides). Transfers into
   the real build's requirements and seed content.
4. **Code** (`src/`, `tools/`). Zero preservation obligation — reference implementation only.

**Rebuild acceptance criterion:** a rebuild is correct iff it opens the existing `projects/`
tree without loss (or migrates it losslessly), and the evals history is never dropped. Any
rebuild that cannot read the evidence as-is must ship the lossless migration with it.

**Research contract v1:** the evals/checkpoints schema (the `evals.json` entry shape and the
checkpoint file conventions in §2.2, entry shape cited in full in `docs/POC-CHARTER.md`) is
stamped **research contract v1** — the one schema in this repo that must stay stable. If it
ever has to change, version it explicitly (v2 entries alongside v1, never a silent reshape),
because longitudinal comparability of the evals stream is the point of the POC.

## 1. What this is

A local-first workbench for PMs: customer/feature data is pulled onto disk as CSVs, explored in
an in-browser SQL + chart workbench, and turned into brand-styled slide decks. There is no
database and no backend — every durable artifact is a human-readable file under `projects/<slug>/`
or `context/`, served to the browser by a dev-server middleware. A headless coding agent
(Claude working from the shell) is a first-class co-user: it reads and writes the exact same
files the app does, so analysis, decks, and session handoffs move between the two with no
import/export step.

## 2. The contracts (this is the spec)

### 2.1 `projects/<slug>/project.json` — the manifest

One per project. `slug` is the universal key everywhere (directory name, URL, DuckDB table
prefix); it must match the directory, match `[a-z0-9-]+`, and there are no uuids anywhere.
Top-level: `schemaVersion` (1), `slug`, `name`, `kind` (`customer|feature|mixed|scratch`),
`status` (`active|archived`), `narrative`, timestamps, plus these arrays:

| Array | Entry shape (required fields first) | Indexes |
|---|---|---|
| `datasets[]` | `displayName`, `file`, `tableName` (authoritative DuckDB name, slug-prefixed), `grain?`, `source?`, `trust?`, `supersededBy?` | CSVs in `analysis-outputs/` |
| `pulls[]` | `ordinal`, `file`, `humanName`, `dialect` (`sqlserver`), `runnable` (always false), `sourceTable?` | reference T-SQL in `pulls/` |
| `docs[]` | `file`, `kind`, `title?` | research markdown, live-read from disk |
| `presentations[]` | `file`, `slug?`, `name?`, `status?`, `updatedAt?` — ALL deck metadata lives here, not in the deck file | decks in `presentations/` |
| `connectors[]` | `connector`, `file`, `query?`, `fetchedAt?`, `freshness?`, `trust?` — provenance for cached MCP pulls | `connectors/<name>/` |
| `context[]` | `file`, `title`, `kind` (`note|attachment`), `addedAt?` | PM notes/uploads in `context/` |
| `checkpoints[]` | `file`, `updatedAt?` | session handoffs in `checkpoints/` |

The reference validator is `src/data-workbench/lib/projectManifest.ts`. `trust` is the caveat
vocabulary (`directional_only`, `stale`, `deprecated`, `not_measurable`) — it rides with data
from dataset to slide.

### 2.2 The rest of a project directory

| Path | Contents | Written by |
|---|---|---|
| `analysis-outputs/*.csv` | derived CSVs — the only data the workbench ingests | agent; app (uploads) |
| `pulls/*.sql` | reference-only T-SQL (SQL Server dialect); never executed by the app | agent |
| `research/*.md` | agent analysis — `ANALYSIS-PLAN.md` is append/retract, never overwritten | agent |
| `context/**` | PM-supplied orientation notes + attachments | PM, via the app's Context editor |
| `checkpoints/` | `session-checkpoint.md` (rolling current-state) + `log.md` (append-only) + `evals.json` (append-only self-reported session metrics) | agent, at check-in |
| `connectors/<name>/` | cached MCP-connector pulls (Linear, BigQuery, …) | agent |
| `presentations/*.deck.json` | a JSON array of slides: `{ id, layout, props }` — nothing else | app (builder) and agent, same file |
| `queries.json` / `charts.json` | saved workbench queries / chart configs (JSON arrays; missing file = empty) | app |
| `CLAUDE.md` | project facts for agents; points at the global contract | agent/owner |

`projects/registry.json` is the cross-project entity registry (customers, features, locations,
project↔feature links). Read-only in the app — entity management is agent-only (the app is a
pure viewer of org structure); the agent edits this file on disk when the PM requests org changes.

### 2.3 `context/` — the global knowledge tier (committed)

- `context/AGENT-CONTRACT.md` — the single source of agent doctrine: write contract, folder
  taxonomy, connector-cache rules, check-in ritual, big-file read guards. All other docs point
  here rather than restating it.
- `context/acculynx/` — domain glossary (`domain.md`), curated schema facts with provenance
  (`SCHEMA-NOTES.md`), report-field definitions (`reporting-glossary.md`), and the full source-DB
  catalog (`table-schema.csv`, 773KB / 1,229 tables — grep it, never read it whole).
- `context/presentation/` — `STYLE-GUIDE.md` (brand rules) + `PLAYBOOK.md` (deck process,
  new-layout recipe, owner taste rules).

Knowledge flows one way: project sessions learn facts, and the check-in ritual promotes the
global ones into `context/` with provenance tags.

## 3. Current implementation map (one disposable shell)

React 19 + Vite 7 + TypeScript strict, Tailwind v4, DS components in `src/components/` styled by
`--accu-*` tokens (`src/tokens/index.css`). Analytics run in DuckDB-WASM in the browser,
rebuilt every session from disk CSVs by "Sync project"; OPFS caches CSV bytes per browser
profile. Both are derived caches — wiping them loses nothing. Charts are ECharts; the SQL editor
is CodeMirror. Disk reaches the browser through two dev-only Vite middlewares.

| Concern | Where | Notes |
|---|---|---|
| Storage API | `src/lib/projectStore.ts` | the single typed API over `/project-files`; read-splice-write for manifests |
| Read/write bridge | `vite.config.ts` `projectFilesDevServer` | `/project-files/*` GET any project file + derived `index.json`; writes allowlisted to `project.json`, `queries.json`, `charts.json`, `context/**`, `presentations/*.deck.json`, `checkpoints/*.md`, `analysis-outputs/*.csv` |
| Write guards | `vite.config.ts` | CSRF (`X-Requested-With` + loopback Origin/Referer), path containment after normalization, slug/filename regexes, JSON validation before write, 25MB body cap, loopback-only bind |
| Global context bridge | `vite.config.ts` `contextFilesDevServer` | `/context-files/*`, GET-only by construction |
| Sync | `src/data-workbench/lib/syncProject.ts` | idempotent disk → DuckDB/OPFS; `datasets[].tableName` applied verbatim |
| Slide layouts | `src/presentations/layoutRegistry.ts` + `layouts/` | 8 canon layouts + project-scoped bespoke ones; each declares a `fields` schema that drives the editor (editable by construction) |

## 4. What to preserve in ANY rebuild

- **Disk-authoritative, human-readable files.** Every cache (database, WASM engine, browser
  storage) must be rebuildable from the files at any time. If a rebuild adds a database, it is a
  cache of disk, never the other way around.
- **Agent/app dual-client symmetry.** A headless agent with a shell and the app must read and
  write the same files with equal standing. No app-private stores, no privileged write path.
- **Slug keys.** Directory name = manifest slug = URL = table prefix. No uuids.
- **Editable-by-construction decks.** Every human-facing string on a slide lives in declared
  props; layouts declare their prop schema; deck files stay plain JSON arrays. No WYSIWYG blobs,
  no text baked into images.
- **Trust-caveat discipline.** Caveats travel with the data from manifest to UI to slide; a
  directional number is never laundered into a hard KPI.
- **The `context/` knowledge tier and the check-in ritual.** Global doctrine and domain facts
  live in one place; project sessions end with a checkpoint and a promotion pass.

## 4.1 Sharing model

Sharing is git, nothing more: cloning the repo hands over the full toolkit — app, every project,
every deck, the whole `context/` knowledge tier — and push/pull is how work moves between people
and machines. Because a project directory is self-contained, it is also portable on its own:
copy `projects/<slug>/` into another clone and run "Sync project" there. Concurrent editing of
the same project from two machines is an explicit non-goal — the JSON files are last-write-wins
locally, and git merge conflicts are the arbiter across clones. The corollary: nothing sensitive
belongs in the repo, because a clone is a full copy.

## 5. Known limitations (honest)

- **Dev-server-only.** Both middlewares are `apply: 'serve'`; a production build has no
  read/write bridge. There is no hosted or multi-machine mode — a rebuild that needs one must
  reimplement the bridge (and its guards) as a real service.
- **Single-user.** JSON writes are read-splice-write, last-write-wins. No locking, acceptable
  for one PM + one agent on one machine.
- **No auth.** The write surface is loopback-bound and CSRF-guarded, but trusts the machine.
- **No test suite.** `npm run smoke` (dev-server boot + endpoint checks) is the only automated
  check besides types/build.
- **Chunk-size warning** on `npm run build` (DuckDB-WASM/ECharts weight) — known, unaddressed.
- **Pulls are reference-only.** The toolkit never connects to the live SQL Server; T-SQL in
  `pulls/` documents how CSVs were extracted out-of-band.

## 6. Run, verify, history

```bash
npm install
npm run dev        # http://localhost:5173 (loopback only) — open a project, run "Sync project"
npm run smoke      # boots a dev server on 5197, checks the key endpoints
npx tsc -b && npm run build   # types + production build must pass
```

Port 5192 is reserved for the agent's verification server (`.claude/launch.json`). This repo
took its current identity fresh on 2026-07-16, when the simplification arc landed (all eight
phases; see `docs/PLAN-toolkit-simplification.md`) — git history before that date belongs to the
retired design-system-library / import-tool era. The pre-migration DB snapshot and the raw
`accu_data` source extracts are archived OUTSIDE the repo at `C:/Users/singe/accu_data_archive`
(owner-held; nothing in the app reads them).

## 7. Pointers

- `docs/POC-CHARTER.md` — the experiment: hypothesis, measures, pilot gate (read first).
- `CLAUDE.md` — agent orientation map (read first when working here).
- `context/AGENT-CONTRACT.md` — the doctrine this document summarizes.
- `docs/SETUP.md` — human setup, ports, troubleshooting.
- `docs/PLAN-toolkit-simplification.md` — why the repo is shaped this way (the decision record).
- `docs/PLAN-pm-tool-architecture.md` — the original architecture rationale.
- `.claude/skills/` — `scaffold-project` (new project recipe), `checkin` (session handoff ritual).
