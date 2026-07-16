import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'
import { Announcement } from '../../components/Announcement'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { Modal } from '../../components/Modal'
import { useWorkbench } from '../WorkbenchContext'
import { useWorkbenchBasePath } from '../DataWorkbenchRoutes'
import { useCharts, type ChartRow } from '../hooks/useCharts'
import { useSavedQueries } from '../hooks/useSavedQueries'
import { ChartRenderer } from '../components/ChartRenderer'
import type { QueryResult } from '../lib/types'

function ChartCard({ chart, sql, onDelete }: { chart: ChartRow; sql: string | null; onDelete: () => void }) {
  const navigate = useNavigate()
  const basePath = useWorkbenchBasePath()
  const { runQuery } = useWorkbench()
  const [result, setResult] = useState<QueryResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    if (!sql) {
      setError('Saved query not found')
      return
    }
    runQuery(sql)
      .then((res) => {
        if (!cancelled) setResult(res)
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [sql, runQuery])

  return (
    <Card padding="md" interactive onClick={() => navigate(`${basePath}/charts/${chart.id}`)}>
      <div className="flex items-center justify-between mb-2">
        <h2 className="accu-text-body-lg font-bold" style={{ color: 'var(--accu-black)' }}>{chart.name}</h2>
        <Button
          variant="text"
          size="sm"
          iconOnly
          iconLeft={<Trash2 size={15} />}
          title="Delete chart"
          onClick={(e) => {
            e.stopPropagation()
            onDelete()
          }}
        />
      </div>
      {error && <p className="accu-text-body-sm py-8 text-center" style={{ color: 'var(--accu-red)' }}>{error}</p>}
      {!error && !result && (
        <p className="accu-text-body-sm py-8 text-center" style={{ color: 'var(--accu-gray-5)' }}>Loading…</p>
      )}
      {result && <ChartRenderer chartType={chart.chart_type} config={chart.config} result={result} height={260} />}
    </Card>
  )
}

export default function ChartsPage() {
  const navigate = useNavigate()
  const basePath = useWorkbenchBasePath()
  const { charts, loading, error, deleteChart } = useCharts()
  const { queries } = useSavedQueries()
  const [deleting, setDeleting] = useState<ChartRow | null>(null)
  const [busy, setBusy] = useState(false)

  const sqlFor = (chart: ChartRow) => queries.find((q) => q.id === chart.query_id)?.sql ?? null

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>
          Charts re-run their saved query on view, so they always show current data.
        </p>
        <Button iconLeft={<Plus size={15} />} onClick={() => navigate(`${basePath}/charts/new`)}>
          New chart
        </Button>
      </div>

      {error && <Announcement variant="error" title="Could not load charts" message={error} />}

      {loading ? (
        <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-5)' }}>Loading…</p>
      ) : charts.length === 0 ? (
        <p className="accu-text-body-md py-8 text-center" style={{ color: 'var(--accu-gray-5)' }}>
          No charts yet — save a query in the SQL tab, then build a chart from it.
        </p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {charts.map((chart) => (
            <ChartCard key={chart.id} chart={chart} sql={sqlFor(chart)} onDelete={() => setDeleting(chart)} />
          ))}
        </div>
      )}

      <Modal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Delete chart?"
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button
              variant="danger"
              disabled={busy}
              onClick={async () => {
                if (!deleting) return
                setBusy(true)
                try {
                  await deleteChart(deleting.id)
                  setDeleting(null)
                } finally {
                  setBusy(false)
                }
              }}
            >
              Delete
            </Button>
          </div>
        }
      >
        <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>
          Delete <strong>{deleting?.name}</strong>? The underlying saved query is kept.
        </p>
      </Modal>
    </div>
  )
}
