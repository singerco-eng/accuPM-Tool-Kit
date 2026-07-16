import Papa from 'papaparse'
import type { QueryResult } from './types'

export function downloadResultAsCsv(result: QueryResult, filename = 'query-result.csv'): void {
  const csv = Papa.unparse({
    fields: result.columns.map((c) => c.name),
    data: result.rows.map((row) => result.columns.map((c) => row[c.name] ?? '')),
  })
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
