import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Save } from 'lucide-react'
import { Announcement } from '../../components/Announcement'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { SelectMenu } from '../../components/SelectMenu'
import { TextInput } from '../../components/TextInput'
import { useWorkbenchBasePath } from '../DataWorkbenchRoutes'
import { useQuery } from '../hooks/useQuery'
import { useSavedQueries } from '../hooks/useSavedQueries'
import { useCharts } from '../hooks/useCharts'
import { ChartConfigForm } from '../components/ChartConfigForm'
import { ChartRenderer } from '../components/ChartRenderer'
import type { ChartConfig, ChartType } from '../lib/types'

export default function ChartBuilderPage() {
  const { chartId } = useParams<{ chartId: string }>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const basePath = useWorkbenchBasePath()
  const { queries, loading: queriesLoading } = useSavedQueries()
  const { charts, saveChart } = useCharts()
  const { result, error, running, execute } = useQuery()

  const [queryId, setQueryId] = useState<string>(searchParams.get('queryId') ?? '')
  const [chartType, setChartType] = useState<ChartType>('bar')
  const [config, setConfig] = useState<ChartConfig>({ x: '', y: [] })
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [loadedChartId, setLoadedChartId] = useState<string | null>(null)

  // Editing an existing chart: load its definition once available
  useEffect(() => {
    if (!chartId || charts.length === 0 || chartId === loadedChartId) return
    const chart = charts.find((c) => c.id === chartId)
    if (chart) {
      setQueryId(chart.query_id)
      setChartType(chart.chart_type)
      setConfig(chart.config)
      setName(chart.name)
      setLoadedChartId(chart.id)
    }
  }, [chartId, charts, loadedChartId])

  // Run the selected query whenever it changes
  useEffect(() => {
    if (!queryId || queries.length === 0) return
    const query = queries.find((q) => q.id === queryId)
    if (query) void execute(query.sql)
  }, [queryId, queries, execute])

  const columns = useMemo(() => result?.columns ?? [], [result])
  const canSave = Boolean(name.trim() && queryId && config.x && config.y.length > 0)

  const handleSave = async () => {
    setSaving(true)
    setSaveError(null)
    try {
      const saved = await saveChart({
        id: loadedChartId ?? undefined,
        name: name.trim(),
        query_id: queryId,
        chart_type: chartType,
        config,
      })
      navigate(`${basePath}/charts/${saved.id}`, { replace: true })
      setLoadedChartId(saved.id)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex gap-6 items-start">
      {/* Config panel */}
      <aside className="w-[300px] shrink-0">
        <Card padding="md">
          <div className="flex flex-col gap-4">
            <TextInput
              label="Chart name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Orders by crew"
            />
            <SelectMenu
              label="Saved query"
              options={queries.filter((q) => q.runnable).map((q) => ({ value: q.id, label: q.name }))}
              value={queryId}
              placeholder={queriesLoading ? 'Loading…' : 'Pick a saved query'}
              onChange={(value) => setQueryId(value as string)}
            />
            <ChartConfigForm
              columns={columns}
              chartType={chartType}
              config={config}
              onChartTypeChange={setChartType}
              onConfigChange={setConfig}
            />
            <Button iconLeft={<Save size={15} />} disabled={!canSave || saving} onClick={() => void handleSave()}>
              {saving ? 'Saving…' : loadedChartId ? 'Update chart' : 'Save chart'}
            </Button>
            {saveError && <Announcement variant="error" title="Save failed" message={saveError} />}
          </div>
        </Card>
      </aside>

      {/* Live preview */}
      <div className="flex-1 min-w-0">
        <Card padding="lg">
          {!queryId && (
            <p className="accu-text-body-md py-16 text-center" style={{ color: 'var(--accu-gray-5)' }}>
              Pick a saved query to start building a chart.
            </p>
          )}
          {queryId && running && (
            <p className="accu-text-body-md py-16 text-center" style={{ color: 'var(--accu-gray-5)' }}>Running query…</p>
          )}
          {error && <Announcement variant="error" title="Query failed" message={error} />}
          {result && !running && (
            <div className="flex flex-col gap-2">
              {name.trim() && (
                <h2 className="accu-text-body-lg font-bold" style={{ color: 'var(--accu-black)' }}>{name}</h2>
              )}
              <ChartRenderer chartType={chartType} config={config} result={result} height={420} />
              <p className="accu-text-body-sm" style={{ color: 'var(--accu-gray-5)' }}>
                {result.rowCount.toLocaleString()} rows from the query feed this chart.
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
