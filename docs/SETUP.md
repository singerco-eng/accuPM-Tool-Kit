# Setup (humans)

First-time setup and environment troubleshooting for the PM Toolkit. Agent doctrine lives in
`context/AGENT-CONTRACT.md`; repo orientation in the root `CLAUDE.md`.

## Prerequisites

- **Node ≥ 20.19 (or ≥ 22.12)** — required by Vite 7. Repo is developed on Node 24.
- **npm** (bundled with Node).

No Docker, no database, no `.env` — disk is the only store.

## Steps

```bash
npm install                         # 1. install deps

npm run dev                         # 2. start Vite → open the printed http://localhost:5173
```

Then, in the app, open a project and run **"Sync project"** to ingest its disk CSVs into DuckDB.

## Ports

- Vite dev default: **5173** (`npm run dev`).
- Agent verification server: **5192** — `.claude/launch.json` config `accupm-verify` runs
  `npm run dev -- --port 5192 --strictPort`. This is the port the browser-verify loop and
  `context/presentation/PLAYBOOK.md` assume.

## Re-seed

Project data lives in `projects/<slug>/` on disk. "Sync project" is idempotent and safe to
re-run any time — it rebuilds the session's DuckDB tables and OPFS CSV cache from disk.

## Troubleshooting

- **Port bind fails with EACCES though nothing is listening** (Windows): WinNAT/Hyper-V may have
  reserved the port range. Inspect with `netsh int ipv4 show excludedportranges protocol=tcp`;
  `net stop winnat` then start the server, then `net start winnat` — or pick a port outside the
  excluded ranges.
- **(Agent) Browser-pane console buffer is STICKY across dev-server restarts** — use a live
  `console.error` hook, not a read of buffered console messages, to judge whether errors are
  current.
- **(Agent) Screenshots can time out on the DuckDB canvas pages** — verify via the accessibility
  tree / page text instead.
