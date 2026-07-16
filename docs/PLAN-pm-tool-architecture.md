<!-- Provenance: produced 2026-07-14 by the pm-tool-architecture multi-agent workflow (5 research reads -> 3-design panel + judges -> synthesis -> adversarial critique -> finalize). Absorbs docs/PLAN-workbench-schema-sources.md as Phase 1. Checkpoint for owner review; no code written. -->

> STATUS: research + design pass only. No files created or modified. Repo root: `C:/Users/singe/accu_ds`. Data engagement lives in `accu_data/`. This is the FINAL plan; adversarial critique folded in (fixes marked ⟳, additions marked ＋).

# accu_ds → Local PM Toolkit — Final Plan

## 0. Decisions locked (owner, 2026-07-14)
1. **Table names namespaced per project** now (`sg__master_scorecard`); `display_name` stays un-prefixed. (Decision 1)
2. **Appointment Outcomes ships reference-only** — 6 SQL pulls browsable (not runnable); no datasets/charts/data-docs until the 20–23 CSV extracts are obtained (needs the live SQL Server). (Decision 2)
3. **Decks bind to `chart_id` + inline markdown/props** only in v1; doc-fragment binding deferred. (Decision 3)
4. **Project delete = archive-only** in the UI; hard-delete is a deliberate SQL action; artifact FKs cascade so nothing orphans. (Decision 4)
5. **One-way, disk-authoritative sync** for v1; in-app Doc/Deck editors deferred to Phase 7. (Decision 5)

## 1. Vision recap

accu_ds becomes a PM's **local home base for content** about AccuLynx: analyze imported production data, capture findings as docs, and launch in-app presentations — from an organized, project-oriented workspace, Supabase-offline, owner-first.

- **PROJECT is the thing a PM picks.** "StoneGrove Production" or "Appointment Outcomes". Picking a project *organizes* the workbench (datasets/queries/charts), docs, and decks the PM sees.
- **CUSTOMER and FEATURE are first-class entities** a project binds to. A project is *customer-specific* (StoneGrove, account 10748) OR *feature-specific* (Appointment Outcomes) — or both. Customers and Features get browsable directories and roll-up pages.
- **Three content types per project:** DATA (workbench), DOCS (BRIEF/STORY/FINDINGS markdown), PRESENTATIONS (Design-System-fed decks).
- **The engine is "PM prompts Claude Code locally."** Claude cannot read the browser's OPFS/DuckDB but *can* read the same CSVs on disk. **Disk is the single source of truth; the browser store is a derived cache.** A per-project `project.json` manifest is the disk↔Supabase↔DuckDB contract.
- **Local-only by design.** The disk↔browser bridge (Vite middleware) is `apply:'serve'` only.

### ⟳ Honest scoping caveat (was overstated in the draft)
"Picking a project scopes the workbench" is a **metadata filter on the LISTS the PM sees** — not an execution boundary. Verified: DuckDB is one global instance with a flat namespace (`duckdb.ts` + `ingest.ts`), `WorkbenchContext` loads all `wb_datasets`, and the SQL console can `SELECT * FROM` any registered table regardless of project. There is **no per-project SQL isolation, no execution sandbox, and no per-project autocomplete** in v1. This is the deliberate trade for the curation-overlay model (§2.1). Where the plan formerly said "scopes the workbench," read "organizes/filters what the PM browses." Real isolation requires the rejected physical-partition rewrite (see Decision 1) — but the multi-customer goal forces a lighter version of it now (⟳ table_name namespacing, §3.1).

## 2. Entity model

### 2.1 Shape (why this factoring)

- **Project** is the container the PM picks; **Customer** and **Feature** are *dimensions* it points at. Scalar FKs (`customer_id`, primary `feature_id`) for the common case; `wb_project_features` M2M for multi-feature projects.
- **Authored artifacts carry a scalar `project_id`** (queries, charts, docs, presentations).
- **Datasets stay project-agnostic.** One global DuckDB namespace; datasets attach to projects/features through **M2M join tables** (`wb_project_datasets`, `wb_feature_datasets`) so a shared lookup (`23-company-mrr`) is reused across projects without duplicating bytes.
- **Rejected: the per-artifact scope-trio** (customer/feature/project on every row) — cognitive load + a chart-vs-query drift invariant. Scalar `project_id` + M2M joins gives the same reuse with less to police.

### 2.2 Relationship map

```
wb_customers ─1─┐                      ┌─* wb_projects *─┐ (primary feature_id, nullable)
                ├─* wb_projects *──────┤                 └─* wb_project_features *─ wb_features
wb_customer_locations *─┘ (child)      │
                                       ├─1─* wb_queries   (scalar project_id, optional feature_id)
                                       ├─1─* wb_charts    (scalar project_id; query_id CASCADE preserved)
                                       ├─1─* wb_docs      (scalar project_id, optional feature_id)
                                       └─1─* wb_presentations (scalar project_id, template_id)

wb_datasets *─* wb_projects   via wb_project_datasets   (curation overlay; no ownership)
wb_datasets *─* wb_features   via wb_feature_datasets
wb_queries  *─* wb_datasets   via wb_query_datasets     (＋ NEW dependency link, §2.4)
wb_datasets ─self─ supersedes_id  (14a–f supersedes 02/03/05/…; 13a supersedes 07)
```

