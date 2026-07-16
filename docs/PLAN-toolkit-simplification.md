# PLAN — Toolkit simplification: purge, context system, check-ins, token efficiency, PM UX, minimal storage

**Status:** COMPLETE 2026-07-16 — all 8 phases built, verified, and committed the same day the plan was approved (D1 remove Supabase · D2 delete Import Tool · D3 drop npm library · D4 keep Customers/Features minimal). Commit arc: `2aceba9` (WIP) · `1a70e24` (P0) · `09d6c06` (P1) · `25b083b` (P2) · `57de4d9` (P3) · `478e5df` (P4) · `585a8b6` (P5) · `29f07d4` (P6) · `7bc7bdc` (P7). This doc is now the historical record of the why; CLAUDE.md + context/ describe the current state.
**Date:** 2026-07-16.
**Provenance:** 9-agent investigation (6 dimension explorers + 2 architecture proposals + completeness critic) over this repo. Detailed per-dimension reports live in the session that produced this doc; this plan is self-sufficient.

---

## 1. The verdict in five sentences

The purge is bigger than what remains: ~26k LOC (import tool + edge functions + playwright runner + prod-scheduler + DS demo pages + import-tool-era docs) versus ~17k LOC of core PM app. The import tool is cleanly amputatable — the DB layer is already split (core touches only `wb_*`), and only two code edges cross the boundary (the shared Supabase client and `MigrationTopNav`). Supabase itself is a JSON-blob store wearing a Docker costume: the PM flow uses no auth, no realtime, no edge functions — only three artifact kinds genuinely live in the DB (saved analysis queries, charts, in-app decks), and all three fit the existing guarded disk-write middleware. The context system's real gaps are: no global home for AccuLynx domain/schema knowledge (hard-won join facts are trapped and triple-written inside one project), one agent contract stated in four drifting copies, and zero check-in trigger (the one good session-checkpoint that exists was hand-prompted and filed in the wrong folder). End state: disk + DuckDB-WASM + OPFS, `npm i && npm run dev`, a three-tier context system with a promotion path, and a `/checkin` ritual with a hook nudge.

## 2. Target architecture (end state)

```
accuPM_toolkit/
├── CLAUDE.md                  # slim orientation map + pointers (~100 lines, down from 254)
├── context/                   # GLOBAL evolving context (goal 2) — committed
│   ├── acculynx/
│   │   ├── reporting-glossary.md   # exists (2026-07-16), currently untracked → commit
│   │   ├── SCHEMA-NOTES.md         # curated key-table digest + join facts + T-SQL gotchas
│   │   └── domain.md               # business glossary: jobs/orders/appointments/milestones
│   ├── presentation/
│   │   ├── STYLE-GUIDE.md          # moved from docs/, updated to real layout count
│   │   └── PLAYBOOK.md             # new-layout recipe, deck-push method, owner taste rules
│   └── AGENT-CONTRACT.md           # write contract + connector-cache doctrine, SINGLE-SOURCED
├── docs/                      # 3-4 live docs + docs/archive/
├── projects/<slug>/
│   ├── project.json           # contract; also indexes queries/charts/decks/checkpoints
│   ├── CLAUDE.md              # ≤25 lines: project facts + pointer to AGENT-CONTRACT.md
│   ├── context/               # PM-supplied (app-editable) — user voice only
│   ├── research/              # agent analysis (ANALYSIS-PLAN.md mandatory)
│   ├── checkpoints/           # agent session check-ins (goal 3) — NEW taxonomy home
│   ├── connectors/<name>/     # MCP pulls cached with fetchedAt/freshness (goal 4)
│   ├── pulls/  analysis-outputs/  presentations/*.deck.json
│   ├── queries.json           # saved analysis queries (replaces wb_queries app rows)
│   └── charts.json            # chart configs (replaces wb_charts)
├── accu_data/                 # UNTRACKED LOCAL STASH, no app role (owner ruling 2026-07-16 — see §2.1)
├── src/                       # lib/ components/ hub/ projects/ presentations/ data-workbench/
│                              # (src/acculynx, src/prod-scheduler, src/demo — GONE)
├── .claude/                   # launch.json, settings.json (Stop-hook nudge), skills/{scaffold-project, checkin}
└── vite.config.ts             # middleware extended: writable queries/charts/decks/checkpoints + index.json
```

