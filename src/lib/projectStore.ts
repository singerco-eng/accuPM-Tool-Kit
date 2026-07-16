/**
 * projectStore — typed disk-store API (Owner Decision D1: disk is the ONLY
 * store; slug is the universal key).
 *
 * Thin, typed wrappers over the `/project-files` dev middleware (vite.config.ts)
 * via the `projectFiles.ts` primitives. Contracts:
 *
 *   GET  /project-files/index.json                      → ProjectIndexEntry[]
 *   GET  projects/registry.json                         → Registry (read-only v1)
 *   R/W  projects/<slug>/queries.json                   → StoredQuery[]   (missing = [])
 *   R/W  projects/<slug>/charts.json                    → StoredChart[]   (missing = [])
 *   R/W  projects/<slug>/presentations/<x>.deck.json    → Slide[] (slides ONLY;
 *        deck metadata lives in project.json presentations[])
 *   R/W  projects/<slug>/project.json                   → manifest (read-splice-write)
 *
 * All writes are dev-only (the middleware 404s in a production build).
 */

import type { Slide } from '../data-workbench/lib/types'
import {
  ProjectFileWriteError,
  readProjectJson,
  readProjectJsonFile,
  writeProjectFile,
} from '../data-workbench/lib/projectFiles'
import {
  parseProjectManifest,
  PROJECT_FILES_BASE,
  type ProjectManifest,
} from '../data-workbench/lib/projectManifest'

// ---------------------------------------------------------------------------
// Contract types
// ---------------------------------------------------------------------------

/** One entry of GET /project-files/index.json (manifest re-validated client-side). */
export interface ProjectIndexEntry {
  slug: string
  manifest: ProjectManifest
}

/**
 * projects/registry.json — the cross-project entity registry, migrated 1:1 from
 * the old wb_{customers,features,customer_locations,project_features} tables
 * with uuid ids dropped and uuid FKs replaced by slugs. READ-ONLY in v1
 * (hand-editable on disk; the middleware rejects writes to it by construction).
 * Field names keep the DB snake_case so row shapes stay close to the old hooks.
 */
export interface RegistryCustomer {
  slug: string
  name: string
  acculynx_account_number: string | null
  status: 'active' | 'archived'
  notes: string | null
}

export interface RegistryFeature {
  slug: string
  name: string
  description: string | null
  scope: 'platform' | 'customer-derived'
  released_on: string | null
}

/** Locations have no slug of their own — `name` is the human key. */
export interface RegistryCustomerLocation {
  customer_slug: string
  name: string
  in_scope: boolean
  profiled: boolean
  flagged: boolean
  note: string | null
}

export interface RegistryProjectFeature {
  project_slug: string
  feature_slug: string
}

export interface Registry {
  customers: RegistryCustomer[]
  features: RegistryFeature[]
  customerLocations: RegistryCustomerLocation[]
  projectFeatures: RegistryProjectFeature[]
}

/** One entry of a StoredQuery's history — a full SQL snapshot plus a note. */
export interface QueryRevision {
  date: string
  note: string
  sql: string
}

/**
 * One saved analysis query in projects/<slug>/queries.json. `id` is the
 * slugified name (see `queryIdFromName`). Reference pulls are NOT here — they
 * come from the manifest `pulls[]`.
 *
 * PMs never author or organize these — the agent does. What the PM sees is the
 * read-only STORY of a query: `purpose` (why it exists) plus `revisions[]`
 * (how it evolved; every save appends one). Both fields are defensive on read
 * (see `readQueries`): missing `purpose` falls back to the legacy
 * `description` field, then ''; missing `revisions` becomes [].
 */
export interface StoredQuery {
  id: string
  name: string
  /** What this query answers — the PM-facing story line. */
  purpose: string
  /** Legacy pre-purpose field; still read as the `purpose` fallback. */
  description?: string
  sql: string
  createdAt: string
  updatedAt: string
  lastRunAt?: string
  /** Append-only save history, oldest first. */
  revisions: QueryRevision[]
}

