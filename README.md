# AccuLynx PM Toolkit

POC / research instrument — the code is disposable; the evidence (`projects/`, especially the
evals) and the knowledge (`context/`) are not. The experiment this repo runs is stated in
`docs/POC-CHARTER.md`; the three zones:

| Zone | Where | Fate |
|---|---|---|
| Instrument | `src/`, `tools/`, `package.json` | disposable — the real build replaces it |
| Evidence | `projects/` | survives byte-for-byte or migrates losslessly; evals history never dropped |
| Knowledge | `context/` | transfers — feeds the real build's requirements |

A local-first workbench for PMs: pull customer data onto disk, explore it in an in-browser
SQL/chart workbench (DuckDB-WASM), and turn findings into brand-styled presentation decks.
Everything lives in this repo as files — no database, no Docker, no `.env`. The layout is
headless-agent-friendly by design: a Claude agent working from the shell can read and write the
same project files the app does.

## Quick start

Requires Node >= 20.19 (or >= 22.12).

```bash
npm install
npm run dev
```

That's all. Open the printed `http://localhost:5173`, open a project, and run **"Sync project"**
to load its CSVs into DuckDB.

## Disk layout

Projects are directories under `projects/`:

```
projects/<slug>/
  project.json          # the contract — datasets, pulls, docs, presentations, slug-keyed
  CLAUDE.md             # project facts for agents
  context/              # per-project notes and attachments
  research/             # agent-authored markdown (BRIEF/STORY/FINDINGS)
  pulls/                # reference T-SQL used to extract the data (never run in-app)
  analysis-outputs/     # derived CSVs — what Sync loads into DuckDB
  presentations/        # <deck>.deck.json — slide arrays bound to code layouts
  checkpoints/          # session-handoff notes
  queries.json          # saved workbench queries
  charts.json           # saved chart configs
```

`context/` at the repo root is the global knowledge layer: AccuLynx domain notes, the source-DB
schema catalog (`context/acculynx/table-schema.csv`), presentation style guide and playbook, and
the agent contract.

Two dev-only Vite middlewares expose these trees to the browser at `/project-files/*`
(read/write, guarded) and `/context-files/*` (read-only).

## Pointers

- `CLAUDE.md` — repo orientation for agents (read first).
- `docs/POC-CHARTER.md` — the experiment: hypothesis, what's measured, pilot gate, success criteria.
- `docs/HANDOFF.md` — POC→dev-team handoff: the disk contracts and invariants, framework-agnostic.
- `docs/SETUP.md` — human setup, ports, troubleshooting.
- `docs/PLAN-toolkit-simplification.md` — why the repo is shaped this way.

## Sharing

The git repo is the sharing mechanism: a clone is the full toolkit — app, all projects, decks,
and the `context/` knowledge layer — and push/pull is how work moves between people and machines.
A project folder is also self-contained and portable: copy `projects/<slug>/` into another clone
and run "Sync project" to load it. Concurrent editing of the same project across machines is a
stated non-goal — git conflicts on the JSON files are the arbiter. Nothing sensitive belongs in
the repo.

## Notes

- Raw source data extracts (the former `accu_data/` stash) are archived outside the repo at
  `C:/Users/singe/accu_data_archive` (owner-held) — nothing in the app reads them.
- The components in `src/components/` are app-internal. This repo previously published them as
  an npm design-system library; that identity was retired 2026-07-16.

## Verification

```bash
npx tsc -b && npm run build   # types + production build
npm run smoke                 # boots the dev server, checks key endpoints
```

License: UNLICENSED — proprietary to AccuLynx.