Storage doctrine (final): disk is the only source of truth; DuckDB-WASM in-memory per session; OPFS = derived CSV byte cache; hydration enumerates `projects/*/project.json` (new `GET /project-files/index.json`) instead of `wb_datasets`. No Supabase, no Docker, no `.env`. Setup = `npm i && npm run dev` — full stop.

### 2.1 accu_data is a stash, not a mechanism (owner ruling 2026-07-16)

`accu_data/` was copied wholesale from another project; it is raw source material, not app
infrastructure. The app must behave as if a fresh clone starts with no data: projects carry their
own committed `analysis-outputs/` CSVs, new data arrives per-project (dropzone upload or
`analysis-outputs/` + Sync), and **no app mechanism references `accu_data/`**. Consequences:
- **Delete the accu_data machinery** (Phase 2): the `/accu-data/*` dev middleware in
  `vite.config.ts`, the Scratch bulk-import button + curated manifest
  (`AccuDataImportButton`, `src/data-workbench/lib/accuDataManifest.ts`), and the
  reference-pull seeding button (`PullQueriesImportButton` — per-project `pulls/*.sql` are
  already the disk authority).
- **Promote `table-schema.csv` to global context**: move it to `context/acculynx/table-schema.csv`
  (committed — it's the source-DB catalog, pure reference context) and retarget the Schema
  Browser's `schema_catalog` load at it via a small dev-only `/context-files/*` GET middleware
  (same pattern as `/project-files`).
- The pack stays on disk as an untracked local archive; `accu_data/00-README.md` documents the
  stash for humans. The "fresh-clone landmine" risk dissolves — nothing needs to be acquired.
- Scratch datasets previously bulk-imported from the pack are not preserved by Phase 6 hydration;
  anything the data team still needs gets re-uploaded per-project. (Accepted by the same ruling.)

Locked constraints honored: 8 canon layouts + static-SVG data slides + schema-driven editor stay; DuckDB-WASM stays; the material-and-labor WIP (7 bespoke layouts + project) is preserved and lands first; sprites-of-this-repo equivalents (guarded middleware, idempotent Sync, disk-authoritative one-way sync) all stay.

### Context system: three tiers + a promotion path

| Tier | Home | Written by | Loaded |
|---|---|---|---|
| Global doctrine | `CLAUDE.md` map + `context/AGENT-CONTRACT.md` | owner/agent | every session / on pointer |
| Global domain | `context/acculynx/*`, `context/presentation/*` | **promoted** from project findings at check-in | on pointer |
| Per-project | `context/` (PM) · `research/` (agent) · `checkpoints/` (handoffs) | per contract | working the project |

The promotion step is the new mechanic: `/checkin` ends with "did this session learn anything global?" and appends schema facts / gotchas / process knowledge to the matching `context/` file. This is how the calendar-schema facts trapped in the mlappt project stop being re-derived. A one-time harvest pass will also mine **prior session transcripts** (e.g. the calendar-appointment chat) for DB learnings into SCHEMA-NOTES.md.

### Check-in system (goal 3), mechanism stated plainly

- **Format:** canonize mlappt's improvised `session-checkpoint.md` shape (decisions-locked / schema-facts / findings / file-map / deliverable-status / open-items) + append-only `log.md`, in `checkpoints/` (agent-authored; `context/` stays user-voice — fixes the taxonomy violation the first real check-in committed).
- **Skill:** `.claude/skills/checkin/` — updates checkpoint, appends log, registers in `project.json`, runs global promotion, flags stale connector caches by `fetchedAt`.
- **Trigger:** `.claude/settings.json` Stop hook that *nudges* when project files changed without a checkpoint update (a nudge, not a hard gate — a misfiring gate is worse than the manual status quo). Ships as a proposed diff for owner approval.
- **Honest limit:** a hook can force the ritual, not the quality; quality lives in the template. Also note: sessions sometimes run with this repo as an *additional* working dir (not cwd), where per-project CLAUDE.md may not auto-load — the skill and root pointers are the reliable path, not auto-loading.

### Token doctrine (goal 4)

- `SCHEMA-NOTES.md` + one CLAUDE.md line: "Grep `accu_data/table-schema.csv` (773KB, 1,229 tables); never Read it whole" (~29k tokens saved per naive read).
- Summary-header convention for research files >20KB (first ~40 lines = TL;DR + section index → offset reads). Apply to stonegrove ANALYSIS-PLAN (71.6KB) + STORY (41.9KB).
- "Pointer, don't copy" rule in AGENT-CONTRACT.md; delete the 4× doctrine copies and the ~195KB of duplicated/divergent research .md in `accu_data/`.
- Connector-cache doctrine already works (mlappt's Linear cache is the model citizen; it is the only one repo-wide) — enforcement moves into the check-in checklist, no new machinery.

---

## 3. OWNER DECISIONS — LOCKED 2026-07-16

| # | Question | Decision | Gates |
|---|---|---|---|
| D1 | **Remove Supabase entirely** (disk+DuckDB only; commits the tool to single-user, local, dev-server-only) | **LOCKED: remove**, as the *last* phase | Phase 6 |
| D2 | **Delete the Import Tool** (src/acculynx 10.3k LOC + 8 edge functions + playwright runner + migrations 001-019 + docs/api; git history preserves it) | **LOCKED: delete** | Phase 4 |
| D3 | **Drop the npm library build** (`@al-ds/design-system`; Figma Make consumption confirmed dead) | **LOCKED: drop** | Phase 7 |
| D4 | **Customers/Features area** | **LOCKED: keep minimal** — shells stay, data moves to `registry.json` in Phase 6, no UX investment | Phase 6 scope |

Minor rulings folded into build (flag if wrong): checkpoints live in `checkpoints/` not `context/`; HANDOFF-PM-TOOLKIT.md + BUILD-PROGRESS.md → `docs/archive/` after folding live gotchas into CLAUDE.md; migrations are never squashed (all 30 die together in Phase 6); the 3 not-yet-used WIP layouts (data-calendar, data-distribution, data-volume) ship as-is in Phase 0, not "cleaned up"; bespoke per-project layouts are treated as canon-growing (style guide says "8 canon + bespoke, see LAYOUT_META").

---

## 4. Phases (app stays working at every commit; Supabase runs untouched through Phase 5)

### Phase 0 — Stabilize & commit the WIP (first; everything depends on it)
1. **Insurance snapshot** while Docker runs: export `wb_queries` (analysis), `wb_charts`, `wb_presentations` rows to `projects/<slug>/_db-export/*.json`; diff decks vs on-disk `*.deck.json` (DB-only decks, e.g. appointment-outcomes' "ready" deck, may exist nowhere else).
2. Fix WIP defects: docsManifest entries pointing at gitignored/divergent `accu_data/*-material-labor*` copies (repoint to `research/` or drop); update the now-false "exactly 8 layouts" claims (root CLAUDE.md §4, style guide).
3. Untrack `*.tsbuildinfo` (+ gitignore).
4. Fix the scope-loss bug: 5 hardcoded `/data/*` navigations → `useWorkbenchBasePath()` (`SavedQueriesPage.tsx:130,141`, `SqlEditorPage.tsx:111,177`, `ChartsPage.tsx:39`, `ChartBuilderPage.tsx:66`). Today a PM clicking a saved query teleports to the Scratch project.
5. Commit: 7 layouts + registry/renderer/types edits + mlappt project + `context/acculynx/reporting-glossary.md` (currently untracked — at risk until committed).
**Verify:** `tsc -b && npm run build`; impact-review deck renders; saved-query click stays in-project; `git status` clean.

### Phase 1 — Zero-risk deletions (no code paths)
- git rm: `docs/api/` (112 files), `docs/codex/`, `docs/IMPLEMENTATION_PLAN.md`, `docs/PLAN-workbench-schema-sources.md`, `docs/psv3-*.md`, `TOOLBAR_AUDIT_REPORT.md`, `ai-product-flow-presentation.html`, `vercel.json`, `presentation-assets/`, `supabase/snippets/`.
- local rm: `dist/` (78MB), `figma_*.json` (13MB), `FEATURE_PROMPT.md` (**contains a PAT — hygiene regardless**).
- De-dup `accu_data/`: delete the 8 research .md copies (~195KB, one pair divergent). **Coupled:** replace `docsManifest.ts` hardcoding with `project.json docs[]`-driven disk reads (copy the Context tab's pattern) so the Documents tab keeps working. accu_data becomes data-only; the drift engine dies.
- Trivia: dead `lint` script, duplicate `build:demo`, `@types/papaparse` → devDeps, drop `OPENAI_API_KEY` from `.env.example`.
**Verify:** build clean; Documents tab renders for all 3 projects from disk.

### Phase 2 — Global context system (goals 2+4; pure markdown, zero app risk)
1. Build the `context/` tree (§2); adopt the seeded `context/acculynx/`.
2. Write `SCHEMA-NOTES.md` by **promoting** existing facts (mlappt CLAUDE.md L18-31, conversation-log (now `checkpoints/log.md`) L21-41, stonegrove ANALYSIS-PLAN §0, `08.MoneyReceived` deprecation) + **harvest prior session transcripts** (calendar-appointment chat) for further DB learnings.
3. Move style guide → `context/presentation/STYLE-GUIDE.md`; write `PLAYBOOK.md` (5-file layout recipe, deck-push method, owner taste rules: non-technical slides, don't overuse boxes, bespoke visuals only for data slides).
4. Write `AGENT-CONTRACT.md`; shrink the other 3 doctrine copies to pointers. Rewrite root CLAUDE.md ~100 lines; human setup → `docs/SETUP.md`; fix all staleness (migration range, ports, layout count).
5. Repairs: remove 3 phantom skill refs (stonegrove CLAUDE.md:38-40); fix appointment-outcomes (create `research/`, move FINDINGS, stub ANALYSIS-PLAN.md, resolve its "reference-only vs ready-deck" contradiction); register mlappt's 4 unregistered diagnostic pulls; commit interim `tools/load-deck.mjs` (dies in Phase 6).
6. Big-file conventions: TL;DR headers on the two big stonegrove files; note the 535KB clutter-ratio CSV's grain in project.json.
7. **De-mechanize accu_data (§2.1):** move `table-schema.csv` → `context/acculynx/` (committed) + `/context-files/*` GET middleware + retarget Schema Browser; delete `/accu-data/*` middleware, `AccuDataImportButton`, `accuDataManifest.ts`, `PullQueriesImportButton`; scrub accu_data references from CLAUDE.md/scaffold skill ("Grep table-schema" pointer moves to the context path).
**Verify:** doctrine greps to one file; "orient in stonegrove" dry-run ≤ ~6k tokens of reads; zero dangling refs; grep `accu-data|accu_data` in src/ + vite.config.ts → 0 hits; Schema Browser loads from context/.

### Phase 3 — Check-in automation (goal 3)
1. `checkpoints/` convention + template in AGENT-CONTRACT + scaffold skill; **move** mlappt's session-checkpoint/conversation-log out of `context/`.
2. Build `.claude/skills/checkin/` with the promotion step.
3. `.claude/settings.json` Stop-hook nudge — shipped as a proposed diff (owner approves).
4. Backfill checkpoints for stonegrove + appointment-outcomes (using the skill as its own test).
**Verify:** `/checkin` end-to-end on mlappt (checkpoint + log + project.json + one fact promoted); hook fires on an un-checkpointed session; fresh agent resumes mlappt from CHECKPOINT alone.

### Phase 4 — Import-tool amputation (D2; first code surgery)
1. Move `src/acculynx/lib/supabase.ts` + `env.ts` → `src/lib/`; update 14 importers. Move `MigrationTopNav` → `src/components/`; update `ProjectShell.tsx:4`.
2. Delete `src/acculynx/` (56 files), `supabase/functions/` (8), `playwright/`, App.tsx routes + hub tiles/nav; drop `ACCULYNX_*`/`SUPABASE_PROJECT_REF` env keys.
3. Leave migrations 001-019 in place (inert; all die in Phase 6 — skips the squash). One CLAUDE.md line: "001-019 are orphaned import-tool schema."
4. Also: delete `src/prod-scheduler/` + 4 `@fullcalendar/*` deps + `PrototypesPage`; re-mount the slide gallery (`src/presentations/PresentationTemplateGalleryPage.tsx`) at `/projects/gallery`, then delete `src/demo/`.
**Verify:** build clean; every remaining route loads; Sync/deck flows unchanged; grep `acculynx|fullcalendar|prototypes` in src → 0.

### Phase 5 — PM UX pass (goal 5)
- M1+M8: ProjectOverview leads with Presentations (recent decks + Present + "New presentation" CTA), Documents, Context; data counts demoted to one line.
- M2: Data tabs default `Datasets | Charts`; `Schema | SQL | Saved Queries` behind a collapsed "Advanced" group (keep-but-de-emphasize).
- M4: "My queries" first; source pulls collapsed as "How this data was pulled (reference)".
- M6/M9: copy pass on ~12 jargon strings; "Data Workbench" → "Data" when project-scoped.
- M7: hide Scratch from the projects table (URL-reachable). M5: hub nav Projects-primary. M10: JSON fallback tagged "(developer)".
**Verify:** PM click-path: home → project → deck → Present with zero SQL/DuckDB/T-SQL vocabulary encountered; Advanced tabs fully functional.

### Phase 6 — Supabase → disk (D1, D4; the only genuinely risky phase)
Pre-flight: re-run the Phase-0 export; diff again.
1. Middleware: extend `resolveWritable` with `<slug>/presentations/*.deck.json`, `<slug>/queries.json`, `<slug>/charts.json`, `<slug>/checkpoints/**`, upload CSVs; add `GET /project-files/index.json`. Verify path-containment against Windows backslash/mixed-case probes; test a 12MB PUT (body cap currently 25MB).
2. **Deck loader design (the one real design task):** decks become bidirectionally disk-native — builder saves to `.deck.json` through the middleware; define the deck.json schema explicitly (current `parsePresentation` reads fewer fields than the WIP manifest carries); loader test against the real impact-review deck. Note the read-splice-write race now covers decks — last-write-wins, acceptable single-user, documented.
3. `src/lib/projectStore.ts` replaces the supabase client; ~15 mechanical hook/page rewrites (`useProjects/useCustomers/useFeatures/useCustomerLocations/useDocs/useSavedQueries/useCharts/usePresentations`, `WorkbenchContext` hydration, `syncProject` loses its two upserts, raw-query call sites in the four shells/pages). uuid → slug keys. Scratch uploads write CSV bytes to disk (today they'd be lost with the browser profile).
4. One-time migration script: export snapshot → `queries.json`/`charts.json`/`*.deck.json`; registries per D4.
5. Delete `supabase/` entirely, `@supabase/supabase-js`, CLI devDep, env boot-throw, `.env` requirement, `tools/load-deck.mjs`.
**Verify (Docker STOPPED):** cold-start on cleared browser profile → full loop (list, Sync, SQL, save query→disk diff, chart→disk, deck edit→deck.json diff, Present, docs/context); OPFS wipe → re-hydration from disk; grep `supabase` in src → 0.

### Phase 7 — Identity & polish (D3)
- If lib dropped: delete `vite.config.lib.ts`, `tsconfig.lib.json`, `src/index.ts`, `src/lib-styles.css`, `guidelines/`, `vite-plugin-dts`, publish scripts; package.json → `"private": true`; trim 5 demo-only components. If kept: fix the tsconfig.lib exclude list + document the publish ritual.
- README rewritten as the toolkit front door. No accu_data acquisition story needed (§2.1 — fresh clone works with zero data; projects carry their own CSVs).
- Minimal smoke script (`npm run smoke`) now that the surface has stopped moving.
**Verify:** fresh clone → `npm i && npm run dev` → working app; accu_data-dependent features degrade with a clear message.

**Estimated total: ~9-11 focused days**, front-loaded so goals 2/3/4/5 and the daily-pain bug land before any storage surgery.

---

## 5. Top risks (full risk registers in the investigation reports)

1. **DB-only artifacts are unrecoverable after Phase 6** → Phase-0 snapshot + Phase-6 re-snapshot; near-zero residual if both happen.
2. **Deck loader is the highest-value data path in the app** → explicit schema + loader test against the live WIP deck before any deletion.
3. **Windows specifics**: middleware containment vs backslashes/case-insensitivity; CRLF can break hash-dedupe; file locks during bulk deletes while the dev server runs (stop it for purge phases).
4. **Figma Make one-way door** → D3 gate, everything else in Phase 7 proceeds regardless.
5. **Backup story**: after Phase 6, git IS the backup for projects/ (decks/queries/charts) — the check-in ritual should include a commit nudge. accu_data needs no re-acquisition path (§2.1: it's a stash with no app role; `table-schema.csv` is committed under context/).
6. **No tests/CI**: per-phase verification = `tsc -b && npm run build` + a written manual smoke sequence per phase; smoke script lands in Phase 7 when the surface is stable.
7. **Check-in automation limit**: nudge + template + convention, not a hard gate — accepted by design.
