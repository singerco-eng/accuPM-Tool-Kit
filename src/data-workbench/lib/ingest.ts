import { DuckDBDataProtocol } from '@duckdb/duckdb-wasm'
import { getDuckDB, withConnection } from './duckdb'
import type { ColumnInfo } from './types'

/** `02orders.csv` → `t_02orders`; anything non-alphanumeric collapses to `_`. */
export function sanitizeTableName(filename: string): string {
  let base = filename
    .replace(/\.csv$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
  if (!base) base = 'dataset'
  if (/^[0-9]/.test(base)) base = `t_${base}`
  return base
}

export interface IngestResult {
  columns: ColumnInfo[]
  rowCount: number
}

/**
 * Register CSV bytes with DuckDB and materialize them as a table.
 * The virtual file is dropped afterwards — the table owns the data.
 */
export async function loadCsvIntoTable(tableName: string, file: File | Blob): Promise<IngestResult> {
  const db = await getDuckDB()
  const virtualName = `${tableName}__ingest.csv`
  const asFile = file instanceof File ? file : new File([file], virtualName)

  await db.registerFileHandle(virtualName, asFile, DuckDBDataProtocol.BROWSER_FILEREADER, true)
  try {
    return await withConnection(async (conn) => {
      await conn.query(
        `CREATE OR REPLACE TABLE "${tableName}" AS SELECT * FROM read_csv_auto('${virtualName}', header=true)`,
      )
      const describe = await conn.query(`DESCRIBE "${tableName}"`)
      const columns: ColumnInfo[] = describe.toArray().map((r) => {
        const row = r.toJSON() as { column_name: string; column_type: string }
        return { name: row.column_name, type: row.column_type }
      })
      const countResult = await conn.query(`SELECT count(*)::INTEGER AS n FROM "${tableName}"`)
      const rowCount = Number((countResult.toArray()[0]?.toJSON() as { n: number }).n ?? 0)
      return { columns, rowCount }
    })
  } finally {
    await db.dropFile(virtualName)
  }
}

export async function dropTable(tableName: string): Promise<void> {
  await withConnection(async (conn) => {
    await conn.query(`DROP TABLE IF EXISTS "${tableName}"`)
  })
}

export async function renameTable(from: string, to: string): Promise<void> {
  await withConnection(async (conn) => {
    await conn.query(`ALTER TABLE "${from}" RENAME TO "${to}"`)
  })
}
