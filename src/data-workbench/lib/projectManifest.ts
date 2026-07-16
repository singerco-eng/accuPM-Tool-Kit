/**
 * Types + loader for the on-disk `project.json` contract (PLAN §7.2).
 *
 * Each project lives on disk at `projects/<slug>/` and is served (dev only) at
 * `/project-files/<slug>/*` by the projectFilesDevServer middleware in
 * vite.config.ts. `project.json` is the disk <-> DuckDB contract: disk is the
 * ONLY store (Owner Decision D1); DuckDB/OPFS are derived, rebuilt per session.
 *
 * Keyed on `slug` — the universal key. The manifest also carries the project's
 * own metadata (status/narrative/sort/timestamps, formerly wb_projects columns).
 *
 * `tableName` is AUTHORITATIVE (PLAN §3.1): Sync applies it verbatim when
 * registering the CSV into DuckDB. It is NOT predicted from a sanitize rule.
 */

export type ProjectKind = 'customer' | 'feature' | 'mixed' | 'scratch'
export type SourceDialect = 'sqlserver' | 'duckdb'
export type DatasetSource = 'upload' | 'pull' | 'derived'

/** Trust flags surfaced as badges / slide caveat slots. All optional. */
export interface ManifestTrust {
  deprecated?: boolean
  directional_only?: boolean
  stale?: boolean
  not_measurable?: boolean
}

export interface ManifestCustomer {
  slug: string
  acculynxAccount?: string
}

export interface ManifestFeature {
  slug: string
}

export interface ManifestDataset {
  /** Human name shown everywhere (un-prefixed). */
  displayName: string
  /** Path relative to projects/<slug>/, e.g. 'analysis-outputs/master_scorecard.csv'. */
  file: string
  /** Authoritative DuckDB table name (slug-namespaced, e.g. 'sg__master_scorecard'). */
  tableName: string
  /** Human description of one row. */
  grain?: string
  source?: DatasetSource
  trust?: ManifestTrust
  /** Ordinal of the pull that supersedes this dataset (e.g. '14d'). */
  supersededBy?: string
}

export interface ManifestPull {
  /** Human ordinal, e.g. '02', '14', '20b'. */
  ordinal: string
  /** Path relative to projects/<slug>/, e.g. 'pulls/02-orders.sql'. */
  file: string
  humanName: string
  sourceTable?: string
  dialect: SourceDialect
  runnable: boolean
}

export interface ManifestDoc {
  /** Path relative to projects/<slug>/, e.g. 'research/FINDINGS.md'. */
  file: string
  /** Human title shown in the Documents UI. Falls back to the filename when absent. */
  title?: string
  kind: string
}

/**
 * A deck entry. The `.deck.json` file holds ONLY the slides (a JSON array); all
 * deck METADATA — slug, name, status, updatedAt — lives here in the manifest.
 * Deck delete = remove this entry (the file stays behind as a safe orphan).
 */
export interface ManifestPresentation {
  /** Path relative to projects/<slug>/, e.g. 'presentations/exec-brief.deck.json'. */
  file: string
  /** Deck slug (route key), e.g. 'exec-brief'. Falls back to the filename stem. */
  slug?: string
  /** Human deck title. */
  name?: string
  /** 'draft' | 'ready' (kept as string for forward-compat). */
  status?: string
  /** ISO timestamp of the last builder save. */
  updatedAt?: string
  /** Free-text deck intent captured at creation, e.g. 'exec brief'. NEVER an enum. */
  intent?: string
  /** Free-text audience, e.g. 'execs'. */
  audience?: string
  /** Append-only review outcomes ("how did it land"), recorded at /checkin. */
  feedback?: ManifestDeckFeedback[]
}

export interface ManifestDeckFeedback {
  /** YYYY-MM-DD of the review/presentation. */
  date: string
  /** Plain-language outcome, e.g. 'exec review: funnel slide cut, table carried the meeting'. */
  note: string
}

/**
 * A cached MCP-connector fetch, written to disk so a fresh headless agent (and
 * the browser via /project-files) can reuse it without re-fetching (token drain).
 * See the connector-cache doctrine in context/AGENT-CONTRACT.md. Connector-agnostic.
 */
export interface ManifestConnector {
  /** Source connector, e.g. 'linear' | 'pendo' | 'bigquery' (free-form). */
  connector: string
  /** Path relative to projects/<slug>/, e.g. 'connectors/bigquery/mrr-by-month.csv'. */
  file: string
  /** The query / params used to fetch it (for provenance + refresh). */
  query?: string
  /** ISO timestamp of the fetch, e.g. '2026-07-15T14:00:00Z'. */
  fetchedAt?: string
  /** Freshness policy: a TTL like '30d', or 'volatile' | 'stable'. */
  freshness?: string
  trust?: ManifestTrust
  note?: string
}

