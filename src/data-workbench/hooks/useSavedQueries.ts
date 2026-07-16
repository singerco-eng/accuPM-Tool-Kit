import { useCallback, useEffect, useRef, useState } from 'react'
import { useWorkbench } from '../WorkbenchContext'
import {
  queryIdFromName,
  readQueries,
  writeQueries,
  type QueryRevision,
  type StoredQuery,
} from '../../lib/projectStore'
import { loadProjectManifest, projectFileUrl } from '../lib/projectManifest'
import type { QueryDialect, QueryKind } from '../lib/types'

/**
 * The row shape this hook returns. Field names deliberately mirror the old
 * `WbQuery` DB row (snake_case) so page code renders unchanged; the backing
 * store is now disk:
 *   - analysis queries  → projects/<slug>/queries.json (save-only from the UI;
 *     missing file = []; every save appends a revision — see saveQuery)
 *   - reference pulls   → project.json `pulls[]` (read-only; SQL text lives in
 *     the pull's .sql file on disk and is loaded lazily via `loadQuerySql`)
 */
export interface SavedQueryRow {
  id: string
  name: string
  /** What this query answers — the PM-facing story line ('' on reference pulls). */
  purpose: string
  /** Append-only save history, oldest first (empty on reference pulls). */
  revisions: QueryRevision[]
  sql: string
  last_run_at: string | null
  created_at: string
  updated_at: string
  display_name?: string | null
  kind: QueryKind
  dialect: QueryDialect
  runnable: boolean
  source_table?: string | null
  /** Reference pulls keep their human ordinal ('02', '14d'); analysis rows null. */
  ordinal?: string | null
  /** Reference pulls only: manifest-relative path of the .sql file on disk. */
  file?: string
}

/** Prefix marking read-only reference-pull rows (never a queries.json id). */
const REF_ID_PREFIX = 'ref:'

/** Don't rewrite queries.json for last-run stamps more than once per query per interval. */
const TOUCH_THROTTLE_MS = 30_000

function analysisRow(q: StoredQuery): SavedQueryRow {
  return {
    id: q.id,
    name: q.name,
    purpose: q.purpose,
    revisions: q.revisions,
    sql: q.sql,
    last_run_at: q.lastRunAt ?? null,
    created_at: q.createdAt,
    updated_at: q.updatedAt,
    kind: 'analysis',
    dialect: 'duckdb',
    runnable: true,
    ordinal: null,
  }
}

/** Mint a unique queries.json id from a name: slugify, then de-dupe with -2, -3, … */
function mintQueryId(name: string, taken: Set<string>): string {
  const base = queryIdFromName(name) || 'query'
  if (!taken.has(base)) return base
  let n = 2
  while (taken.has(`${base}-${n}`)) n += 1
  return `${base}-${n}`
}

/**
 * Saved queries for the active project, backed by disk (Owner Decision D1).
 *
 * @param projectSlugOverride - when omitted, the hook scopes to the active
 *   project slug from WorkbenchContext. An explicit `null` (or a null context
 *   slug, i.e. the unscoped/global workbench) falls back to the on-disk
 *   'scratch' project so saves always have a home.
 */
