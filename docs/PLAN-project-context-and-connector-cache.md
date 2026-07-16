# PLAN — Per-project Context + Connector-cache doctrine

Status: **SHIPPED** — B1 (connector doctrine) and A1 (context editor + guarded write endpoint)
both built 2026-07-15; the doctrine now lives single-sourced in `context/AGENT-CONTRACT.md`.
Kept for design rationale. Two related capabilities that both extend the
existing doctrine "**disk is the context the local Claude agent reads**":

- **(A) Per-project user context** — let a PM add files/artifacts and write markdown prose in an
  in-app editor, persisted to disk so the local Claude agent reads it as project context.
- **(B) Connector-cache doctrine** — when Claude (local, with MCP connectors: Linear, Pendo,
  BigQuery, …) fetches data during project work, write it to disk with provenance + freshness so it
  isn't re-fetched via MCP every turn (which drains tokens). Mostly a `CLAUDE.md` instruction + a
  disk convention.

---

## 0. Grounding — what exists, and the constraints this must honor

Verified against the current code (see `PLAN-pm-tool-architecture.md`, `syncProject.ts`,
`vite.config.ts`, `projectManifest.ts`, migration 027 `wb_docs`):

- **Disk is source of truth; browser (OPFS/DuckDB + Supabase) is a derived cache.** A headless
  local Claude reads `projects/<slug>/`; it cannot read OPFS/DuckDB.
- **The browser reads disk through a dev-only, strictly read-only Vite middleware** (`/project-files/<slug>/*`,
  `createReadStream`, no `POST`/`PUT`, no body parsing; `apply:'serve'` so it never runs in the
  Vercel production build). **There is no write-to-disk path today.**
- **`project.json` is the slug-keyed disk↔DB contract** (`datasets[]`, `pulls[]`, `docs[]`,
  `presentations[]`). Its parser is defensive/allowlist — **adding a new section is non-breaking**
  but must be added to `projectManifest.ts` to be surfaced.
- **`syncProject` handles CSV datasets only** (idempotent; rides `supabase db reset`). It ignores
  docs/pulls/presentations.
- **Documents** = a read-only disk→DB *mirror* (`wb_docs`: `project_id, feature_id, title, slug,
  kind CHECK(brief|story|findings|plan|snapshot|note), body_md, source_path, trust jsonb`). No
  in-app editing exists. `DocViewerPage` renders `body_md` (react-markdown + remark-gfm).
- **LOCKED — Owner Decision #5:** "one-way, disk-authoritative sync for v1; in-app Doc/Deck editors
  deferred to **Phase 7**." **Risk R1:** edit surfaces contradict one-way sync — "resolved by
  deferring editors, *or committing to the guarded write endpoint*." The write mechanism is already
  named in the plan: **a guarded write endpoint extending the dev middleware — the same endpoint a
  future in-app editor would use.**
- **No connector/MCP/external-data convention exists** anywhere. Nearest analog: the manual
  "Redash pull → CSV on disk → provenance manifest" pattern (`pulls[]`, trust flags). The only
  freshness precedent is the Import-Tool cache's `fetched_at` (a separate subsystem).

**This plan chooses the "commit to the guarded write endpoint" branch of R1.** It preserves
Decision #5's core (disk stays authoritative — the app writes to *disk first*, disk still wins on
sync) and lifts only the "editors deferred" clause. It does **not** reintroduce two-way sync.

---

## (A) Per-project user context

### A.1 Disk convention
A new subfolder, distinct from `research/` (which is *agent-authored analysis* — BRIEF/STORY/FINDINGS):

```
projects/<slug>/context/
  <note-slug>.md            # user-authored prose notes
  attachments/<file>        # uploaded artifacts (pdf, png, csv, txt, …)
```

`context/` = "what the human told me about this project" (orientation, goals, constraints, links,
domain notes). Kept separate from `research/` = "what I (agent) concluded."

### A.2 Data model — `project.json` `context[]` (schemaVersion → 2, additive)
```jsonc
"context": [
  { "file": "context/goals-and-scope.md", "title": "Goals & scope", "kind": "note",
    "addedAt": "2026-07-15", "note": "PM's framing of the engagement" },
  { "file": "context/org-chart.pdf", "title": "Org chart", "kind": "attachment",
    "addedAt": "2026-07-15", "note": "who owns which branch" }
]
```
Parse it in `projectManifest.ts` (allowlist extension; old readers unaffected).