All tables follow verified repo conventions (migration 001/020): `id uuid default gen_random_uuid()`, `created_at/updated_at timestamptz default now()`, `trg_<t>_set_updated_at` calling `public.set_updated_at()`, text enums via `check`, FK indexes via `create index if not exists`. No RLS/auth (single-user local). `pgcrypto` + `set_updated_at()` exist from 001.

### 2.3 Migration sketch (additive, non-breaking)

**`021_pm_entities.sql`** — first-class entities.

```sql
create table if not exists public.wb_customers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  acculynx_account_number text,           -- StoneGrove = '10748'
  status text not null default 'active' check (status in ('active','archived')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.wb_features (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  scope text not null default 'platform' check (scope in ('platform','customer-derived')),
  released_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.wb_projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,               -- ＋ STABLE disk<->db key (project.json is keyed on this, NOT the uuid)
  name text not null,
  kind text not null check (kind in ('customer','feature','mixed','scratch')),  -- ⟳ 'scratch' added
  customer_id uuid references public.wb_customers(id) on delete set null,
  feature_id  uuid references public.wb_features(id)  on delete set null,
  folder_path text,                        -- projects/<slug>/
  narrative text,
  status text not null default 'active' check (status in ('active','archived')),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- ⟳ CONDITIONAL CHECK so the default 'Scratch' project is legal
  constraint wb_projects_scope_ok
    check (kind = 'scratch' or customer_id is not null or feature_id is not null)
);
create index if not exists idx_wb_projects_customer on public.wb_projects(customer_id);
create index if not exists idx_wb_projects_feature  on public.wb_projects(feature_id);

create table if not exists public.wb_project_features (
  project_id uuid not null references public.wb_projects(id) on delete cascade,
  feature_id uuid not null references public.wb_features(id) on delete cascade,
  primary key (project_id, feature_id)
);

create table if not exists public.wb_customer_locations (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.wb_customers(id) on delete cascade,
  name text not null,
  in_scope boolean not null default false,   -- >=20 orders
  profiled boolean not null default false,   -- has a COMPANY-SNAPSHOTS card
  flagged  boolean not null default false,   -- stale/excluded (TEC Connecticut, A-R Commercial)
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_wb_customer_locations_customer on public.wb_customer_locations(customer_id);
-- (+ set_updated_at triggers on all four tables)
```

The `in_scope`/`profiled`/`flagged` flags encode the roll-up ambiguity (~140 location records → 23 in-scope → 19 profiled) as *data* instead of one misleading headline.

**`022_pm_artifact_project.sql`** — thread projects + join tables. All nullable/defaulted so existing rows survive.

```sql
-- ⟳ WIDEN the existing source enum FIRST so reference/pull provenance is legal.
-- 020 has: check (source in ('upload','accu_data')). Adding source='pull' rows without this fails.
alter table public.wb_datasets drop constraint if exists wb_datasets_source_check;
alter table public.wb_datasets add constraint wb_datasets_source_check
      check (source in ('upload','accu_data','pull'));

-- datasets: human name + pull provenance + supersession; stays project-agnostic
alter table public.wb_datasets add column if not exists display_name text;
alter table public.wb_datasets add column if not exists pull_ordinal text;      -- '02','14d','20b'
alter table public.wb_datasets add column if not exists source_dialect text
      check (source_dialect in ('sqlserver','duckdb'));
alter table public.wb_datasets add column if not exists source_table text;      -- vwProductionOrders
alter table public.wb_datasets add column if not exists supersedes_id uuid
      references public.wb_datasets(id) on delete set null;
alter table public.wb_datasets add column if not exists trust jsonb not null default '{}'::jsonb;
create index if not exists idx_wb_datasets_supersedes on public.wb_datasets(supersedes_id);

-- queries: project scope + reference-pull provenance
alter table public.wb_queries add column if not exists project_id uuid
      references public.wb_projects(id) on delete cascade;   -- ⟳ CASCADE (was set null) — see §2.5
alter table public.wb_queries add column if not exists feature_id uuid
      references public.wb_features(id) on delete set null;
alter table public.wb_queries add column if not exists display_name text;
alter table public.wb_queries add column if not exists kind text not null default 'analysis'
      check (kind in ('reference','analysis'));
alter table public.wb_queries add column if not exists dialect text not null default 'duckdb'
      check (dialect in ('sqlserver','duckdb'));
alter table public.wb_queries add column if not exists runnable boolean not null default true;
alter table public.wb_queries add column if not exists source_table text;
alter table public.wb_queries add column if not exists ordinal int;
create index if not exists idx_wb_queries_project on public.wb_queries(project_id);
create index if not exists idx_wb_queries_feature on public.wb_queries(feature_id);

-- charts: project scope (validated == parent query's project on save)
alter table public.wb_charts add column if not exists project_id uuid
      references public.wb_projects(id) on delete cascade;   -- ⟳ CASCADE (was set null)
create index if not exists idx_wb_charts_project on public.wb_charts(project_id);

-- dataset <-> project / feature curation overlay
create table if not exists public.wb_project_datasets (
  project_id uuid not null references public.wb_projects(id) on delete cascade,
  dataset_id uuid not null references public.wb_datasets(id) on delete cascade,
  role text,                       -- 'primary' | 'reference' | 'derived'
  added_at timestamptz not null default now(),
  primary key (project_id, dataset_id)
);
create table if not exists public.wb_feature_datasets (
  feature_id uuid not null references public.wb_features(id) on delete cascade,
  dataset_id uuid not null references public.wb_datasets(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (feature_id, dataset_id)
);
```

