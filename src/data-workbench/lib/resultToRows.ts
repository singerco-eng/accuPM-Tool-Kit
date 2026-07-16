import type { Table } from 'apache-arrow'
import type { ColumnInfo, QueryResult } from './types'

function coerceValue(value: unknown): unknown {
  if (value === null || value === undefined) return null
  if (typeof value === 'bigint') {
    return value >= BigInt(Number.MIN_SAFE_INTEGER) && value <= BigInt(Number.MAX_SAFE_INTEGER)
      ? Number(value)
      : value.toString()
  }
  if (value instanceof Date) return value.toISOString()
  if (value instanceof Uint8Array) return `<${value.length} bytes>`
  if (typeof value === 'object') {
    // Arrow structs/lists/decimals — stringify rather than leak exotic objects
    try {
      return JSON.parse(JSON.stringify(value, (_k, v) => (typeof v === 'bigint' ? v.toString() : v)))
    } catch {
      return String(value)
    }
  }
  return value
}

/** Normalize an Arrow result table into plain JS rows safe for React/Recharts/JSON. */
export function resultToRows(table: Table, elapsedMs: number): QueryResult {
  const columns: ColumnInfo[] = table.schema.fields.map((f) => ({
    name: f.name,
    type: String(f.type),
  }))

  const rows: Record<string, unknown>[] = []
  for (const batchRow of table) {
    const raw = batchRow?.toJSON() as Record<string, unknown>
    const row: Record<string, unknown> = {}
    for (const col of columns) {
      row[col.name] = coerceValue(raw[col.name])
    }
    rows.push(row)
  }

  return { columns, rows, rowCount: rows.length, elapsedMs }
}