### A.3 Write path — the guarded endpoint (resolves R1)
Extend `projectFilesDevServer()` in `vite.config.ts` with a **method-guarded write branch**:
- `PUT/POST /project-files/<slug>/context/<path>` → buffer body → **enforce containment**
  (`normalize()` + `startsWith(root)`) **and restrict to the `context/` subpath + an allowlist of
  extensions** (`.md`, `.json`, images, `.pdf`, `.csv`, `.txt`) → `writeFile`.
- A second call updates `project.json` `context[]` (write file **then** manifest — two writes).
- **Write ordering: app → disk → (optional DB mirror).** Disk is the write target, so the next
  `Sync` never clobbers an edit. This is the pre-scoped Phase-7 mechanism.
- **Dev-only ceiling (call it out):** this works only under `npm run dev`. Production authoring
  would need a real backend (serverless / Supabase Edge / the local agent as writer) — **out of
  scope for local-first v1.** Consistent with "local-only by design."

### A.4 Storage — recommend disk-authoritative live-read (no DB mirror in v1)
- **Recommended:** the Context UI reads `context/*.md` live via `/project-files` and renders it —
  no `wb_context` table, no sync, no clobber risk. Simplest, always fresh, true to "disk wins."
- **Alternative:** a `wb_context` table mirroring `wb_docs` (richer listing/search, offline). Adds
  a sync step and a staleness surface. Defer unless the UI needs it.

### A.5 UI — a new "Context" area (recommend), sibling to Documents
New nav tab + routes under `ProjectShell` (mirrors the Documents routes in `ProjectsRoutes.tsx`):
```
/projects/:slug/context                → ContextListPage (notes + attachments)
/projects/:slug/context/:itemSlug/edit → ContextEditorPage (markdown editor → guarded write)
```
- Markdown editor (write-through to the guarded endpoint) + file upload (→ `context/attachments/`).
- Reuse `DocViewerPage`'s react-markdown renderer for preview; reuse the `useDocs` hook *shape* if a
  DB mirror is later added.
- Decision: a distinct **Context** area (recommended) vs. bolting an editor onto **Documents**.
  Context is user-supplied orientation; Documents/research is agent analysis — keep them distinct.

### A.6 Claude-read path (the whole point)
Add to each per-project `CLAUDE.md` a **"## Project context (user-supplied)"** section pointing at
`context/` and telling the agent to read it first for orientation. `project.json context[]` gives a
machine-readable index (title + what each attachment is). A fresh headless agent then reads
`projects/<slug>/context/*.md` and knows the attachments, exactly as it reads `research/*.md` today.

---

## (B) Connector-cache doctrine

**Key architectural point:** MCP connectors live in the **Claude session** (local Claude Code), not
the browser. So the fetch-and-write is done by **the local agent writing disk directly** — **no
middleware/browser change needed.** B is lower-risk than A and is mostly doctrine + convention.

### B.1 Disk convention
```
projects/<slug>/connectors/<connector>/<query-slug>.<ext>     # linear/, pendo/, bigquery/, …
projects/<slug>/connectors/<connector>/<query-slug>.meta.json # sidecar provenance (or front-matter)
```
e.g. `connectors/bigquery/mrr-by-month.csv`, `connectors/linear/open-bugs-roofing.json`.

### B.2 Provenance + freshness model (reuse existing vocab)
Per cached item, recorded in `project.json` `connectors[]` **and/or** a sidecar/front-matter:
```jsonc
"connectors": [
  { "connector": "bigquery", "file": "connectors/bigquery/mrr-by-month.csv",
    "query": "SELECT month, mrr FROM ... ", "fetchedAt": "2026-07-15T14:00:00Z",
    "freshness": "30d",                 // TTL, or "volatile" | "stable"
    "trust": { "directional_only": true } }  // reuse deprecated|directional_only|stale|not_measurable
]
```
`fetchedAt` reuses the Import-Tool `fetched_at` precedent; `trust` reuses the dataset trust flags.