/** One saved chart in projects/<slug>/charts.json. */
export interface StoredChart {
  id: string
  name: string
  /** `id` of the StoredQuery this chart is built on, when query-backed. */
  querySlug?: string
  config: Record<string, unknown>
  createdAt: string
  updatedAt: string
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Slugify a human name into a [a-z0-9-]+ id (query ids, deck slugs, …). */
export function queryIdFromName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

async function fetchJson(url: string): Promise<unknown> {
  let res: Response
  try {
    res = await fetch(`${url}?t=${Date.now()}`, { cache: 'no-store' })
  } catch (cause) {
    throw new ProjectFileWriteError(`GET ${url} failed: ${String(cause)}`)
  }
  if (!res.ok) throw new ProjectFileWriteError(`GET ${url} failed: HTTP ${res.status}`, res.status)
  return (await res.json()) as unknown
}

const stringifyStore = (value: unknown): string => JSON.stringify(value, null, 2) + '\n'

async function readArrayFile<T>(slug: string, relPath: string): Promise<T[]> {
  const raw = await readProjectJsonFile(slug, relPath)
  if (raw === null) return [] // missing file means empty store
  if (!Array.isArray(raw)) {
    throw new ProjectFileWriteError(`projects/${slug}/${relPath} is not a JSON array`)
  }
  return raw as T[]
}

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------

/**
 * All projects on disk, from GET /project-files/index.json. Each manifest is
 * validated with `parseProjectManifest`; an invalid one is skipped (with a
 * console.warn) so one broken project.json can't brick the whole list.
 * Sorted by slug (the server already sorts; kept stable here).
 */
export async function listProjects(): Promise<ProjectIndexEntry[]> {
  const raw = await fetchJson(`${PROJECT_FILES_BASE}/index.json`)
  if (!Array.isArray(raw)) {
    throw new ProjectFileWriteError('/project-files/index.json did not return an array')
  }
  const entries: ProjectIndexEntry[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const { slug, manifest } = item as { slug?: unknown; manifest?: unknown }
    if (typeof slug !== 'string' || !slug) continue
    try {
      entries.push({ slug, manifest: parseProjectManifest(slug, manifest) })
    } catch (err) {
      console.warn(`[projectStore] skipping project "${slug}": ${String(err)}`)
    }
  }
  return entries
}

/** The cross-project entity registry (projects/registry.json). Read-only in v1. */
export async function readRegistry(): Promise<Registry> {
  const raw = await fetchJson(`${PROJECT_FILES_BASE}/registry.json`)
  const r = (raw ?? {}) as Partial<Record<keyof Registry, unknown>>
  return {
    customers: Array.isArray(r.customers) ? (r.customers as RegistryCustomer[]) : [],
    features: Array.isArray(r.features) ? (r.features as RegistryFeature[]) : [],
    customerLocations: Array.isArray(r.customerLocations)
      ? (r.customerLocations as RegistryCustomerLocation[])
      : [],
    projectFeatures: Array.isArray(r.projectFeatures)
      ? (r.projectFeatures as RegistryProjectFeature[])
      : [],
  }
}

/** Raw on-disk shape: v1 files have no purpose/revisions; v0 used description. */
type RawStoredQuery = Omit<StoredQuery, 'purpose' | 'revisions'> & {
  purpose?: unknown
  revisions?: unknown
}

function isQueryRevision(r: unknown): r is QueryRevision {
  if (!r || typeof r !== 'object') return false
  const rev = r as Record<string, unknown>
  return typeof rev.date === 'string' && typeof rev.note === 'string' && typeof rev.sql === 'string'
}

/**
 * Analysis queries for a project. Missing queries.json → []. Defensive on the
 * story fields: a missing/empty `purpose` falls back to the legacy
 * `description`, then ''; a missing/invalid `revisions` becomes [].
 */
export async function readQueries(slug: string): Promise<StoredQuery[]> {
  const raw = await readArrayFile<RawStoredQuery>(slug, 'queries.json')
  return raw.map((q) => ({
    ...q,
    purpose:
      typeof q.purpose === 'string' && q.purpose !== '' ? q.purpose : (q.description ?? ''),
    revisions: Array.isArray(q.revisions) ? q.revisions.filter(isQueryRevision) : [],
  }))
}

/** Replace the WHOLE queries store (read → splice in caller → write all). */
export function writeQueries(slug: string, all: StoredQuery[]): Promise<void> {
  return writeProjectFile(slug, 'queries.json', stringifyStore(all))
}

/** Saved charts for a project. Missing charts.json → []. */
export function readCharts(slug: string): Promise<StoredChart[]> {
  return readArrayFile<StoredChart>(slug, 'charts.json')
}

/** Replace the WHOLE charts store. */
export function writeCharts(slug: string, all: StoredChart[]): Promise<void> {
  return writeProjectFile(slug, 'charts.json', stringifyStore(all))
}

/**
 * Read a deck's slides. `file` is the manifest-relative path from
 * `presentations[].file` (e.g. 'presentations/exec-brief.deck.json').
 * A missing file resolves to [] (a manifest entry may briefly precede its file).
 */
export function readDeck(slug: string, file: string): Promise<Slide[]> {
  return readArrayFile<Slide>(slug, file)
}

/**
 * Write a deck's slides (the builder's save path — decks are bidirectionally
 * disk-native). Writes ONLY the slides array; update deck metadata (name,
 * status, updatedAt) in project.json presentations[] via `updateManifest`.
 */
export function writeDeck(slug: string, file: string, slides: Slide[]): Promise<void> {
  return writeProjectFile(slug, file, stringifyStore(slides))
}

/**
 * Read-splice-write of projects/<slug>/project.json. The manifest is read RAW
 * (unknown keys preserved), handed to `mutate` — which either mutates it in
 * place or returns a replacement object — then written back whole
 * (2-space-indented JSON, trailing newline, matching the on-disk style).
 * Returns the raw object that was written.
 */
export async function updateManifest(
  slug: string,
  mutate: (manifest: Record<string, unknown>) => Record<string, unknown> | void,
): Promise<Record<string, unknown>> {
  const manifest = await readProjectJson(slug)
  const next = mutate(manifest) ?? manifest
  await writeProjectFile(slug, 'project.json', stringifyStore(next))
  return next
}

export type { ProjectManifest, Slide }
