import { useEffect, useRef } from 'react'
import * as echarts from 'echarts/core'
import { BarChart, LineChart, PieChart, ScatterChart } from 'echarts/charts'
import {
  GridComponent,
  LegendComponent,
  TitleComponent,
  TooltipComponent,
} from 'echarts/components'
import { LegacyGridContainLabel } from 'echarts/features'
import { CanvasRenderer } from 'echarts/renderers'
import type { EChartsCoreOption } from 'echarts/core'

// Register only what the workbench renders — keeps the bundle lean vs. the full
// echarts import. Add HeatmapChart/VisualMapComponent/etc. here when new types land.
// LegacyGridContainLabel opts into the legacy grid.containLabel layout that
// ChartRenderer relies on (echarts 6 made it an explicit feature install).
echarts.use([
  BarChart,
  LineChart,
  PieChart,
  ScatterChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
  LegacyGridContainLabel,
  CanvasRenderer,
])

export interface EChartProps {
  option: EChartsCoreOption
  height?: number
}

/**
 * Thin React mount for an ECharts canvas instance. Owns the instance lifecycle
 * (init once, dispose on unmount) and keeps it sized to its container via a
 * ResizeObserver. Options are applied with notMerge so switching chart type
 * never leaves a stale series behind.
 */
export function EChart({ option, height = 360 }: EChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<echarts.ECharts | null>(null)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const chart = echarts.init(el, undefined, { renderer: 'canvas' })
    chartRef.current = chart
    const observer = new ResizeObserver(() => chart.resize())
    observer.observe(el)
    return () => {
      observer.disconnect()
      chart.dispose()
      chartRef.current = null
    }
  }, [])

  useEffect(() => {
    chartRef.current?.setOption(option, true)
  }, [option])

  return <div ref={containerRef} style={{ width: '100%', height }} />
}
