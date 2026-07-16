export interface ColumnInfo {
  name: string
  type: string
}

export interface QueryResult {
  columns: ColumnInfo[]
  rows: Record<string, unknown>[]
  rowCount: number
  elapsedMs: number
}

export type DatasetSource = 'upload' | 'reference' | 'pull'
export type SourceDialect = 'sqlserver' | 'duckdb'

export interface WbDataset {
  id: string
  table_name: string
  original_filename: string
  opfs_path: string
  columns: ColumnInfo[]
  row_count: number | null
  byte_size: number | null
  source: DatasetSource
  created_at: string
  updated_at: string
  /** Manifest entry exists on disk but the CSV bytes are not in this browser's OPFS. */
  missingLocally?: boolean
  /** Human-facing name, un-prefixed (table_name may be project-slug-namespaced). */
  display_name?: string | null
  /** Source-pull ordinal: '02', '14d', '20b'. */
  pull_ordinal?: string | null
  /** Dialect of the pull that produced this dataset. */
  source_dialect?: SourceDialect | null
  /** Underlying source-DB view/table, e.g. 'vwProductionOrders'. */
  source_table?: string | null
  /** Dataset this one supersedes (14a-f supersedes 02/03/05/...; 13a supersedes 07). */
  supersedes_id?: string | null
  /** Trust flags: { deprecated, directional_only, stale, not_measurable }. */
  trust?: Record<string, unknown>
}

export type QueryKind = 'reference' | 'analysis'
export type QueryDialect = 'sqlserver' | 'duckdb'

export interface WbQuery {
  id: string
  name: string
  description: string | null
  sql: string
  last_run_at: string | null
  created_at: string
  updated_at: string
  /** Optional human-facing label distinct from the unique `name`. */
  display_name?: string | null
  /** 'reference' = provenance/source pull; 'analysis' = user query. */
  kind?: QueryKind
  /** SQL dialect the text is written in; reference pulls are 'sqlserver'. */
  dialect?: QueryDialect
  /** False for reference pulls that cannot run in DuckDB. */
  runnable?: boolean
  /** Source-DB table this query pulls from, when known. */
  source_table?: string | null
  /** Explicit sort position; nulls sort last. */
  ordinal?: number | null
  /** Owning project (backfilled to the Scratch project for pre-existing rows). */
  project_id: string | null
  /** Optional feature this query is attributed to. */
  feature_id?: string | null
}

export type ChartType = 'bar' | 'line' | 'area' | 'pie' | 'scatter'

export interface ChartConfig {
  x: string
  y: string[]
  series?: string
  stacked?: boolean
}

export interface WbChart {
  id: string
  query_id: string
  name: string
  chart_type: ChartType
  config: ChartConfig
  created_at: string
  updated_at: string
  /** Owning project (backfilled to the Scratch project for pre-existing rows). */
  project_id: string | null
  /** Optional feature this chart is attributed to. */
  feature_id?: string | null
}

export type WorkbenchStatus = 'booting' | 'hydrating' | 'ready' | 'error'

// --- PM Toolkit entities (migrations 022/023) ---------------------------------

export type EntityStatus = 'active' | 'archived'
export type FeatureScope = 'platform' | 'customer-derived'
export type ProjectKind = 'customer' | 'feature' | 'mixed' | 'scratch'

export interface WbCustomer {
  id: string
  slug: string
  name: string
  acculynx_account_number: string | null
  status: EntityStatus
  notes: string | null
  created_at: string
  updated_at: string
}

export interface WbFeature {
  id: string
  slug: string
  name: string
  description: string | null
  scope: FeatureScope
  released_on: string | null
  created_at: string
  updated_at: string
}

export interface WbProject {
  id: string
  slug: string
  name: string
  kind: ProjectKind
  customer_id: string | null
  feature_id: string | null
  folder_path: string | null
  narrative: string | null
  status: EntityStatus
  sort: number
  created_at: string
  updated_at: string
}

export interface WbCustomerLocation {
  id: string
  customer_id: string
  name: string
  in_scope: boolean
  profiled: boolean
  flagged: boolean
  note: string | null
  created_at: string
  updated_at: string
}

/** Membership row: attaches a (project-agnostic) dataset to a project. */
export interface WbProjectDataset {
  project_id: string
  dataset_id: string
  role: string | null
  added_at: string
}

// --- PM Toolkit docs (migration 027) ------------------------------------------

export type DocKind = 'brief' | 'story' | 'findings' | 'plan' | 'snapshot' | 'note'

/** A markdown doc mirrored from disk; disk wins on conflict, upserted on (project_id, slug). */
export interface WbDoc {
  id: string
  project_id: string
  feature_id: string | null
  title: string
  slug: string
  kind: DocKind
  body_md: string
  /** projects/<slug>/research/*.md — the on-disk source of truth. */
  source_path: string | null
  /** Trust flags: { deprecated, directional_only, stale, not_measurable }. */
  trust: Record<string, unknown>
  sort: number
  created_at: string
  updated_at: string
}

// --- PM Toolkit presentations (migration 028) ---------------------------------

/**
 * The 8 slide layouts (plan §5.2). Each has its own inline-prop schema; layouts
 * bind ONLY to inline markdown/props (locked decision #3 — no doc-fragment
 * binding, no live-chart binding). Renderers must treat malformed props as a
 * visible "missing artifact" placeholder, never a crash.
 */
export type SlideLayout =
  // AccuLynx canon (unbranded) — a presentation-scaled inline table.
  | 'data-table'
  // AccuLynx-branded demo templates (from Demo Template.pptx / the Job Comms PDD deck)
  | 'demo-title'
  | 'demo-transition'
  | 'demo-standard'
  // Bullet-forward content preset — shares the demo-standard content renderer.
  | 'demo-bullets'
  // Bespoke, purpose-built data slides (not stock templates — inline data props).
  | 'data-ramp'
  | 'data-funnel'
  | 'data-value-skew'
  // Story-specific bespoke data slides (Material & Labor appointment investigation).
  | 'data-calendar'
  | 'data-distribution'
  | 'data-flow'
  | 'data-booking-block'
  | 'data-quotes'
  | 'data-volume'
  | 'data-month-grid'

/** One ordered slide in a deck. `props` shape is keyed by `layout` (§5.2). */
export interface Slide {
  id: string
  layout: SlideLayout
  props: Record<string, unknown>
}

/** Presentation status: 'draft' (in progress) | 'ready' (presentable). */
export type PresentationStatus = 'draft' | 'ready'

/** Thin catalog row; the actual layout components live in code (src/presentations/). */
export interface WbPresentationTemplate {
  id: string
  slug: string
  name: string
  description: string | null
  /** Optional template-level layout hints; components are code, this is metadata. */
  layout: Record<string, unknown>
  created_at: string
  updated_at: string
}

/** A deck: an ordered array of slides with inline props, scoped to a project. */
export interface WbPresentation {
  id: string
  project_id: string
  feature_id: string | null
  title: string
  slug: string
  template_id: string | null
  /** Ordered slides; each carries inline markdown/props (§5.2). */
  deck: Slide[]
  status: PresentationStatus
  created_at: string
  updated_at: string
}