/**
 * A user-supplied context item — a prose note the PM wrote in-app, or an
 * uploaded artifact (pdf/png/csv/txt/…) — living under `projects/<slug>/context/`.
 * This is "what the human told me about this project" (orientation, goals,
 * constraints), kept distinct from `research/` = "what the agent concluded".
 * See the per-project context feature (PLAN §A). Additive; old readers unaffected.
 */
export interface ManifestContextItem {
  /** Path relative to projects/<slug>/, e.g. 'context/goals-and-scope.md'. */
  file: string
  /** Human title shown in the Context UI. */
  title: string
  /** 'note' = user-authored prose markdown; 'attachment' = uploaded artifact. */
  kind: 'note' | 'attachment'
  /** ISO date/time the item was added, e.g. '2026-07-15'. */
  addedAt?: string
  /** Optional short annotation (what this attachment is / why it matters). */
  note?: string
}

/**
 * An agent session-handoff file under `projects/<slug>/checkpoints/` —
 * `session-checkpoint.md` (rolling current-state) or `log.md` (append-only session log).
 * See the check-in doctrine in context/AGENT-CONTRACT.md. Additive; old readers unaffected.
 */
export interface ManifestCheckpoint {
  /** Path relative to projects/<slug>/, e.g. 'checkpoints/session-checkpoint.md'. */
  file: string
  /** ISO date of the last check-in that touched it, e.g. '2026-07-16'. */
  updatedAt?: string
  note?: string
}

export interface ProjectManifest {
  schemaVersion: number
  slug: string
  name: string
  kind: ProjectKind
  /** 'active' (default when absent) | 'archived'. Archive = flip this here. */
  status?: 'active' | 'archived'
  /** Project narrative shown on the Overview page (was wb_projects.narrative). */
  narrative?: string
  /** Explicit sort position in project lists (was wb_projects.sort; default 0). */
  sort?: number
  /** ISO timestamp the project was created (was wb_projects.created_at). */
  createdAt?: string
  /** ISO timestamp of the last manifest-level update (was wb_projects.updated_at). */
  updatedAt?: string
  customer?: ManifestCustomer
  feature?: ManifestFeature
  features: string[]
  datasets: ManifestDataset[]
  pulls: ManifestPull[]
  docs: ManifestDoc[]
  presentations: ManifestPresentation[]
  /** Cached connector fetches (optional; connector-cache doctrine, context/AGENT-CONTRACT.md). */
  connectors: ManifestConnector[]
  /** User-supplied context notes + attachments (optional; per-project context, PLAN §A). */
  context: ManifestContextItem[]
  /** Agent session-handoff files (optional; check-in doctrine, context/AGENT-CONTRACT.md). */
  checkpoints: ManifestCheckpoint[]
}

/** Dev-only base path served by projectFilesDevServer in vite.config.ts. */
export const PROJECT_FILES_BASE = '/project-files'

/** Absolute in-app URL of a file inside a project's on-disk folder. */
export function projectFileUrl(slug: string, relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '')
  return `${PROJECT_FILES_BASE}/${slug}/${clean}`
}

/**
 * Route slug (:docSlug) for a manifest doc: filename, lowercased, '.md' stripped
 * (e.g. 'research/ANALYSIS-PLAN.md' → 'analysis-plan'). Matches the slug the old
 * wb_docs import derived, so previously-minted document links keep resolving.
 */
export function docSlugFromFile(file: string): string {
  const base = file.split('/').pop() ?? file
  return base.replace(/\.md$/i, '').toLowerCase()
}

