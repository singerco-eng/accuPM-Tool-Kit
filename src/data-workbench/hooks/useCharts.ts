import { useCallback, useEffect, useState } from 'react'
import { useWorkbench } from '../WorkbenchContext'
import {
  queryIdFromName,
  readCharts,
  writeCharts,
  type StoredChart,
} from '../../lib/projectStore'
import type { ChartConfig, ChartType } from '../lib/types'

/**
 * The row shape this hook returns. Field names mirror the old `WbChart` DB row
 * so page code renders unchanged; the backing store is now disk:
 * projects/<slug>/charts.json (missing file = []). On disk a StoredChart keeps
 * `chart_type` inside `config.chartType` (the contract's config is free-form);
 * this hook folds it in/out so pages keep the flat `chart_type` + `config` pair.
 */
export interface ChartRow {
  id: string
  name: string
  /** queries.json id (StoredQuery.id / StoredChart.querySlug) this chart re-runs. */
  query_id: string
  chart_type: ChartType
  config: ChartConfig
  created_at: string
  updated_at: string
}

const CHART_TYPES: readonly ChartType[] = ['bar', 'line', 'area', 'pie', 'scatter']

function toRow(stored: StoredChart): ChartRow {
  const { chartType, ...rest } = (stored.config ?? {}) as Record<string, unknown>
  const config: ChartConfig = {
    x: typeof rest.x === 'string' ? rest.x : '',
    y: Array.isArray(rest.y) ? rest.y.filter((v): v is string => typeof v === 'string') : [],
    series: typeof rest.series === 'string' ? rest.series : undefined,
    stacked: typeof rest.stacked === 'boolean' ? rest.stacked : undefined,
  }
  return {
    id: stored.id,
    name: stored.name,
    query_id: stored.querySlug ?? '',
    chart_type: CHART_TYPES.includes(chartType as ChartType) ? (chartType as ChartType) : 'bar',
    config,
    created_at: stored.createdAt,
    updated_at: stored.updatedAt,
  }
}

/** Mint a unique charts.json id from a name: slugify, then de-dupe with -2, -3, … */
function mintChartId(name: string, taken: Set<string>): string {
  const base = queryIdFromName(name) || 'chart'
  if (!taken.has(base)) return base
  let n = 2
  while (taken.has(`${base}-${n}`)) n += 1
  return `${base}-${n}`
}

/**
 * Saved charts for the active project, backed by disk (Owner Decision D1).
 *
 * @param projectSlugOverride - when omitted, the hook scopes to the active
 *   project slug from WorkbenchContext. An explicit `null` (or a null context
 *   slug, i.e. the unscoped/global workbench) falls back to the on-disk
 *   'scratch' project so saves always have a home.
 */
export function useCharts(projectSlugOverride?: string | null) {
  const { activeProjectSlug } = useWorkbench()
  const projectSlug =
    projectSlugOverride !== undefined ? projectSlugOverride : activeProjectSlug
  const storageSlug = projectSlug ?? 'scratch'

  const [charts, setCharts] = useState<ChartRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const stored = await readCharts(storageSlug)
      setCharts(stored.map(toRow).sort((a, b) => b.updated_at.localeCompare(a.updated_at)))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
    setLoading(false)
  }, [storageSlug])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const saveChart = useCallback(
    async (fields: {
      name: string
      query_id: string
      chart_type: ChartType
      config: ChartConfig
      id?: string
    }): Promise<ChartRow> => {
      const now = new Date().toISOString()
      // chart_type rides inside the free-form config on disk (contract shape).
      const config: Record<string, unknown> = { ...fields.config, chartType: fields.chart_type }
      // Read fresh from disk so a concurrent tab's writes aren't clobbered by
      // stale hook state (whole-array replace semantics).
      const all = await readCharts(storageSlug)
      let saved: StoredChart
      if (fields.id) {
        const existing = all.find((c) => c.id === fields.id)
        if (!existing) throw new Error(`Chart "${fields.id}" no longer exists on disk.`)
        existing.name = fields.name
        existing.querySlug = fields.query_id
        existing.config = config
        existing.updatedAt = now
        saved = existing
      } else {
        saved = {
          id: mintChartId(fields.name, new Set(all.map((c) => c.id))),
          name: fields.name,
          querySlug: fields.query_id,
          config,
          createdAt: now,
          updatedAt: now,
        }
        all.push(saved)
      }
      await writeCharts(storageSlug, all)
      await refresh()
      return toRow(saved)
    },
    [refresh, storageSlug],
  )

  const deleteChart = useCallback(
    async (id: string) => {
      const all = await readCharts(storageSlug)
      await writeCharts(storageSlug, all.filter((c) => c.id !== id))
      await refresh()
    },
    [refresh, storageSlug],
  )

  return { charts, loading, error, refresh, saveChart, deleteChart }
}