**⟳ `022b_query_datasets.sql`** (＋ NEW dependency link — closes the graceful-degradation gap for queries).

```sql
create table if not exists public.wb_query_datasets (
  query_id   uuid not null references public.wb_queries(id)  on delete cascade,
  dataset_id uuid not null references public.wb_datasets(id) on delete cascade,
  table_name text not null,        -- the DuckDB table the query references
  primary key (query_id, dataset_id)
);
```
Populated by parsing referenced table identifiers at save time (best-effort regex over the SQL; a query can also declare deps explicitly). Lets Sync/UI warn *before RUN* that "query needs table X which isn't synced," extending the "never a raw crash" guarantee to queries — the most common real failure (a CSV not yet synced from disk throws a bare DuckDB "table not found").

**`023_pm_docs.sql`** — markdown library mirrored from disk.

```sql
create table if not exists public.wb_docs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.wb_projects(id) on delete cascade,
  feature_id uuid references public.wb_features(id) on delete set null,
  title text not null,
  slug text not null,
  kind text not null check (kind in ('brief','story','findings','plan','snapshot','note')),
  body_md text not null default '',
  source_path text,                -- projects/<slug>/research/FINDINGS.md  (disk wins on conflict)
  trust jsonb not null default '{}'::jsonb,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, slug)
);
create index if not exists idx_wb_docs_project on public.wb_docs(project_id);
```

**`024_pm_presentations.sql`** — decks. Templates are code (§5); only a thin catalog row exists.

```sql
create table if not exists public.wb_presentation_templates (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,       -- 'exec-brief' | 'long-form-story' | 'entity-snapshots'
  name text not null,
  description text,
  layout jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.wb_presentations (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.wb_projects(id) on delete cascade,
  feature_id uuid references public.wb_features(id) on delete set null,
  title text not null,
  slug text not null,
  template_id uuid references public.wb_presentation_templates(id) on delete set null,
  deck jsonb not null default '[]'::jsonb,     -- ordered slides -> chart_id / inline md (§5.2)
  status text not null default 'draft' check (status in ('draft','ready')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, slug)
);
create index if not exists idx_wb_presentations_project on public.wb_presentations(project_id);
```

**`025_seed_stonegrove.sql`** — self-bootstrapping seed (§8) + the default **Scratch** project (`kind='scratch'`, no customer/feature — now legal under the conditional CHECK).

### 2.4 ＋ Query↔dataset dependency (new)
See `022b`. This is the one relationship 020 never had and the draft inherited the gap. Without it, Sync's "warn before run" and the deck's "never crash" promise both leak at the query layer.

### 2.5 ⟳ Delete semantics (was undecided — now resolved)
**v1 policy: archive, never hard-delete, in the UI.** All artifact FKs to `wb_projects` are `on delete cascade` (⟳ changed from `set null`) so that IF a project is ever hard-deleted (SQL only), its queries/charts/docs/decks go with it rather than escaping to executable, unscoped "limbo" (`project_id NULL`). The UI exposes only Archive (`status='archived'`). Hard-delete stays a deliberate SQL-console action. `wb_datasets` are NOT cascaded (shared across projects); a project delete only removes its `wb_project_datasets` membership rows, never the bytes. See Decision 4.

## 3. Human-readable naming

### 3.1 The 27 source pulls → titles + ⟳ the corrected bridge contract

Four naming spaces collide per pull (`.sql` filename ≠ `.csv` output ≠ workbench `table_name` ≠ underlying SQL view). The tool picks **one canonical human title** (shown everywhere), and stores ordinal + source table as metadata.

**⟳ CORRECTED bridge fact (draft was wrong):** `table_name` is **NOT predictable from a documented sanitize rule.** Verified: `sanitizeTableName` lowercases and prefixes `t_` on a leading digit (`ingest.ts:6-14`), so `02orders.csv → t_02orders`, `20b….csv → t_20b`, `23….csv → t_23`. The friendly names the app actually uses (`orders`, `order_status_events`, `production_orders`) come from **manual `table:` overrides in `accuDataManifest.ts`** (verified lines 21–54), not from sanitize. Therefore:
- **`project.json` is the SOLE authority for each dataset's `table_name`** (it carries the explicit override). Delete the draft's "tableName MUST equal sanitizeTableName(file), documented in CLAUDE.md" claim — it is false and misleading.
- **Sync applies the declared `table_name`** when registering the CSV into DuckDB (register-then-alias, or register under the sanitized name and `CREATE VIEW <declared> AS SELECT * FROM <sanitized>`). Claude never has to predict it; it reads it from `project.json`.

**⟳ Multi-customer collision (forced now, not deferred):** `wb_datasets.table_name` is globally UNIQUE (020). A second customer producing `company_snapshots.csv` / `master_scorecard.csv` **collides** with StoneGrove's and breaks ingest. Because the owner's whole direction is multi-customer, v1 must **namespace `table_name` by project slug** (e.g. `sg__master_scorecard`, `apptout__adoption`) as the declared name in `project.json`, keeping global-UNIQUE satisfied. The friendly `display_name` stays un-prefixed. This is the lighter half of the isolation the draft deferred; it does not require the full ingest/OPFS rewrite (Decision 1). Existing StoneGrove tables keep their current unprefixed names (grandfathered) or get a one-time rename in the seed.