export function useSavedQueries(projectSlugOverride?: string | null) {
  const { activeProjectSlug } = useWorkbench()
  const projectSlug =
    projectSlugOverride !== undefined ? projectSlugOverride : activeProjectSlug
  const storageSlug = projectSlug ?? 'scratch'

  const [queries, setQueries] = useState<SavedQueryRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const lastTouch = useRef<Map<string, number>>(new Map())

  const refresh = useCallback(async () => {
    try {
      const [stored, manifest] = await Promise.all([
        readQueries(storageSlug),
        // A project without a manifest (shouldn't happen) just has no pulls.
        loadProjectManifest(storageSlug).catch(() => null),
      ])
      const analysis = stored
        .map(analysisRow)
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
      const reference: SavedQueryRow[] = (manifest?.pulls ?? []).map((pull) => ({
        id: `${REF_ID_PREFIX}${pull.file}`,
        name: pull.humanName,
        purpose: '',
        revisions: [],
        sql: '', // loaded on demand from the .sql file — see loadQuerySql
        last_run_at: null,
        created_at: '',
        updated_at: '',
        display_name: pull.humanName,
        kind: 'reference',
        dialect: pull.dialect,
        runnable: pull.runnable,
        source_table: pull.sourceTable ?? null,
        ordinal: pull.ordinal,
        file: pull.file,
      }))
      setQueries([...analysis, ...reference])
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
    setLoading(false)
  }, [storageSlug])

  useEffect(() => {
    void refresh()
  }, [refresh])

  /**
   * Resolve a row's SQL text. Analysis rows already carry it; reference pulls
   * load their .sql file from disk via the /project-files GET.
   */
  const loadQuerySql = useCallback(
    async (row: SavedQueryRow): Promise<string> => {
      if (!row.file) return row.sql
      const res = await fetch(projectFileUrl(storageSlug, row.file))
      if (!res.ok) throw new Error(`Could not load ${row.file}: HTTP ${res.status}`)
      return res.text()
    },
    [storageSlug],
  )

  /**
   * Save a query. Every save is a revision: the full SQL snapshot plus a
   * one-line note is appended to `revisions[]` (the PM-facing evolution story),
   * and `purpose` is required so the Queries tab can always say what a query
   * is for.
   */
  const saveQuery = useCallback(
    async (fields: {
      name: string
      sql: string
      purpose: string
      /** One-line "what changed" for this save; defaulted when blank. */
      revisionNote?: string
      id?: string
    }): Promise<SavedQueryRow> => {
      if (fields.id && fields.id.startsWith(REF_ID_PREFIX)) {
        throw new Error('Reference pulls are read-only — save as a new query instead.')
      }
      const purpose = fields.purpose.trim()
      if (!purpose) {
        throw new Error('A purpose is required — one line on what this query is for.')
      }
      const now = new Date().toISOString()
      // Read fresh from disk so a concurrent tab's writes aren't clobbered by
      // stale hook state (whole-array replace semantics).
      const all = await readQueries(storageSlug)
      let saved: StoredQuery
      if (fields.id) {
        const existing = all.find((q) => q.id === fields.id)
        if (!existing) throw new Error(`Saved query "${fields.id}" no longer exists on disk.`)
        existing.name = fields.name
        existing.sql = fields.sql
        existing.purpose = purpose
        existing.updatedAt = now
        existing.revisions.push({
          date: now,
          note: fields.revisionNote?.trim() || 'Updated',
          sql: fields.sql,
        })
        saved = existing
      } else {
        saved = {
          id: mintQueryId(fields.name, new Set(all.map((q) => q.id))),
          name: fields.name,
          purpose,
          sql: fields.sql,
          createdAt: now,
          updatedAt: now,
          revisions: [
            {
              date: now,
              note: fields.revisionNote?.trim() || 'Initial version',
              sql: fields.sql,
            },
          ],
        }
        all.push(saved)
      }
      await writeQueries(storageSlug, all)
      await refresh()
      return analysisRow(saved)
    },
    [refresh, storageSlug],
  )

  /** Stamp lastRunAt on disk. Best-effort (never throws) and throttled per query. */
  const touchLastRun = useCallback(
    async (id: string) => {
      if (id.startsWith(REF_ID_PREFIX)) return
      const nowMs = Date.now()
      const last = lastTouch.current.get(id) ?? 0
      if (nowMs - last < TOUCH_THROTTLE_MS) return
      lastTouch.current.set(id, nowMs)
      try {
        const all = await readQueries(storageSlug)
        const target = all.find((q) => q.id === id)
        if (!target) return
        const stamp = new Date().toISOString()
        target.lastRunAt = stamp
        await writeQueries(storageSlug, all)
        // Cheap local update — no full refresh for a timestamp.
        setQueries((prev) =>
          prev.map((row) => (row.id === id ? { ...row, last_run_at: stamp } : row)),
        )
      } catch (err) {
        console.warn('Could not stamp last-run time:', err)
      }
    },
    [storageSlug],
  )

  return { queries, loading, error, refresh, saveQuery, touchLastRun, loadQuerySql }
}