### B.3 The doctrine — written into `CLAUDE.md` (root new §8 + per-project + scaffold skill)
1. **Cache-first.** Before fetching project data from an MCP connector, check
   `connectors/<connector>/` for a cached copy; if present and within its `freshness` TTL (and not
   marked `stale`), **read the disk file instead of re-fetching.**
2. **Write-through.** After a fetch, write the result to `connectors/<connector>/<slug>.<ext>` with
   a provenance header (connector, query/params, `fetchedAt`) and register/update `project.json`
   `connectors[]`.
3. **Cache-worthy vs. always-live.** Cache data that is expensive/large, reasonably **stable**
   (historical metrics, closed periods, entity/schema lists) and reused across the session. Do
   **not** cache (fetch live): fast-moving state (today's open counts, current sprint), trivial
   one-off lookups, or anything the user asks to be fresh.
4. **Freshness / refresh.** Respect the per-item TTL; refetch when stale or when the user says
   "refresh"/"latest". Mark superseded caches (reuse `supersededBy`) rather than deleting.
5. **Provenance discipline.** Every cached file records where it came from and when, and keeps its
   trust caveats (a directional Pendo number stays directional) — so a fresh headless agent (and
   the browser via `/project-files`) can trust and reuse it.
6. **Why (token discipline).** Re-fetching via MCP each turn drains context/tokens; the disk cache
   is the token-saving mechanism, consistent with "disk is source of truth / OPFS unreadable to a
   headless agent."

### B.4 Optional app surfacing (B2, later)
Cached connector **CSVs** can become queryable workbench datasets: widen the dataset `source` enum
to include `'connector'` and add a `fetched_at` field, register the cache file as a `datasets[]`
entry → it rides idempotent `Sync` into DuckDB for free. A "refresh" action re-runs the pull. Route
cache to **disk-as-truth + on-demand OPFS residency** (reuse the "on disk, not resident"
representation) to avoid worsening the OPFS-quota debt (Risk R3).

---

## Phasing (proposed)

| Phase | Scope | Cost / risk |
|---|---|---|
| **B1 — Connector doctrine** (do first) | Root `CLAUDE.md` §8 + per-project `CLAUDE.md` + scaffold skill + `connectors/` dir convention + `project.json connectors[]` (parsed, additive). **No app UI.** | Docs + tiny parser change. Immediate token savings on local work. Lowest risk. |
| **A1 — Context authoring core** | Guarded write endpoint (dev middleware, `context/`-restricted) + `context/` convention + `project.json context[]` + per-project `CLAUDE.md` pointer + **Context** nav area (markdown editor + upload + live-read preview). | Builds the deferred Phase-7 write half. Medium. Dev-only. |
| **A2 — Docs/editor parity** | Reuse the editor for `research/` docs (finishes Phase-7 DocEditor); optional `wb_context`/`wb_docs` DB mirror; edit/delete. | Medium, optional. |
| **B2 — Connector data as datasets** | Widen `source` enum to `'connector'` + `fetched_at`; register cache CSVs as `datasets[]`; "refresh" action; disk-truth + on-demand OPFS. | Medium, optional. |

**Recommended order: B1 → A1**, then A2/B2 as appetite allows. B1 is cheap and pays off every local
session immediately; A1 is the substantive build.

## Decisions (owner, 2026-07-15)
- **LOCKED — Build order:** **B1 (connector doctrine) first**, then A1 (context editor).
- **LOCKED — Context surfacing:** a new distinct **Context** area (not folded into Documents).
- **LOCKED — Authoring is dev-local-only** for v1 (guarded dev-middleware endpoint; production stays
  read-only — a real backend for production authoring is a separate, later scope).
- **Proposed defaults (not yet locked; confirm at build time):**
  - Context storage: disk-authoritative **live-read** (no `wb_context` mirror) to avoid clobber.
  - Connector provenance home: `project.json connectors[]` (consistent with `pulls[]`), optionally
    plus a per-file header.

## Constraints respected
Disk-authoritative (disk is the write target; Sync stays one-way); additive `project.json`
schemaVersion bump + additive Supabase migrations; dev-server-only bridge (no production write path
in v1); idempotent Sync re-bootstrap; trust caveats preserved. Supersedes only the "editors
deferred" clause of Decision #5 by taking R1's named "guarded write endpoint" branch — does not
reopen two-way sync.