**Keeping `table_name` as the sanitized/namespaced identifier — but making human names reach the SQL surface (⟳ new):** the draft left `display_name` display-only, so the SQL console still forced authors to type `t_02orders`. Fix: on Sync, **generate human-named SQL VIEWs** — `CREATE VIEW "production_orders_master" AS SELECT * FROM sg__production_orders` — and expose an **"insert table" palette** in the SQL console listing datasets by `display_name` (inserts the real identifier at the cursor). "Human-readable everywhere" now includes the query surface. See Decision 5.

| Pull (file) | Human title | table_name / output | Scope |
|---|---|---|---|
| 01-lookups | Reference Lookups — Crews, Trades & Statuses | 01a–01e | shared |
| 01f-order-trade-names | Order Trade Names (deprecated attempt) | 01f | shared, deprecated |
| 01g-order-trades | Order Trade Labels | 01g | shared |
| 02-orders | Production Orders (master extract) | orders | StoneGrove core |
| 03-order-status-events | Order Status Timeline | order_status_events | StoneGrove core |
| 04-order-change-history | Order Reschedule History (CDC) | order_change_history | StoneGrove |
| 05-job-statuses | Workflow Status History | job_statuses | StoneGrove core |
| 06-approvals-money | Worksheet Approvals & Contract Money | approvals_money | StoneGrove core |
| 07-payments | Job Payments Ledger (44-day) | payments | StoneGrove, superseded by 13a |
| 08-job-money-summary | Job Money Summary | job_money_summary | StoneGrove core (MoneyReceived deprecated) |
| 09-message-activity | Message Activity Metadata | message_activity | StoneGrove |
| 10-crew-app-completion | Mobile Crew App Completion & Field Events | 10a/10b | StoneGrove / candidate Feature: Crew App |
| 11-supplemental-pulls | Milestone Dictionary & Completion Supplements | milestones, 11a | StoneGrove core |
| 12-production-orders | Production Orders View (pre-resolved backbone) | production_orders | StoneGrove core |
| 13-cashcycle-money | Cash-Cycle Money (wide payments + invoices) | 13a/13b | StoneGrove core (authoritative collection) |
| 14-wider-window | Wider-Window Re-Pull (~3.5 months) | 14a–14f | StoneGrove core — **current best** |
| 15-job-classification | Job Classification — Category & Work Type | 15a–15d | StoneGrove core |
| 16-worksheet-sections | Worksheet Sections & Approval Timing | 16a–16c | StoneGrove / candidate Feature: Estimate→Order |
| 17-order-items | Order Line Items & Roof Size (squares) | 17a–17d2 | StoneGrove / candidate Feature: Order Sizing |
| 18-notes-checklists | Order Notes & Crew Checklists | notes_checklists, 18a | StoneGrove |
| 19-supplier-integration | Supplier Integration Ground-Truth | 19a–19d | StoneGrove / candidate Feature: Supplier Integration |
| 20a-appointment-outcomes-summary | Appointment Outcomes — Platform Adoption & Volume | (headline) | **Feature: Appointment Outcomes** |
| 20b-appointment-outcomes-by-company | Appointment Outcomes — Usage Per Company | 20b | Feature |
| 20c-appointment-outcomes-definitions | Appointment Outcomes — Outcome Definitions | 20c | Feature |
| 21-appointment-outcome-adoption | Appointment Outcomes — Adoption by Company (monthly) | 21 | Feature |
| 22-outcome-usage-depth | Appointment Outcomes — Usage Depth & Custom Outcomes | 22a/22b/22c | Feature |
| 23-company-mrr | Company → Parent-Account MRR & Tenure | 23 | Feature support / shared billing |

**⟳ Appointment Outcomes (20–23) is SQL-only in the repo.** Verified: `accu_data/` holds only the six `.sql` files; there are **zero 20–23 CSV extracts** in `accu_data/` or `analysis-outputs/` (73 outputs, none are the appointment pulls), and the named download files (`622839_*`, `22a/b/c`, `23`) are not present. So these 6 pulls seed as **`wb_queries` `kind='reference'`, `dialect='sqlserver'`, `runnable=false` ONLY** — browsable SQL, no dataset rows, no charts, until the extracts are obtained. See §8 and Decision 2.

**Supersession as data** (`supersedes_id`): 14a–f supersedes 02/03/05/10a/11-milestones/12; 13a supersedes 07; 01g supersedes 01f; 08.MoneyReceived deprecated. Lists show current-best by default and collapse superseded rows behind "history."

**Trust as data** (`trust` jsonb): `{deprecated, directional_only, stale, not_measurable}`. Surfaced as badges and as slide caveat slots (§5).

### 3.2 Project & entity naming
- **Customer** = billing account, keyed by AccuLynx AccountNumber. `StoneGrove` (account `10748`); label reads `StoneGrove · #10748`.
- **Feature** = slug + name: `appointment-outcomes` → "Appointment Outcomes".
- **Project** = `<Customer or Feature> <qualifier>`: `stonegrove-production`, `appointment-outcomes`. Slug = `folder_path` basename so disk and DB agree.

## 4. Navigation & IA

### 4.1 Hub reframe
`HubTopNav` / `HubHomePage` change from four areas to **Projects · Design System · Import Tool · Prototypes**. Standalone **Data** folds *into* Projects. Legacy `/data/*` → `/projects` redirect; raw unscoped workbench is the default **Scratch** project (`kind='scratch'`).

### 4.2 Route tree

