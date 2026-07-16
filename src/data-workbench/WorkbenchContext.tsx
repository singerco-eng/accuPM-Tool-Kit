import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { listProjects, updateManifest } from '../lib/projectStore'
import { writeProjectFile } from './lib/projectFiles'
import { withConnection } from './lib/duckdb'
import { deleteOpfsFile, opfsSupported, readOpfsFile, writeOpfsFile } from './lib/opfs'
import { dropTable, loadCsvIntoTable, renameTable, sanitizeTableName } from './lib/ingest'
import { resultToRows } from './lib/resultToRows'
import { syncProject as syncProjectLib, type SyncOutcome, type SyncProgress } from './lib/syncProject'
import type { ManifestDataset } from './lib/projectManifest'
import type { ColumnInfo, DatasetSource, QueryResult, WbDataset, WorkbenchStatus } from './lib/types'

export interface IngestProgress {
  done: number
  total: number
  currentFile?: string
}

/** DuckDB table name for the master source-DB schema catalog (source 'reference'). */
export const SCHEMA_CATALOG_TABLE = 'schema_catalog'

/** Uploads with no active project land in the on-disk scratch project. */
const SCRATCH_SLUG = 'scratch'

interface WorkbenchContextValue {
  status: WorkbenchStatus
  error: string | null
  opfsAvailable: boolean
  hydrateProgress: IngestProgress
  datasets: WbDataset[]
  /** Active project SLUG the workbench is scoped to (null = unscoped/global). The slug IS the id. */
  activeProjectId: string | null
  /** Active project slug (the stable disk key); null when unscoped/global. */
  activeProjectSlug: string | null
  ingestFiles: (files: File[], source?: DatasetSource, onProgress?: (p: IngestProgress) => void) => Promise<{ ok: string[]; failed: { name: string; error: string }[] }>
  /** Ingest a project's on-disk datasets (disk → DuckDB/OPFS) then refresh. */
  syncProject: (slug: string, onProgress?: (p: SyncProgress) => void) => Promise<SyncOutcome>
  deleteDataset: (dataset: WbDataset) => Promise<void>
  renameDataset: (dataset: WbDataset, newTableName: string) => Promise<void>
  runQuery: (sql: string) => Promise<QueryResult>
  refresh: () => Promise<void>
  /** Fetch table-schema.csv from the dev middleware and ingest it as the `schema_catalog` reference table. */
  loadSchemaCatalog: () => Promise<void>
  /** True once the `schema_catalog` table is registered and present in this browser's DuckDB. */
  schemaCatalogReady: boolean
}

const WorkbenchContext = createContext<WorkbenchContextValue | null>(null)

export function useWorkbench(): WorkbenchContextValue {
  const ctx = useContext(WorkbenchContext)
  if (!ctx) throw new Error('useWorkbench must be used within WorkbenchProvider')
  return ctx
}

function basename(path: string): string {
  return path.split('/').pop() ?? path
}

/** Derived OPFS byte-cache path for a table (OPFS is keyed by table name). */
function opfsPathFor(tableName: string): string {
  return `${tableName}.csv`
}

/** Manifest dataset source → workbench DatasetSource ('derived' folds into 'pull'). */
function mapManifestSource(source: ManifestDataset['source']): DatasetSource {
  return source === 'upload' ? 'upload' : 'pull'
}

/**
 * Every manifest-declared dataset, tagged with its owning project slug.
 * Deduped by tableName (tableName is the universal DuckDB key; names are
 * slug-namespaced by convention, so collisions are pathological — first wins).
 */
function collectManifestDatasets(
  entries: { slug: string; manifest: { datasets: ManifestDataset[] } }[],
): { projectSlug: string; ds: ManifestDataset }[] {
  const seen = new Set<string>()
  const out: { projectSlug: string; ds: ManifestDataset }[] = []
  for (const entry of entries) {
    for (const ds of entry.manifest.datasets) {
      if (seen.has(ds.tableName)) continue
      seen.add(ds.tableName)
      out.push({ projectSlug: entry.slug, ds })
    }
  }
  return out
}

// Hydration happens once per browser session, not once per provider mount.
let hydratedOnce = false

/**
 * Reference datasets (e.g. the schema_catalog) live in DuckDB + OPFS only —
 * they are global, not part of any project manifest. Tracked per browser
 * session, module-level so provider remounts (project navigation) keep them.
 */
const sessionReferenceTables = new Map<
  string,
  { originalFilename: string; byteSize: number | null }
>()

