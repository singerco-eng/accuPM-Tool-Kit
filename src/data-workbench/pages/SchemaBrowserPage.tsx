import { useEffect, useMemo, useState } from 'react'
import { Database } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Announcement } from '../../components/Announcement'
import { Button } from '../../components/Button'
import { Table, type TableColumn } from '../../components/Table'
import { TextInput } from '../../components/TextInput'
import { SCHEMA_CATALOG_TABLE, useWorkbench } from '../WorkbenchContext'
import type { QueryResult } from '../lib/types'

interface CatalogTable {
  schema: string
  name: string
  cols: number
}

const COLUMN_DEFS: TableColumn[] = [
  { key: 'COLUMN_NAME', header: 'Column' },
  { key: 'DATA_TYPE', header: 'Type' },
  {
    key: 'CHARACTER_MAXIMUM_LENGTH',
    header: 'Max length',
    render: (value: unknown) => (value === null || value === undefined ? '—' : String(value)),
  },
  { key: 'IS_NULLABLE', header: 'Nullable' },
]

export default function SchemaBrowserPage() {
  const { runQuery, loadSchemaCatalog, schemaCatalogReady } = useWorkbench()

  const [loadingCatalog, setLoadingCatalog] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [tables, setTables] = useState<CatalogTable[]>([])
  const [tablesLoading, setTablesLoading] = useState(false)
  const [tablesError, setTablesError] = useState<string | null>(null)
  const [filter, setFilter] = useState('')

  const [selected, setSelected] = useState<CatalogTable | null>(null)
  const [columnsResult, setColumnsResult] = useState<QueryResult | null>(null)
  const [columnsLoading, setColumnsLoading] = useState(false)
  const [columnsError, setColumnsError] = useState<string | null>(null)

  const handleLoad = async () => {
    setLoadingCatalog(true)
    setLoadError(null)
    try {
      await loadSchemaCatalog()
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoadingCatalog(false)
    }
  }

  // Load the table list once the catalog is registered (filter client-side).
  useEffect(() => {
    if (!schemaCatalogReady) return
    let cancelled = false
    setTablesLoading(true)
    setTablesError(null)
    runQuery(
      `SELECT "TABLE_SCHEMA", "TABLE_NAME", count(*) AS cols FROM ${SCHEMA_CATALOG_TABLE} GROUP BY 1,2 ORDER BY 1,2`,
    )
      .then((res) => {
        if (cancelled) return
        setTables(
          res.rows.map((r) => ({
            schema: String(r.TABLE_SCHEMA ?? ''),
            name: String(r.TABLE_NAME ?? ''),
            cols: Number(r.cols ?? 0),
          })),
        )
      })
      .catch((err) => {
        if (!cancelled) setTablesError(err instanceof Error ? err.message : String(err))
      })
      .finally(() => {
        if (!cancelled) setTablesLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [schemaCatalogReady, runQuery])

  // Load the selected table's columns.
  useEffect(() => {
    if (!selected) {
      setColumnsResult(null)
      return
    }
    let cancelled = false
    setColumnsLoading(true)
    setColumnsError(null)
    const schema = selected.schema.replace(/'/g, "''")
    const name = selected.name.replace(/'/g, "''")
    runQuery(
      `SELECT "COLUMN_NAME","DATA_TYPE","CHARACTER_MAXIMUM_LENGTH","IS_NULLABLE" FROM ${SCHEMA_CATALOG_TABLE} WHERE "TABLE_SCHEMA"='${schema}' AND "TABLE_NAME"='${name}' ORDER BY "ORDINAL_POSITION"`,
    )
      .then((res) => {
        if (!cancelled) setColumnsResult(res)
      })
      .catch((err) => {
        if (!cancelled) setColumnsError(err instanceof Error ? err.message : String(err))
      })
      .finally(() => {
        if (!cancelled) setColumnsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [selected, runQuery])

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase()
    if (!q) return tables
    return tables.filter((t) => `${t.schema}.${t.name}`.toLowerCase().includes(q))
  }, [tables, filter])

  if (!schemaCatalogReady) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
        <Database size={32} style={{ color: 'var(--accu-gray-4)' }} />
        <div className="flex flex-col gap-1">
          <p className="accu-text-body-lg font-medium" style={{ color: 'var(--accu-black)' }}>
            Schema catalog not loaded
          </p>
          <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-5)' }}>
            Browse the master AccuLynx source-DB schema — {SCHEMA_CATALOG_TABLE} is not yet in this browser.
          </p>
        </div>
        {import.meta.env.DEV && (
          <Button
            iconLeft={<Database size={15} />}
            disabled={loadingCatalog}
            onClick={() => void handleLoad()}
          >
            {loadingCatalog ? 'Loading…' : 'Load schema catalog'}
          </Button>
        )}
        {loadError && <Announcement variant="error" title="Could not load schema catalog" message={loadError} />}
      </div>
    )
  }

  return (
    <div className="flex gap-6 items-start">
      {/* Table list */}
      <aside
        className="w-[320px] shrink-0 rounded border flex flex-col"
        style={{ background: 'var(--accu-white)', borderColor: 'var(--accu-gray-2)', maxHeight: 'calc(100vh - 220px)' }}
      >
        <div className="p-3 border-b" style={{ borderColor: 'var(--accu-gray-2)' }}>
          <TextInput
            placeholder="Filter tables…"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            size="sm"
          />
        </div>
        <div className="overflow-y-auto flex-1">
          {tablesLoading ? (
            <p className="accu-text-body-md p-3" style={{ color: 'var(--accu-gray-5)' }}>
              Loading tables…
            </p>
          ) : tablesError ? (
            <div className="p-3">
              <Announcement variant="error" title="Could not load tables" message={tablesError} />
            </div>
          ) : filtered.length === 0 ? (
            <p className="accu-text-body-md p-3" style={{ color: 'var(--accu-gray-5)' }}>
              No tables match.
            </p>
          ) : (
            filtered.map((t) => {
              const key = `${t.schema}.${t.name}`
              const active = selected?.schema === t.schema && selected?.name === t.name
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelected(t)}
                  className={cn(
                    'w-full text-left px-3 py-2 border-b border-[var(--accu-gray-1)] flex items-center justify-between gap-2',
                    active ? 'bg-[var(--accu-light-blue)]' : 'hover:bg-[var(--accu-gray-1)]',
                  )}
                >
                  <span className="accu-text-body-md truncate" style={{ color: 'var(--accu-gray-6)' }}>
                    {key}
                  </span>
                  <span className="accu-text-body-sm shrink-0" style={{ color: 'var(--accu-gray-4)' }}>
                    {t.cols}
                  </span>
                </button>
              )
            })
          )}
        </div>
      </aside>

      {/* Selected table columns */}
      <div className="flex-1 min-w-0">
        {!selected ? (
          <p className="accu-text-body-md py-8 text-center" style={{ color: 'var(--accu-gray-5)' }}>
            Select a table to view its columns.
          </p>
        ) : columnsLoading ? (
          <p className="accu-text-body-md py-8" style={{ color: 'var(--accu-gray-5)' }}>
            Loading columns…
          </p>
        ) : columnsError ? (
          <Announcement variant="error" title="Could not load columns" message={columnsError} />
        ) : columnsResult ? (
          <div className="flex flex-col gap-3">
            <div>
              <h2 className="accu-text-body-lg font-medium" style={{ color: 'var(--accu-black)' }}>
                {selected.schema}.{selected.name}
              </h2>
              <p className="accu-text-body-sm" style={{ color: 'var(--accu-gray-5)' }}>
                {selected.cols} column{selected.cols === 1 ? '' : 's'}
              </p>
            </div>
            <Table columns={COLUMN_DEFS} data={columnsResult.rows} bordered />
          </div>
        ) : null}
      </div>
    </div>
  )
}