```
/                                   HubShell + HubTopNav → HubHomePage (4 cards)
/projects                           ProjectsAreaLayout  [Tabs: Projects | Customers | Features]
  (index)                           ProjectsListPage      — Table + create/edit + "Recent Projects"
  customers                         CustomersListPage
  customers/:customerId             CustomerShell         — Overview | Locations | Datasets | Projects | Docs
  features                          FeaturesListPage
  features/:featureId               FeatureShell          — Overview | Datasets | Projects-using | Findings
/projects/:projectId                ProjectShell (ProjectTopNav = MigrationTopNav, hideBrandingRow)
  (index → overview)                ProjectOverviewPage   — narrative + counts + jump links
  data/                             WorkbenchProvider(projectId) → DataWorkbenchLayout
    datasets                        DatasetsPage
    schema                          SchemaBrowserPage     [NET-NEW]
    sql , sql/:queryId              SqlConsole            (+ ⟳ human-name "insert table" palette)
    queries                         SavedQueriesPage      — 27 pulls, grouped by feature, reference vs analysis
    charts , charts/new , charts/:chartId
  documents/                        DocsListPage
    :docId                          DocViewerPage         (view-only in v1)
    :docId/edit                     DocEditorPage         [DEFERRED → Phase 7; see risk R1]
  presentations/                    PresentationsListPage
    :deckId                         PresentationViewerPage — full-screen Present mode
    :deckId/edit                    PresentationBuilderPage [Phase 5; write-back deferred, see R1]
  settings                          ProjectSettingsPage    — customer/feature binding, folder_path, archive
/design/*                           (unchanged) + /design/presentation-template  [NET-NEW gallery]
/acculynx/*                         Import Tool (unchanged; Locations kept separate from Customer — Decision unchanged from v1)
/prototypes/*                       (unchanged)
/data/*                             → redirect to /projects (Scratch)
/*                                  LegacyRedirect
```

### 4.3 Nav-primitive discipline (one primitive per depth)
- **HubTopNav** — global areas (45px dark-blue bar).
- **Tabs (underline)** — Projects/Customers/Features facets + Customer/Feature rollup sub-tabs.
- **MigrationTopNav** (as `ProjectTopNav`, `hideBrandingRow`) — project context bar: `leadingControls` = "Recent Projects" dropdown (copy `AccuLynxAppShell` localStorage recents), `navItems` = Overview | Data | Documents | Presentations | Settings. Keeps project sections on the blue strip and reserves DetailsNavigation for the Data subsections so two identical bordered strips never stack.
- **DetailsNavigation** — Data subsections (Datasets | Schema | SQL | Saved Queries | Charts), reusing `AccuLynxLayout` shape.
- **Breadcrumbs** — Doc/Deck detail trail + "Back to List".

Reuse map: `LocationPickerPage`+`useLocations` → `ProjectsListPage`; `MigrationTopNav` → `ProjectTopNav`; `DetailsNavigation` → Data subsections; `ChartRenderer`/`EChart` → deck charts.

> **Verified prerequisite (Phase 0):** `DataWorkbenchLayout` derives its active tab from `pathname.split('/')[2]` and `AccuLynxLayout` from `[3]`. Nesting the workbench under `/projects/:projectId/data/*` shifts those indices — **switch both layouts to `useParams`/relative routing before nesting**, or tab highlighting silently breaks.

## 5. Presentations

**Three layers: Design System owns visuals, deck jsonb owns bindings, project owns both.**

### 5.1 Template = code (a DS layout registry)
Slide layouts are React components in `src/presentations/layouts/`, composed from DS primitives (Card, Tile, typography tokens) + the existing `EChart.tsx`/`ChartRenderer.tsx` (ECharts 6, validated 6-color palette). Ship a canonical set, browsable read-only at `/design/presentation-template`: `title`, `section-divider`, `kpi-scorecard`, `findings-cards`, `chart-full`, `chart+narrative`, `data-table`, `snapshot-card`, `quote/caveat`.

The three template *variants* the owner referenced map to `wb_presentation_templates` rows: **exec-brief** (BRIEF.md), **long-form-story** (STORY.md), **entity-snapshots** (COMPANY-SNAPSHOTS.md).

### 5.2 Deck = data — ⟳ concrete binding contract (draft's `docRef#anchor` was vaporware)
The draft bound slides via `{"docRef":"brief#scorecard"}` implying markdown-anchor addressing into `wb_docs.body_md` — but no anchor convention exists and `body_md` is a flat blob. **v1 drops doc-fragment binding.** Decks bind ONLY to what is concrete:
- **`chartId`** → `wb_charts.id` (resolves live against the current project).
- **inline markdown / inline props** authored directly on the slide.
- **`docId`** may link to a whole doc (open/preview), but NOT to a fragment inside it.

**Per-layout prop schemas are specified now (v1, from real data):**
```json
[
  { "layout": "title",          "props": { "title": "StoneGrove Production Review", "subtitle": "Q2 2026" } },
  { "layout": "kpi-scorecard",  "props": { "metrics": [ { "label": "In-scope companies", "value": "19", "caveat": null } ] } },
  { "layout": "chart+narrative","props": { "chartId": "<wb_charts.id>", "markdown": "Collections held at…" } },
  { "layout": "snapshot-card",  "props": { "company": "Guns N' Hoses", "orders": 214, "collectionRatio": "0.82",
                                            "caveats": ["directional_only"] } }
]
```
`snapshot-card` props are typed from **COMPANY-SNAPSHOTS.md's actual fields** (build it first — 19 uniform instances, lowest-risk proof). A future `023b_doc_anchors` migration can add an `## Heading → slug` convention and reintroduce `docRef` fragment binding once the render loop is proven. See Decision 3.

