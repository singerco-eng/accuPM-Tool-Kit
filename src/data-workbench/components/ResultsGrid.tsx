import { useMemo, useState } from 'react'
import { Table, type TableColumn } from '../../components/Table'
import type { QueryResult } from '../lib/types'

const RENDER_CAP = 500

function CellValue({ value }: { value: unknown }) {
  if (value === null || value === undefined) {
    return <span className="italic" style={{ color: 'var(--accu-gray-4)' }}>null</span>
  }
  if (typeof value === 'object') return <>{JSON.stringify(value)}</>
  return <>{String(value)}</>
}

export function ResultsGrid({ result }: { result: QueryResult }) {
  const [sortColumn, setSortColumn] = useState<string | undefined>()
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')

  const columns = useMemo<TableColumn[]>(
    () =>
      result.columns.map((col) => ({
        key: col.name,
        header: col.name,
        sortable: true,
        render: (value: unknown) => <CellValue value={value} />,
      })),
    [result.columns],
  )

  const rows = useMemo(() => {
    let data = result.rows
    if (sortColumn) {
      data = [...data].sort((a, b) => {
        const av = a[sortColumn]
        const bv = b[sortColumn]
        if (av === null || av === undefined) return 1
        if (bv === null || bv === undefined) return -1
        const cmp =
          typeof av === 'number' && typeof bv === 'number'
            ? av - bv
            : String(av).localeCompare(String(bv), undefined, { numeric: true })
        return sortDirection === 'asc' ? cmp : -cmp
      })
    }
    return data.slice(0, RENDER_CAP)
  }, [result.rows, sortColumn, sortDirection])

  const handleSort = (column: string) => {
    if (sortColumn === column) {
      setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortColumn(column)
      setSortDirection('asc')
    }
  }

  return (
    <div>
      <div className="overflow-x-auto">
        <Table
          columns={columns}
          data={rows}
          sortColumn={sortColumn}
          sortDirection={sortDirection}
          onSort={handleSort}
          bordered
        />
      </div>
      {result.rowCount > RENDER_CAP && (
        <p className="accu-text-body-sm mt-2" style={{ color: 'var(--accu-gray-5)' }}>
          Showing {RENDER_CAP.toLocaleString()} of {result.rowCount.toLocaleString()} rows — export to CSV for the full set.
        </p>
      )}
    </div>
  )
}