export function WorkbenchProvider({
  children,
  projectId = null,
  projectSlug = null,
}: {
  children: ReactNode
  /** Active project slug (the slug IS the id). Null = global. */
  projectId?: string | null
  /** Active project slug; scopes datasets and enables disk Sync. Null = global. */
  projectSlug?: string | null
}) {
  // Slug is the universal key now. Prefer the explicit slug prop; tolerate
  // legacy callers that only pass projectId (treated as a slug).
  const activeProjectSlug = projectSlug ?? projectId
  const activeProjectId = activeProjectSlug
  const [status, setStatus] = useState<WorkbenchStatus>('booting')
  const [error, setError] = useState<string | null>(null)
  const [datasets, setDatasets] = useState<WbDataset[]>([])
  const [hydrateProgress, setHydrateProgress] = useState<IngestProgress>({ done: 0, total: 0 })
  const bootStarted = useRef(false)
  const scopedProjectId = useRef(activeProjectId)
  // tableName → owning project slug, rebuilt on every refresh (delete/rename
  // must know which project.json to splice even in the unscoped/global view).
  const datasetOwners = useRef(new Map<string, string>())

  const refresh = useCallback(async () => {
    const entries = await listProjects()

    // Owner map spans ALL projects (delete/rename need it regardless of scope).
    const allDatasets = collectManifestDatasets(entries)
    const owners = new Map<string, string>()
    for (const { projectSlug: owner, ds } of allDatasets) owners.set(ds.tableName, owner)
    datasetOwners.current = owners

    // Visible list: the active project's manifest datasets, or every project's
    // when unscoped — plus session reference datasets (always global).
    const visible = activeProjectSlug
      ? allDatasets.filter((d) => d.projectSlug === activeProjectSlug)
      : allDatasets

    // A dataset is only usable if its table actually exists in this DuckDB
    // instance (hydration may have found the OPFS file missing).
    const { existing, columnsByTable } = await withConnection(async (conn) => {
      const tablesResult = await conn.query(
        `SELECT table_name FROM information_schema.tables WHERE table_schema = 'main'`,
      )
      const existingSet = new Set<string>(
        tablesResult.toArray().map((r) => (r.toJSON() as { table_name: string }).table_name),
      )
      const columnsResult = await conn.query(
        `SELECT table_name, column_name, data_type FROM information_schema.columns WHERE table_schema = 'main' ORDER BY table_name, ordinal_position`,
      )
      const colMap = new Map<string, ColumnInfo[]>()
      for (const r of columnsResult.toArray()) {
        const row = r.toJSON() as { table_name: string; column_name: string; data_type: string }
        const list = colMap.get(row.table_name) ?? []
        list.push({ name: row.column_name, type: row.data_type })
        colMap.set(row.table_name, list)
      }
      return { existing: existingSet, columnsByTable: colMap }
    })

    const visibleNames = [
      ...visible.map((d) => d.ds.tableName),
      ...sessionReferenceTables.keys(),
    ].filter((name) => existing.has(name))
    const rowCounts = new Map<string, number>()
    await withConnection(async (conn) => {
      for (const name of visibleNames) {
        try {
          const result = await conn.query(`SELECT count(*)::INTEGER AS n FROM "${name}"`)
          rowCounts.set(name, Number((result.toArray()[0]?.toJSON() as { n: number }).n ?? 0))
        } catch {
          // table vanished mid-refresh — treat as uncounted
        }
      }
    })

    const rows: WbDataset[] = []
    for (const { ds } of visible) {
      const opfsPath = opfsPathFor(ds.tableName)
      let byteSize: number | null = null
      if (opfsSupported()) {
        const cached = await readOpfsFile(opfsPath)
        byteSize = cached ? cached.size : null
      }
      rows.push({
        id: ds.tableName,
        table_name: ds.tableName,
        original_filename: basename(ds.file),
        opfs_path: opfsPath,
        columns: columnsByTable.get(ds.tableName) ?? [],
        row_count: rowCounts.get(ds.tableName) ?? null,
        byte_size: byteSize,
        source: mapManifestSource(ds.source),
        created_at: '',
        updated_at: '',
        missingLocally: !existing.has(ds.tableName),
        display_name: ds.displayName,
        trust: (ds.trust as Record<string, unknown> | undefined) ?? undefined,
      })
    }
    for (const [tableName, meta] of sessionReferenceTables) {
      if (rows.some((r) => r.table_name === tableName)) continue
      rows.push({
        id: tableName,
        table_name: tableName,
        original_filename: meta.originalFilename,
        opfs_path: opfsPathFor(tableName),
        columns: columnsByTable.get(tableName) ?? [],
        row_count: rowCounts.get(tableName) ?? null,
        byte_size: meta.byteSize,
        source: 'reference',
        created_at: '',
        updated_at: '',
        missingLocally: !existing.has(tableName),
      })
    }
    rows.sort((a, b) => a.table_name.localeCompare(b.table_name))
    setDatasets(rows)
  }, [activeProjectSlug])

  useEffect(() => {
    if (bootStarted.current) return
    bootStarted.current = true

    const boot = async () => {
      try {
        setStatus('hydrating')

        // Claim hydration synchronously before the async loop so a concurrent
        // boot (StrictMode double-invokes effects in dev) doesn't redo the work.
        if (!hydratedOnce && opfsSupported()) {
          hydratedOnce = true
          const entries = await listProjects()
          const all = collectManifestDatasets(entries)
          // +1 for the schema-catalog OPFS probe below. OPFS files with no
          // manifest entry are orphans: ignored here, cleanable later.
          const total = all.length + 1
          setHydrateProgress({ done: 0, total })
          let done = 0
          for (const { ds } of all) {
            const file = await readOpfsFile(opfsPathFor(ds.tableName))
            if (file) {
              try {
                await loadCsvIntoTable(ds.tableName, file)
              } catch (err) {
                console.warn(`Failed to hydrate ${ds.tableName}:`, err)
              }
            }
            done += 1
            setHydrateProgress({ done, total, currentFile: basename(ds.file) })
          }
          // The schema catalog is a global reference table (no manifest home);
          // re-ingest its cached bytes if a previous session stored them.
          const catalog = await readOpfsFile(opfsPathFor(SCHEMA_CATALOG_TABLE))
          if (catalog) {
            try {
              await loadCsvIntoTable(SCHEMA_CATALOG_TABLE, catalog)
              sessionReferenceTables.set(SCHEMA_CATALOG_TABLE, {
                originalFilename: opfsPathFor(SCHEMA_CATALOG_TABLE),
                byteSize: catalog.size,
              })
            } catch (err) {
              console.warn(`Failed to hydrate ${SCHEMA_CATALOG_TABLE}:`, err)
            }
          }
          done += 1
          setHydrateProgress({ done, total })
        }

        await refresh()
        setStatus('ready')
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err))
        setStatus('error')
      }
    }

    void boot()
  }, [refresh])

  // Re-scope the visible dataset list when the active project actually changes.
  // boot() already scopes the initial project, so compare against the last
  // scoped id rather than a "first run" flag — the flag approach double-fires
  // under React StrictMode (which invokes mount effects twice), triggering a
  // spurious refresh on every mount.
  useEffect(() => {
    if (scopedProjectId.current === activeProjectId) return
    scopedProjectId.current = activeProjectId
    refresh().catch((err) => {
      setError(err instanceof Error ? err.message : String(err))
    })
  }, [activeProjectId, refresh])

  const ingestFiles = useCallback(
    async (files: File[], source: DatasetSource = 'upload', onProgress?: (p: IngestProgress) => void) => {
      const ok: string[] = []
      const failed: { name: string; error: string }[] = []
      let done = 0

      // Uploads persist to the active project's disk folder; unscoped uploads
      // go to the on-disk scratch project. Only arbitrary user UPLOADS into a
      // real project get a slug prefix (two customers can drop different files
      // with the same name). Curated sources — e.g. reference (schema_catalog)
      // — keep their canonical name so re-importing FILLS the existing dataset
      // instead of making a `<slug>__` duplicate. Scratch stays un-prefixed.
      const targetSlug = activeProjectSlug ?? SCRATCH_SLUG
      const shouldPrefix = source === 'upload' && targetSlug !== SCRATCH_SLUG

      for (const file of files) {
        onProgress?.({ done, total: files.length, currentFile: file.name })
        try {
          const baseName = sanitizeTableName(file.name)
          const tableName = shouldPrefix
            ? `${sanitizeTableName(targetSlug)}__${baseName}`
            : baseName
          const opfsPath = opfsPathFor(tableName)

          await loadCsvIntoTable(tableName, file)
          if (opfsSupported()) {
            await writeOpfsFile(opfsPath, file)
          }

          if (source === 'reference') {
            // Reference tables are global (DuckDB + OPFS only, no manifest).
            sessionReferenceTables.set(tableName, {
              originalFilename: file.name,
              byteSize: file.size,
            })
          } else {
            // Disk is the source of truth: write the bytes into the project's
            // analysis-outputs/, then register a datasets[] manifest entry.
            const diskFile = `analysis-outputs/${baseName}.csv`
            await writeProjectFile(targetSlug, diskFile, file)
            await updateManifest(targetSlug, (manifest) => {
              const list = Array.isArray(manifest.datasets)
                ? (manifest.datasets as Record<string, unknown>[])
                : []
              const prior = list.find((d) => d && d.tableName === tableName)
              const entry: Record<string, unknown> = {
                ...(prior ?? {}),
                displayName:
                  typeof prior?.displayName === 'string'
                    ? prior.displayName
                    : file.name.replace(/\.csv$/i, ''),
                file: diskFile,
                tableName,
                source: typeof prior?.source === 'string' ? prior.source : 'upload',
              }
              manifest.datasets = [...list.filter((d) => !d || d.tableName !== tableName), entry]
            })
          }
          ok.push(tableName)
        } catch (err) {
          failed.push({ name: file.name, error: err instanceof Error ? err.message : String(err) })
        }
        done += 1
        onProgress?.({ done, total: files.length, currentFile: file.name })
      }

      await refresh()
      return { ok, failed }
    },
    [refresh, activeProjectSlug],
  )

  const deleteDataset = useCallback(
    async (dataset: WbDataset) => {
      await dropTable(dataset.table_name)
      await deleteOpfsFile(dataset.opfs_path)
      if (dataset.source === 'reference') {
        sessionReferenceTables.delete(dataset.table_name)
      } else {
        // Remove the manifest entry from the owning project. The CSV under
        // analysis-outputs/ stays behind as a safe orphan (delete = de-register).
        const owner =
          datasetOwners.current.get(dataset.table_name) ?? activeProjectSlug ?? SCRATCH_SLUG
        await updateManifest(owner, (manifest) => {
          const list = Array.isArray(manifest.datasets)
            ? (manifest.datasets as Record<string, unknown>[])
            : []
          manifest.datasets = list.filter((d) => !d || d.tableName !== dataset.table_name)
        })
      }
      await refresh()
    },
    [refresh, activeProjectSlug],
  )

  const renameDataset = useCallback(
    async (dataset: WbDataset, newTableName: string) => {
      const clean = sanitizeTableName(newTableName)
      if (!clean || clean === dataset.table_name) return
      if (!dataset.missingLocally) {
        await renameTable(dataset.table_name, clean)
      }
      // OPFS cache is keyed by table name — move the cached bytes along.
      if (opfsSupported()) {
        const cached = await readOpfsFile(dataset.opfs_path)
        if (cached) {
          await writeOpfsFile(opfsPathFor(clean), cached)
          await deleteOpfsFile(dataset.opfs_path)
        }
      }
      if (dataset.source === 'reference') {
        const meta = sessionReferenceTables.get(dataset.table_name)
        if (meta) {
          sessionReferenceTables.delete(dataset.table_name)
          sessionReferenceTables.set(clean, meta)
        }
      } else {
        const owner =
          datasetOwners.current.get(dataset.table_name) ?? activeProjectSlug ?? SCRATCH_SLUG
        await updateManifest(owner, (manifest) => {
          const list = Array.isArray(manifest.datasets)
            ? (manifest.datasets as Record<string, unknown>[])
            : []
          for (const d of list) {
            if (d && d.tableName === dataset.table_name) d.tableName = clean
          }
          manifest.datasets = list
        })
      }
      await refresh()
    },
    [refresh, activeProjectSlug],
  )

  const syncProject = useCallback(
    async (slug: string, onProgress?: (p: SyncProgress) => void): Promise<SyncOutcome> => {
      const outcome = await syncProjectLib(slug, onProgress)
      await refresh()
      return outcome
    },
    [refresh],
  )

  const runQuery = useCallback(async (sql: string): Promise<QueryResult> => {
    const start = performance.now()
    const table = await withConnection((conn) => conn.query(sql))
    return resultToRows(table, Math.round(performance.now() - start))
  }, [])

  const loadSchemaCatalog = useCallback(async () => {
    const response = await fetch('/context-files/acculynx/table-schema.csv')
    if (!response.ok) throw new Error(`Could not fetch schema catalog: HTTP ${response.status}`)
    const blob = await response.blob()
    // Name the File after the target table so sanitizeTableName lands on it.
    const file = new File([blob], `${SCHEMA_CATALOG_TABLE}.csv`, { type: 'text/csv' })
    const result = await ingestFiles([file], 'reference')
    if (result.failed.length > 0) throw new Error(result.failed[0].error)
  }, [ingestFiles])

  const schemaCatalogReady = useMemo(
    () => datasets.some((d) => d.table_name === SCHEMA_CATALOG_TABLE && !d.missingLocally),
    [datasets],
  )

  const value = useMemo<WorkbenchContextValue>(
    () => ({
      status,
      error,
      opfsAvailable: opfsSupported(),
      hydrateProgress,
      datasets,
      activeProjectId,
      activeProjectSlug,
      ingestFiles,
      syncProject,
      deleteDataset,
      renameDataset,
      runQuery,
      refresh,
      loadSchemaCatalog,
      schemaCatalogReady,
    }),
    [
      status,
      error,
      hydrateProgress,
      datasets,
      activeProjectId,
      activeProjectSlug,
      ingestFiles,
      syncProject,
      deleteDataset,
      renameDataset,
      runQuery,
      refresh,
      loadSchemaCatalog,
      schemaCatalogReady,
    ],
  )

  return <WorkbenchContext.Provider value={value}>{children}</WorkbenchContext.Provider>
}
