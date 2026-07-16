/**
 * "Sync project" — the disk → DuckDB/OPFS bridge.
 *
 * Reads `projects/<slug>/project.json` (via the dev middleware), ingests each
 * declared CSV into DuckDB under its AUTHORITATIVE `tableName` (applied verbatim,
 * never re-sanitized), persists the bytes to the OPFS byte cache, and creates a
 * human-named SQL VIEW per dataset so display names reach the SQL surface.
 *
 * Disk is the ONLY store (Owner Decision D1): there is no DB row to upsert —
 * the manifest IS the dataset registry. IDEMPOTENT re-bootstrap: CREATE OR
 * REPLACE TABLE/VIEW means re-running Sync restores in-browser state from disk
 * with no manual steps.
 */

import { withConnection } from './duckdb'
import { loadCsvIntoTable, sanitizeTableName } from './ingest'
import { opfsSupported, writeOpfsFile } from './opfs'
import { loadProjectManifest, projectFileUrl } from './projectManifest'

export interface SyncProgress {
  done: number
  total: number
  currentFile?: string
}

export interface SyncOutcome {
  /** Authoritative table names successfully ingested. */
  syncedTables: string[]
  /** Human-named views created (CREATE OR REPLACE VIEW). */
  createdViews: string[]
  /** Per-file failures (fetch / parse / ingest), Sync continues past each. */
  failed: { file: string; error: string }[]
}

/**
 * Sync one project's on-disk datasets into DuckDB + OPFS. `slug` is the
 * universal project key — the manifest at `projects/<slug>/project.json` is
 * authoritative for what gets loaded and under which table name.
 */
export async function syncProject(
  slug: string,
  onProgress?: (p: SyncProgress) => void,
): Promise<SyncOutcome> {
  const manifest = await loadProjectManifest(slug)

  const syncedTables: string[] = []
  const createdViews: string[] = []
  const failed: { file: string; error: string }[] = []

  const total = manifest.datasets.length
  let done = 0

  for (const ds of manifest.datasets) {
    onProgress?.({ done, total, currentFile: ds.file })
    try {
      const url = projectFileUrl(slug, ds.file)
      const response = await fetch(url)
      if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`)
      const blob = await response.blob()

      // AUTHORITATIVE table name — applied verbatim, never re-sanitized.
      const tableName = ds.tableName
      const opfsPath = `${tableName}.csv`
      const file = new File([blob], `${tableName}.csv`, { type: 'text/csv' })

      await loadCsvIntoTable(tableName, file)
      if (opfsSupported()) {
        await writeOpfsFile(opfsPath, blob)
      }

      syncedTables.push(tableName)

      // Human-named VIEW so the display name reaches the SQL surface.
      const viewName = sanitizeTableName(ds.displayName)
      if (viewName && viewName !== tableName) {
        try {
          await withConnection((conn) =>
            conn.query(`CREATE OR REPLACE VIEW "${viewName}" AS SELECT * FROM "${tableName}"`),
          )
          createdViews.push(viewName)
        } catch (viewErr) {
          // A name collision with a real table shouldn't fail the dataset sync.
          console.warn(`Sync: could not create view "${viewName}":`, viewErr)
        }
      }
    } catch (err) {
      failed.push({ file: ds.file, error: err instanceof Error ? err.message : String(err) })
    }
    done += 1
    onProgress?.({ done, total, currentFile: ds.file })
  }

  return { syncedTables, createdViews, failed }
}
