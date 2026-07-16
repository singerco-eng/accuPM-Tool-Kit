> ARCHIVED 2026-07-16 — historical; superseded by CLAUDE.md + docs/PLAN-toolkit-simplification.md

# PM Toolkit — Handoff Brief (written 2026-07-14 by Fable, orchestrator)

Owner: Corey. Comms style: terse plain-English updates, details on request.
Read `C:\Users\singe\.claude\projects\C--Users-singe-New-folder\memory\acculynx-pm-toolkit.md` too.

## Vision (owner's words)
accu_ds = local-powered swiss army knife for PMs. DS for prototyping/presentation, component library, data analysis (Redash CSVs in), import tool (API data, account mgmt). All Supabase-offline. Build for Corey FIRST, other PMs later. It's his "local home base for content" — he makes presentations from the data. **Data area must be organized by research topic; eventually in-app presentations launch from there.**

## What's DONE this session (all typechecked, both builds pass)
- Hub shell: `src/hub/` (HubShell, HubTopNav, HubHomePage, PrototypesPage). Routes rewritten in `src/App.tsx`: `/design/*` (DS demo, extracted to `src/demo/DesignSystemLayout.tsx`), `/data/*` (lazy), `/acculynx/*` (untouched URLs), `/prototypes`, legacy redirects. `MigrationTopNav` got `hideBrandingRow` prop. `tsconfig.lib.json` excludes app dirs; lib build unaffected.
- Data workbench: `src/data-workbench/` complete — DuckDB-WASM (self-hosted `?url` bundles, mvp+eh, singleton in `lib/duckdb.ts`), OPFS persistence (`lib/opfs.ts`), ingest (`lib/ingest.ts`, `02orders.csv`→`t_02orders`), hydration on boot (WorkbenchContext), Datasets/SQL(CodeMirror+autocomplete+Ctrl-Enter)/SavedQueries/Charts pages, chart renderer with **validated palette** `#4680BF,#B87514,#AB55A0,#5E9732,#1291C6,#8F5E9E` (dataviz six checks passed — keep it), CSV export, accu_data bulk import (dev-only Vite middleware `/accu-data/*` + `lib/accuDataManifest.ts`).

## Chart builder: moved to Apache ECharts (2026-07-14, commit 0508317)
Recharts → **ECharts 6** (canvas) for vibrant, data-rich output. `ChartRenderer` props unchanged; `ChartsPage`/`ChartBuilderPage`/`ChartConfigForm` untouched. Same 5 types (bar/line/area/pie/scatter) but now gradient rounded bars, smooth shadowed lines, gradient stacked areas, donut pie w/ %, semi-transparent scatter, rich multi-series axis tooltips, compact axis numbers. Files: `components/EChart.tsx` (thin canvas wrapper — tree-shakeable registration, ResizeObserver, dispose), `components/ChartRenderer.tsx` (option builder; keeps `shapeData` + "Other" cap), `lib/chartTheme.ts` (readCssVar/chartNeutrals/lighten/withAlpha/verticalGradient). recharts dropped. Verified: tsc -b + build + build:lib pass; all 5 types screenshotted from a mock-data harness (harness removed). **Next for "data rich":** register HeatmapChart/VisualMapComponent (+ TreemapChart/SankeyChart) in `EChart.tsx`, add the type to `ChartType`/`CHART_TYPES`, and give each its config fields in `ChartConfigForm` (heatmap = x,y,value; sankey = source,target,value). Each new type needs its own config UX — greenlight per type.
- Migration `supabase/migrations/020_data_workbench.sql` (wb_datasets/wb_queries/wb_charts) — **written, NOT applied**.
- Dev server: launch.json name `accu-ds-hub`, port 5190.

## BLOCKED / NOT DONE
1. **Docker Desktop crashloops on stale unix-socket files** ("The file cannot be accessed by the system"). Fixed twice by renaming parent dirs (`%LOCALAPPDATA%\Docker\run`, `%LOCALAPPDATA%\docker-secrets-engine`) — files themselves are undeletable; RENAME THE DIR, Docker recreates it. If a third socket crashes the same way, same fix; check `%LOCALAPPDATA%\Docker\log\host\com.docker.backend.exe.log` for "backend crashed". If it keeps failing, a reboot clears the stuck reparse points.
2. After Docker: `npx supabase start` in accu_ds, apply migration 020, then run the full verification in the plan (`C:\Users\singe\.claude\plans\distributed-booping-puffin.md`): drop 02orders.csv → query → chart → hard-reload persistence → bulk import → acculynx tabs still work.
3. Task list #3–#10 in session tracker mirror this.

## NEW ASKS (not yet built)
1. **Homepage upgrade**: current HubHomePage is 4 generic cards. Owner wants a real homepage to pick: Design System / Import Tool / **Data & Analysis Presentation** (rename "Data"). Merge Prototypes into a sub-card or keep — owner didn't object, use judgment.
2. **Research topics in the data area**: organize by topic (e.g. "StoneGrove production" — sources: `accu_data/BRIEF.md`, `STORY.md`, `FINDINGS.md`, `FINDINGS-appointment-outcomes.md`, `COMPANY-SNAPSHOTS.md`). Suggested: `wb_topics` table (migration 021: id, name, description, sort) + `topic_id` FKs on wb_queries/wb_charts; Topics landing page in workbench; each topic groups its queries/charts + a narrative blurb. This is the future launchpad for in-app presentations — design the topic page so a "Present" mode can be added (sequential full-screen charts).
3. **Presentation mode** (later): full-screen chart walkthrough per topic.

## Ground-floor cleanup plan (delegate to Sonnet, mechanical)
Repo root of accu_ds is cluttered. Moves only — no logic changes, verify `npm run dev` + both builds after:
1. `mkdir design-refs/figma` → move all root `figma_*.json` + `figma_*.png` (12 files) there.
2. `mkdir presentations` → move `ai-product-flow-presentation.html` + `presentation-assets/` there.
3. Move `FEATURE_PROMPT.md`, `TOOLBAR_AUDIT_REPORT.md` → `docs/`.
4. `accu_data/`: create `pulls/` (the numbered `.sql` + matching CSVs 01a–19d, 02orders, 11-milestones, table-schema.csv) and `research/` (BRIEF, STORY, FINDINGS*, COMPANY-SNAPSHOTS, ANALYSIS-PLAN, 00-README); keep `analysis-outputs/` as is. **Then update paths in `src/data-workbench/lib/accuDataManifest.ts` (prefix `pulls/`)** — the Vite middleware serves accu_data root so subpaths work.
5. `.gitignore`: ensure `dist/`, `*.tsbuildinfo` ignored; consider `accu_data/**/*.csv` (232MB) — ASK owner before ignoring data.
6. Do NOT touch: `src/`, `supabase/`, `guidelines/`, `node_modules`, `package.json` exports, `New folder` (separate consumer app, stays).
7. Purge candidates (ASK owner first): `dist/` from git history, stale `%LOCALAPPDATA%` `*_stale_*` dirs (machine, not repo).

## Verification recipe (every change)
`npm run dev` (port 5190) → click all 4 areas; `npx tsc -b`; `npm run build`; `npm run build:lib`. Workbench e2e: verification section of the plan file above.