class ProjectManifestError extends Error {
  constructor(slug: string, detail: string) {
    super(`Invalid project.json for "${slug}": ${detail}`)
    this.name = 'ProjectManifestError'
  }
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

const PROJECT_KINDS: readonly ProjectKind[] = ['customer', 'feature', 'mixed', 'scratch']

function parseDataset(slug: string, raw: unknown, i: number): ManifestDataset {
  if (!isRecord(raw)) throw new ProjectManifestError(slug, `datasets[${i}] is not an object`)
  if (typeof raw.displayName !== 'string' || !raw.displayName)
    throw new ProjectManifestError(slug, `datasets[${i}].displayName missing`)
  if (typeof raw.file !== 'string' || !raw.file)
    throw new ProjectManifestError(slug, `datasets[${i}].file missing`)
  if (typeof raw.tableName !== 'string' || !raw.tableName)
    throw new ProjectManifestError(slug, `datasets[${i}].tableName missing`)
  return {
    displayName: raw.displayName,
    file: raw.file,
    tableName: raw.tableName,
    grain: typeof raw.grain === 'string' ? raw.grain : undefined,
    source: typeof raw.source === 'string' ? (raw.source as DatasetSource) : undefined,
    trust: isRecord(raw.trust) ? (raw.trust as ManifestTrust) : undefined,
    supersededBy: typeof raw.supersededBy === 'string' ? raw.supersededBy : undefined,
  }
}

function parsePull(slug: string, raw: unknown, i: number): ManifestPull {
  if (!isRecord(raw)) throw new ProjectManifestError(slug, `pulls[${i}] is not an object`)
  if (typeof raw.ordinal !== 'string')
    throw new ProjectManifestError(slug, `pulls[${i}].ordinal missing`)
  if (typeof raw.file !== 'string' || !raw.file)
    throw new ProjectManifestError(slug, `pulls[${i}].file missing`)
  if (typeof raw.humanName !== 'string' || !raw.humanName)
    throw new ProjectManifestError(slug, `pulls[${i}].humanName missing`)
  return {
    ordinal: raw.ordinal,
    file: raw.file,
    humanName: raw.humanName,
    sourceTable: typeof raw.sourceTable === 'string' ? raw.sourceTable : undefined,
    dialect: raw.dialect === 'duckdb' ? 'duckdb' : 'sqlserver',
    runnable: raw.runnable === true,
  }
}

function parseDoc(slug: string, raw: unknown, i: number): ManifestDoc {
  if (!isRecord(raw)) throw new ProjectManifestError(slug, `docs[${i}] is not an object`)
  if (typeof raw.file !== 'string' || !raw.file)
    throw new ProjectManifestError(slug, `docs[${i}].file missing`)
  if (typeof raw.kind !== 'string' || !raw.kind)
    throw new ProjectManifestError(slug, `docs[${i}].kind missing`)
  return {
    file: raw.file,
    title: typeof raw.title === 'string' ? raw.title : undefined,
    kind: raw.kind,
  }
}

function parsePresentation(slug: string, raw: unknown, i: number): ManifestPresentation {
  if (!isRecord(raw)) throw new ProjectManifestError(slug, `presentations[${i}] is not an object`)
  if (typeof raw.file !== 'string' || !raw.file)
    throw new ProjectManifestError(slug, `presentations[${i}].file missing`)
  const feedback = Array.isArray(raw.feedback)
    ? raw.feedback
        .filter(isRecord)
        .filter((f) => typeof f.date === 'string' && typeof f.note === 'string')
        .map((f) => ({ date: f.date as string, note: f.note as string }))
    : undefined
  return {
    file: raw.file,
    slug: typeof raw.slug === 'string' ? raw.slug : undefined,
    name: typeof raw.name === 'string' ? raw.name : undefined,
    status: typeof raw.status === 'string' ? raw.status : undefined,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : undefined,
    intent: typeof raw.intent === 'string' ? raw.intent : undefined,
    audience: typeof raw.audience === 'string' ? raw.audience : undefined,
    feedback,
  }
}

function parseConnector(slug: string, raw: unknown, i: number): ManifestConnector {
  if (!isRecord(raw)) throw new ProjectManifestError(slug, `connectors[${i}] is not an object`)
  if (typeof raw.connector !== 'string' || !raw.connector)
    throw new ProjectManifestError(slug, `connectors[${i}].connector missing`)
  if (typeof raw.file !== 'string' || !raw.file)
    throw new ProjectManifestError(slug, `connectors[${i}].file missing`)
  return {
    connector: raw.connector,
    file: raw.file,
    query: typeof raw.query === 'string' ? raw.query : undefined,
    fetchedAt: typeof raw.fetchedAt === 'string' ? raw.fetchedAt : undefined,
    freshness: typeof raw.freshness === 'string' ? raw.freshness : undefined,
    trust: isRecord(raw.trust) ? (raw.trust as ManifestTrust) : undefined,
    note: typeof raw.note === 'string' ? raw.note : undefined,
  }
}

function parseContext(slug: string, raw: unknown, i: number): ManifestContextItem {
  if (!isRecord(raw)) throw new ProjectManifestError(slug, `context[${i}] is not an object`)
  if (typeof raw.file !== 'string' || !raw.file)
    throw new ProjectManifestError(slug, `context[${i}].file missing`)
  if (typeof raw.title !== 'string' || !raw.title)
    throw new ProjectManifestError(slug, `context[${i}].title missing`)
  const kind: 'note' | 'attachment' = raw.kind === 'attachment' ? 'attachment' : 'note'
  return {
    file: raw.file,
    title: raw.title,
    kind,
    addedAt: typeof raw.addedAt === 'string' ? raw.addedAt : undefined,
    note: typeof raw.note === 'string' ? raw.note : undefined,
  }
}

function parseCheckpoint(slug: string, raw: unknown, i: number): ManifestCheckpoint {
  if (!isRecord(raw)) throw new ProjectManifestError(slug, `checkpoints[${i}] is not an object`)
  if (typeof raw.file !== 'string' || !raw.file)
    throw new ProjectManifestError(slug, `checkpoints[${i}].file missing`)
  return {
    file: raw.file,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : undefined,
    note: typeof raw.note === 'string' ? raw.note : undefined,
  }
}

/** Validate an already-parsed JSON value into a ProjectManifest (defensive). */
export function parseProjectManifest(slug: string, raw: unknown): ProjectManifest {
  if (!isRecord(raw)) throw new ProjectManifestError(slug, 'root is not an object')
  if (raw.schemaVersion !== 1)
    throw new ProjectManifestError(slug, `unsupported schemaVersion ${String(raw.schemaVersion)}`)
  if (typeof raw.slug !== 'string' || !raw.slug)
    throw new ProjectManifestError(slug, 'slug missing')
  if (raw.slug !== slug)
    throw new ProjectManifestError(slug, `slug mismatch (file says "${raw.slug}")`)
  if (typeof raw.name !== 'string' || !raw.name)
    throw new ProjectManifestError(slug, 'name missing')
  if (typeof raw.kind !== 'string' || !PROJECT_KINDS.includes(raw.kind as ProjectKind))
    throw new ProjectManifestError(slug, `invalid kind "${String(raw.kind)}"`)

  const datasets = Array.isArray(raw.datasets)
    ? raw.datasets.map((d, i) => parseDataset(slug, d, i))
    : []
  const pulls = Array.isArray(raw.pulls) ? raw.pulls.map((p, i) => parsePull(slug, p, i)) : []
  const docs = Array.isArray(raw.docs) ? raw.docs.map((d, i) => parseDoc(slug, d, i)) : []
  const presentations = Array.isArray(raw.presentations)
    ? raw.presentations.map((p, i) => parsePresentation(slug, p, i))
    : []
  const connectors = Array.isArray(raw.connectors)
    ? raw.connectors.map((c, i) => parseConnector(slug, c, i))
    : []
  const context = Array.isArray(raw.context)
    ? raw.context.map((c, i) => parseContext(slug, c, i))
    : []
  const checkpoints = Array.isArray(raw.checkpoints)
    ? raw.checkpoints.map((c, i) => parseCheckpoint(slug, c, i))
    : []
  const features = Array.isArray(raw.features)
    ? raw.features.filter((f): f is string => typeof f === 'string')
    : []

  return {
    schemaVersion: 1,
    slug: raw.slug,
    name: raw.name,
    kind: raw.kind as ProjectKind,
    status: raw.status === 'archived' ? 'archived' : 'active',
    narrative: typeof raw.narrative === 'string' && raw.narrative ? raw.narrative : undefined,
    sort: typeof raw.sort === 'number' && Number.isFinite(raw.sort) ? raw.sort : undefined,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : undefined,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : undefined,
    customer: isRecord(raw.customer) && typeof raw.customer.slug === 'string'
      ? {
          slug: raw.customer.slug,
          acculynxAccount:
            typeof raw.customer.acculynxAccount === 'string'
              ? raw.customer.acculynxAccount
              : undefined,
        }
      : undefined,
    feature: isRecord(raw.feature) && typeof raw.feature.slug === 'string'
      ? { slug: raw.feature.slug }
      : undefined,
    features,
    datasets,
    pulls,
    docs,
    presentations,
    connectors,
    context,
    checkpoints,
  }
}

/**
 * Fetch + validate `projects/<slug>/project.json` via the dev middleware.
 * Throws a clear ProjectManifestError if missing or malformed.
 */
export async function loadProjectManifest(slug: string): Promise<ProjectManifest> {
  const url = projectFileUrl(slug, 'project.json')
  let res: Response
  try {
    res = await fetch(url)
  } catch (cause) {
    throw new ProjectManifestError(slug, `fetch failed for ${url}: ${String(cause)}`)
  }
  if (!res.ok) {
    throw new ProjectManifestError(slug, `${url} returned HTTP ${res.status}`)
  }
  let json: unknown
  try {
    json = await res.json()
  } catch (cause) {
    throw new ProjectManifestError(slug, `${url} is not valid JSON: ${String(cause)}`)
  }
  return parseProjectManifest(slug, json)
}