### 5.3 Present mode + trust
`PresentationViewerPage` plays full-screen (escaping HubShell like `/prototypes/production-scheduler`), optionally exporting standalone HTML like the existing `ai-product-flow-presentation.html`. **Trust is first-class:** kpi/snapshot layouts carry a `caveats` slot sourced from the artifact's `trust` jsonb, so directional-only / not-measurable / deprecated numbers can't flatten into apparent hard KPIs. Dangling `chartId`/`docId` render a visible "missing artifact" placeholder, never a crash.

## 6. Docs
- `wb_docs` mirrors on-disk markdown; `source_path` → `projects/<slug>/research/*.md`; **disk wins on conflict** (Claude-local loop edits files).
- `DocsListPage` groups by `kind`; `DocViewerPage` renders markdown with Breadcrumbs `Project > [Feature] > Doc`. A findings doc tagged to a feature (`FINDINGS-appointment-outcomes.md` → `feature_id`) also surfaces on FeatureShell.
- **"Import from disk"** action (analogous to `AccuDataImportButton`) upserts a `wb_docs` row. In-app editing is **deferred (Phase 7)** to stay consistent with one-way sync (R1 / Decision — sync direction).
- Backfill: BRIEF→brief, STORY→story, FINDINGS→findings, ANALYSIS-PLAN→plan, COMPANY-SNAPSHOTS→snapshot, FINDINGS-appointment-outcomes→findings(feature=Appointment Outcomes).

## 7. The PM-prompts-Claude-locally workflow

**Load-bearing rule:** Claude can't read OPFS/DuckDB but can read the same CSVs on disk. **Disk is the source of truth; OPFS/DuckDB is a derived cache.** Every dataset shown in-app must exist as a CSV on disk under its project; "Sync project" ingests disk → DuckDB/OPFS and upserts `wb_datasets` + membership rows. A PM must not upload CSVs *only* through the app, or Claude goes blind.

### 7.1 On-disk per-project layout
```
projects/<slug>/
  project.json          # the disk<->Supabase<->Claude contract
  CLAUDE.md             # project-scoped orientation + write contract
  pulls/                # human-named SQL (T-SQL, reference-only)
  research/             # ANALYSIS-PLAN.md (source of truth), BRIEF/STORY/FINDINGS*/COMPANY-SNAPSHOTS
  analysis-outputs/     # derived CSVs Claude writes
  presentations/        # <name>.deck.json
projects/_customers/<slug>/   # customer-scoped shared docs/lookups (optional)
projects/_features/<slug>/    # feature-scoped bundle (Appointment Outcomes, once extracts exist)
```

### 7.2 `project.json` (the contract) — ⟳ keyed on slug, authoritative for table_name
```json
{
  "schemaVersion": 1,
  "slug": "stonegrove-production",            // ＋ STABLE key. NOT the uuid.
  "name": "StoneGrove Production",
  "kind": "customer",
  "customer": { "slug": "stonegrove", "acculynxAccount": "10748" },
  "features": [],
  "datasets": [
    { "displayName": "Production Orders (master extract)", "file": "pulls/02orders.csv",
      "tableName": "sg__orders",              // ⟳ AUTHORITATIVE (project-slug-namespaced); Sync applies it verbatim
      "grain": "one row per order", "source": "pull", "trust": {}, "supersededBy": "14d" }
  ],
  "pulls": [
    { "ordinal": "02", "file": "pulls/orders.sql", "humanName": "Production Orders (master extract)",
      "sourceTable": "vwProductionCalendarJobs", "dialect": "sqlserver", "runnable": false }
  ],
  "docs":          [ { "file": "research/FINDINGS.md", "kind": "findings" } ],
  "presentations": [ { "file": "presentations/exec-brief.deck.json" } ]
}
```
**⟳ No `projectId` uuid in the file.** The draft embedded the uuid; a `supabase db reset` or fresh machine regenerates uuids and orphans every `project.json`. **Sync resolves-or-creates the `wb_projects` row by `slug`** and treats slug as the stable disk↔db key. **⟳ `tableName` is authoritative** (§3.1) — Sync applies it, Claude reads it, neither predicts it from sanitize.

### 7.3 Repo wiring so Claude has the domain knowledge
- Add **repo-root `CLAUDE.md`**: orients the 3 areas, dev port, "projects live in `projects/`", "OPFS is unreadable — work on disk," "Supabase is local (`npx supabase start`)," and — ⟳ corrected — "`table_name` comes from `project.json`, not a sanitize rule."
- **⟳ VERIFY-then-move the skills.** The draft asserted `accu_data/.claude/skills` must move to repo root so skills auto-surface. But the three StoneGrove skills are already available in this session with cwd ≠ `accu_data`, so the "only load at cwd=accu_data" premise is weaker than stated (R2). **Confirm the surfacing behavior before treating the move as load-bearing;** if a move is still wanted, do it, otherwise just add a repo-root pointer.
- **Per-project `CLAUDE.md`** points Claude at `research/ANALYSIS-PLAN.md` as source of truth, lists datasets by human name + grain + trust, names the 3 skills, and states the **WRITE CONTRACT**: append/retract in ANALYSIS-PLAN.md (never overwrite — retraction discipline preserves caveats like deprecated `08.MoneyReceived`); results → `analysis-outputs/`, prose → `research/`, decks → `presentations/`, then update `project.json`.
- **"Scaffold new project"** slash-command/skill stamps the folder skeleton + `project.json` + `CLAUDE.md` and resolves-or-creates the `wb_projects` row by slug. Generalize the StoneGrove engagement-handoff flow into a reusable per-project handoff.

