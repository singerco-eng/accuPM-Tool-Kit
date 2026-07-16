# accuPM_toolkit — AccuLynx PM Toolkit

A local-first hub where PMs pull customer data, explore it in an in-browser SQL/chart workbench,
and turn findings into brand-styled presentations. A headless "Claude-local" agent assists by
reading the on-disk project layout and writing analysis + decks. The repo's second identity as a
publishable npm design-system library was retired 2026-07-16 (plan Phase 7); the `--accu-*` tokens
and `src/components/*` DS components remain the styling substrate, app-internal only.

Stack: React 19, Vite 7, TypeScript (strict), Tailwind v4, DuckDB-WASM (browser SQL), ECharts,
CodeMirror. No database — disk is the only store.

## 0. Orientation map

| When you need… | Read |
|---|---|
| The plan of record (what's changing, phase by phase) | `docs/PLAN-toolkit-simplification.md` |
| Why the app is shaped this way | `docs/PLAN-pm-tool-architecture.md` |
| **Agent doctrine — READ FIRST for any project work** | `context/AGENT-CONTRACT.md` |
| AccuLynx domain + schema + report glossary | `context/acculynx/` (`domain.md`, `SCHEMA-NOTES.md`, `reporting-glossary.md`, `table-schema.csv` — grep, never Read whole) |
| Authoring a presentation deck | `context/presentation/STYLE-GUIDE.md` + `PLAYBOOK.md` |
| Adding a customer/feature project | `.claude/skills/scaffold-project/SKILL.md` |
| Working inside a specific project | `projects/<slug>/CLAUDE.md` |
| Human setup (Node, ports, troubleshooting) | `docs/SETUP.md` |

**Golden rule:** the browser's OPFS/DuckDB is **unreadable** to a headless Claude. **Disk is the
source of truth.** Work from the CSVs, SQL, and JSON under `projects/<slug>/` and `context/`,
never from "whatever is loaded in a live tab."

## 1. Routes (`src/App.tsx`)

- **Hub** — `/`. Landing page.
- **Projects** (the PM Toolkit core) — `/projects/*` (`src/projects/` + `src/data-workbench/`);
  workbench nests at `/projects/:slug/data/*`; `/data/*` redirects to the Scratch project.
- **Present mode** — `/present/:projectSlug/:deckSlug`, full-screen outside the hub chrome.
- **Slide-layout gallery** — `/projects/gallery`
  (`src/presentations/PresentationTemplateGalleryPage.tsx`), every layout rendered live with
  sample props.

## 2. Disk layout & the project contract

Two dev-only Vite middlewares (`vite.config.ts`, `apply:'serve'`) expose disk to the browser:

- `/context-files/*` → the `context/` tree (e.g. the Schema Browser's `table-schema.csv`), GET-only.
- `/project-files/*` → the `projects/` tree — the app's read/write bridge. GET serves any project
  file plus the derived `/project-files/index.json` (all `project.json` manifests, slug-keyed);
  the guarded write branch is how the app persists manifests, `queries.json`, `charts.json`,
  `presentations/*.deck.json`, `analysis-outputs/*.csv`, and Context edits.

A project on disk:

```
projects/<slug>/
  project.json          # THE CONTRACT (datasets, pulls, docs, presentations, connectors, context) — slug-keyed
  CLAUDE.md             # project facts + pointer to context/AGENT-CONTRACT.md
  context/  research/  checkpoints/  connectors/  pulls/  analysis-outputs/  presentations/
```

Folder meanings, write contract, and big-file read guards: `context/AGENT-CONTRACT.md`.

`docs[]` (`{ file, title?, kind }`) indexes the agent-authored research markdown; the **Documents**
tab live-reads it straight from disk via `/project-files` — no import step. `datasets[].tableName`
is **authoritative** — Sync applies it to DuckDB verbatim (namespace by slug, e.g.
`apptout__adoption`; StoneGrove is grandfathered un-prefixed). To add data: drop the CSV in
`analysis-outputs/`, add a `datasets[]` entry, run **"Sync project"** in the app
(`src/data-workbench/lib/syncProject.ts` — idempotent, safe to re-run any time). Full
recipe: the `scaffold-project` skill.

Raw source extracts (the former `accu_data/` stash) are archived outside the repo at
`C:/Users/singe/accu_data_archive` (owner-held) — **no app role**, nothing in the app reads them.

## 3. The single store

**Disk is the only store** (Owner Decision D1); slugs are the universal key (no uuids).

- `projects/<slug>/project.json` — the manifest: project metadata (name/kind/status/narrative)
  plus `datasets[]`, `pulls[]`, `docs[]`, `presentations[]`. `/project-files/index.json` serves
  all manifests to the app.
- `projects/registry.json` — customers, features, customer locations, project↔feature links.
  Entity management (projects/features/customers) is **agent-only** — the app is a pure viewer of
  org structure; the agent edits this file and the manifests on disk
  (`context/AGENT-CONTRACT.md` "Org structure").
- `projects/<slug>/queries.json` / `charts.json` — saved queries (`StoredQuery[]`) and charts
  (`StoredChart[]`; chart type rides as `config.chartType`). Missing file = empty list.
- `projects/<slug>/presentations/<deck>.deck.json` — `Slide[]` only; deck metadata lives in the
  manifest's `presentations[]`.
- **DuckDB-WASM (browser) = the analytics engine**, rebuilt per session from disk; the SQL editor
  and charts run against it. **OPFS** caches CSV bytes per browser. Both are derived caches —
  never sources of truth.
- Unscoped workbench work lands in `projects/scratch/`.

The Schema Browser (`/projects/<slug>/data/schema`) browses the *source* DB catalog from
`context/acculynx/table-schema.csv`, loaded as the DuckDB table `schema_catalog` — not DuckDB's
own information_schema. Pulls (`pulls/*.sql`) are reference-only T-SQL; they never run in DuckDB.

## 4. Presentations

Templates are code — a deck is data bound to code layouts, no per-slide WYSIWYG.

- **8 canon brand layouts** (chrome `demo-title`/`demo-transition`/`demo-standard`/`demo-bullets`
  + data `data-ramp`/`data-funnel`/`data-value-skew`/`data-table`) **plus project-scoped bespoke
  data layouts** (`scope: <project-slug>` in `LAYOUT_META`; only that project's add-slide menu
  offers them — rendering stays permissive). `LAYOUT_META` in `src/presentations/layoutRegistry.ts`
  (mirrored by the `SlideLayout` union in `src/data-workbench/lib/types.ts`) is the authoritative catalog.
- A deck is a `Slide[]` of `{ id, layout, props }`; all human-facing text lives in declared props
  (editable by construction — each layout's `fields` schema in `LAYOUT_META` drives the editor).
  No live-chart binding; data slides carry numbers inline in props.
- Decks live on disk as `projects/<slug>/presentations/<name>.deck.json` (slides only; title and
  status live in the project manifest's `presentations[]`). Edit the file or use the builder —
  both write the same file.
- When authoring or restyling a deck: `context/presentation/STYLE-GUIDE.md` (brand rules) and
  `context/presentation/PLAYBOOK.md` (deck-push flow, 5-file new-layout recipe, owner taste rules).

## 5. Conventions & verification

- Tokens are CSS custom properties `--accu-*` (`src/tokens/index.css`); never hardcode a hex value;
  use the DS components in `src/components/` over hand-rolled controls. Font is Roboto.
- **Verify every change with `npx tsc -b` AND `npm run build`** — don't rely on a running dev
  server to catch type/build errors.