### 7.4 The bridge (Sync) — ⟳ idempotent re-bootstrap
Extend the dev-only `apply:'serve'` Vite middleware (`/accu-data/*`) to a `/projects/<slug>/*` read endpoint (+ optional guarded write endpoint for app→disk export of query results — the same endpoint a future in-app editor would use, R1). "Sync project" reads `project.json`, ingests CSVs into DuckDB/OPFS (applying the declared `table_name`, then creating human-named VIEWs §3.1), and **upserts by slug/table_name** so it is safe to re-run. The 27 T-SQL pulls import as `wb_queries` `kind='reference'`, `dialect='sqlserver'`, `runnable=false`.

**＋ Recovery path (new, Phase-6 verify):** a local Supabase reset wipes `wb_*` but disk + OPFS bytes survive. Sync must be an **idempotent re-bootstrap**: resolve-or-create projects by slug, upsert datasets by `table_name`, reconcile OPFS orphan bytes (the existing `missingLocally` flag already handles "Supabase row outlives OPFS bytes" — extend it to the inverse). Verify: `supabase db reset` then Sync restores the full in-app state from disk with no manual steps. **＋ OPFS quota (R3):** multi-customer × many-project multiplies the current 232 MB+ in a single-origin OPFS quota. Add a retention/eviction affordance (evict superseded/non-current-best dataset bytes; "these datasets are on disk but not resident locally" is already representable) — track as known debt, surface a quota meter in the Datasets page.

## 8. StoneGrove + Appointment Outcomes worked example

**StoneGrove Production (Customer project — proves the customer shape):**
- `wb_customers`: StoneGrove (`acculynx_account_number='10748'`). `wb_customer_locations`: the 19 profiled companies (Guns N' Hoses, Moss Roofing, Integrity, A-R Roofing LLC, TEC Western PA, McClellands, Ridge Valley SWFL, The Exterior Company, Lifetime, Ace Pro, Bigfoot, A-R St. Louis, Golden Group, Ridge Valley Raleigh, Arrowhead, Colony-Atlanta, TEC-Hartford, Moss-Cincinnati, Bigfoot-Orlando) `profiled=true`; flagged branches (TEC Connecticut stale, A-R Commercial excluded) `flagged=true`.
- `wb_projects`: "StoneGrove Production", `kind='customer'`, `customer_id=StoneGrove`, `folder_path='projects/stonegrove-production'`.
- `wb_queries` (`kind='reference'`, `dialect='sqlserver'`, `runnable=false`): pulls 01–19; 14a–f current-best `supersedes` 02/03/05/10a/11/12.
- `wb_datasets`: the curated ~14 analysis-outputs from `accuDataManifest.ts` with `display_name` + `trust` + ⟳ slug-namespaced `table_name`; ~60 intermediates importable but flagged non-curated. Attached via `wb_project_datasets`.
- `wb_docs`: BRIEF/STORY/FINDINGS/ANALYSIS-PLAN/COMPANY-SNAPSHOTS with `source_path` → `research/*.md`.
- `wb_presentations`: an **exec-brief** deck and a 19-instance **entity-snapshots** deck from COMPANY-SNAPSHOTS.md.

**Appointment Outcomes (Feature project — ⟳ reference-only in v1):**
- `wb_features`: Appointment Outcomes, `scope='platform'`, `released_on=2026-03-25`.
- `wb_projects`: "Appointment Outcomes", `kind='feature'`, `feature_id=…`, `customer_id=NULL`, `folder_path='projects/appointment-outcomes'`.
- `wb_queries`: pulls 20a/20b/20c/21/22/23 seeded **`kind='reference'`, `runnable=false` — SQL only.**
- **⟳ No `wb_datasets`, `wb_feature_datasets`, charts, or data-backed docs until the 20–23 CSV extracts exist on disk.** Verified absent from repo and Downloads; regenerating requires T-SQL against the live SQL Server the local tool cannot reach. **Explicit prerequisite task (Phase 3/6):** "obtain or regenerate the appointment extracts," then relocate into `projects/_features/appointment-outcomes/`. `23-company-mrr`, once obtained, is a shared billing lookup attachable to both projects via M2M (`role='reference'`) with zero byte duplication. See Decision 2.

**Customer-derived candidate Features (seed to show range, `scope='customer-derived'`):** Supplier Integration (pull 19), Mobile Crew App Completion (pull 10), Order Sizing in Squares (pull 17), Estimate→Order Drift (16/17). Each a `wb_features` row tagged onto StoneGrove Production via `wb_project_features`, shown on its FeatureShell — a Feature backed by one customer's evidence (N=1; flagged not-yet-generalized).

## 9. Phased roadmap

**Phase 0 — Prereqs & de-risk (no user-visible change).**
- Refactor `DataWorkbenchLayout` + `AccuLynxLayout` off `pathname.split()` indices to `useParams`/relative routing. *Verify:* existing `/data/*` and `/acculynx/*` tab highlighting still correct.
- ⟳ **Verify** skill auto-surfacing behavior at repo root (R2); add repo-root `CLAUDE.md`; move skills only if the move is actually load-bearing.

**Phase 1 — Workbench upgrades (already-agreed; still global, no project layer yet).**
- Add **Schema Browser** tab (reads DuckDB `information_schema`).
- Swap workbench **Tabs → DetailsNavigation** (Datasets | Schema | SQL | Saved Queries | Charts).
- Extend manifest/import to the **27 human-named source-pulls** incl. 20–23 as `wb_queries kind='reference'`; add `display_name` + supersession badges. ⟳ Add the SQL-console **"insert table" palette** (human names → real identifiers). *Verify:* all 27 pulls show human titles; superseded ones collapse behind "history"; PM can insert a table by its display name.

**Phase 2 — Entities & project scoping (Supabase 021/022/022b).** [NET-NEW schema]
- Ship 021/022/022b; ⟳ widen the `wb_datasets.source` enum to include `'pull'`; add entities/joins/dependency-link; thread nullable `project_id`; ⟳ seed the legal **Scratch** project (`kind='scratch'`) and backfill existing rows to it.
- ⟳ Adopt **project-slug-namespaced `table_name`** for new datasets (grandfather StoneGrove's existing names or one-time rename in seed).
- Build `/projects` directory + ProjectShell/ProjectTopNav; mount Phase-1 workbench under `/projects/:projectId/data/*`; `/data/*` → redirect. *Verify:* picking a project **filters** its datasets/queries/charts lists (metadata filter, honestly — SQL console still global); Scratch holds prior state; the CHECK accepts Scratch and rejects a non-scratch project with neither customer nor feature.

**Phase 3 — Customer & Feature directories + rollups (Supabase 025 seed).** [NET-NEW UI]
- CustomersListPage/CustomerShell, FeaturesListPage/FeatureShell; `wb_customer_locations` UI; seed StoneGrove + Appointment Outcomes (⟳ reference-only) + candidate features. **⟳ Prereq task:** obtain/regenerate the 20–23 extracts before wiring any Appointment-Outcomes *data*. *Verify:* CustomerShell rolls up all StoneGrove projects; FeatureShell rolls up Appointment Outcomes (SQL only until extracts land).

**Phase 4 — Docs library (Supabase 023).** [NET-NEW]
- `wb_docs` + DocsListPage/DocViewerPage (view-only) + "Import from disk". Backfill the 6 StoneGrove docs. *Verify:* BRIEF/STORY/FINDINGS render under their project; FINDINGS-appointment-outcomes also shows on FeatureShell.

**Phase 5 — Presentations (Supabase 024) + DS template gallery.** [NET-NEW — largest surface]
- Code layout registry + `/design/presentation-template` gallery; `wb_presentation_templates` rows; `PresentationBuilderPage`/`PresentationViewerPage` with trust-caveat slots. ⟳ Bind decks to **chart_id + inline markdown only** (no doc fragments in v1). **Ship `snapshot-card` first** (19 uniform StoneGrove instances; props typed from COMPANY-SNAPSHOTS.md). *Verify:* a deck renders live charts from the current project; deleting a chart shows a placeholder not a crash; a directional-only metric shows its caveat.

**Phase 6 — Claude-local loop hardening.** [NET-NEW]
- ⟳ `project.json` loader (**slug-keyed**, `table_name`-authoritative) replaces `accuDataManifest.ts` (verified to stop at `19d`, missing 20–23); "Sync project" (extended Vite middleware, ⟳ **idempotent re-bootstrap**); ⟳ query↔dataset **pre-run dependency check** ("needs table X, not synced"); ⟳ human-named VIEW generation; per-project `CLAUDE.md`; "scaffold new project" skill; relocate Appointment-Outcomes CSVs into `projects/_features/` *if/once obtained*. *Verify:* scaffold a fresh project, drop CSV + project.json, run Sync → dataset appears with its human name and declared `table_name`; `supabase db reset` then Sync fully restores in-app state from disk (⟳ recovery path); a query over an unsynced table warns before RUN.

**Phase 7 — In-app editing (deferred; resolves R1).** [OPTIONAL]
- `DocEditorPage` / deck write-back via the guarded write endpoint, once the read/render loop is proven. Committing to two-way sync here removes the IA↔sync-direction contradiction the draft left open.

**Net-new vs reshape:** Phases 0–1 reshape existing code + schema; 2–7 are net-new. Docs + presentations (4–5) are the biggest unknowns and should be timeboxed conservatively.

## 10. Risks carried (from adversarial pass)
- **R1 — edit surfaces vs one-way sync:** DocEditor/PresentationBuilder write-back contradict v1's one-way disk-authoritative sync. Resolved by **deferring editors to Phase 7** (or committing to the guarded write endpoint then).
- **R2 — skill move premise:** the three skills already surface with cwd ≠ accu_data; **verify before treating the move as load-bearing** (Phase 0).
- **R3 — OPFS quota:** multi-customer multiplies 232 MB+ in single-origin OPFS with no eviction. Add retention affordance + quota meter (§7.4); tracked debt.
- **R4 — source enum:** `wb_datasets.source` CHECK rejects `'pull'`; **widened in 022** (§2.3).
- **Import Tool "Locations" vs Customer:** kept separate in v1 (working tool, don't destabilize); reconciliation logged as debt.