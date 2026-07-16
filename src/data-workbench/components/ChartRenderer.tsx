import { useMemo } from 'react'
import type { EChartsCoreOption } from 'echarts/core'
import {
  CATEGORICAL_COLORS,
  MAX_SERIES,
  chartNeutrals,
  lighten,
  verticalGradient,
  withAlpha,
} from '../lib/chartTheme'
import type { ChartConfig, ChartType, QueryResult } from '../lib/types'
import { EChart } from './EChart'

export interface ChartRendererProps {
  chartType: ChartType
  config: ChartConfig
  result: QueryResult
  height?: number
}

function toNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const n = Number(value.replace(/[$,\s]/g, ''))
    if (Number.isFinite(n) && value.trim() !== '') return n
  }
  return null
}

/**
 * Shape rows for the chart. Without a series column, rows pass through with y
 * columns coerced to numbers. With one, rows pivot wide — one key per series
 * value (top MAX_SERIES-1 by total, remainder folded into "Other").
 */
function shapeData(result: QueryResult, config: ChartConfig): { data: Record<string, unknown>[]; seriesKeys: string[] } {
  const { x, y, series } = config
  if (!series) {
    const data = result.rows.map((row) => {
      const shaped: Record<string, unknown> = { [x]: row[x] }
      for (const col of y) shaped[col] = toNumber(row[col])
      return shaped
    })
    return { data, seriesKeys: y }
  }

  const yCol = y[0]
  const totals = new Map<string, number>()
  for (const row of result.rows) {
    const key = String(row[series] ?? 'null')
    totals.set(key, (totals.get(key) ?? 0) + Math.abs(toNumber(row[yCol]) ?? 0))
  }
  const ranked = [...totals.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k)
  const kept = ranked.slice(0, MAX_SERIES - 1)
  const hasOther = ranked.length > kept.length
  const keyFor = (raw: string) => (kept.includes(raw) ? raw : 'Other')

  const byX = new Map<unknown, Record<string, unknown>>()
  const xOrder: unknown[] = []
  for (const row of result.rows) {
    const xVal = row[x]
    if (!byX.has(xVal)) {
      byX.set(xVal, { [x]: xVal })
      xOrder.push(xVal)
    }
    const bucket = byX.get(xVal)!
    const key = keyFor(String(row[series] ?? 'null'))
    bucket[key] = (toNumber(bucket[key]) ?? 0) + (toNumber(row[yCol]) ?? 0)
  }

  return {
    data: xOrder.map((xVal) => byX.get(xVal)!),
    seriesKeys: hasOther ? [...kept, 'Other'] : kept,
  }
}

const compactNumber = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

/** Build a fully-styled ECharts option for the given chart type. */
function buildOption(chartType: ChartType, config: ChartConfig, result: QueryResult): EChartsCoreOption {
  const { data, seriesKeys } = shapeData(result, config)
  const n = chartNeutrals()
  const colorAt = (i: number) => CATEGORICAL_COLORS[i % CATEGORICAL_COLORS.length]
  const showLegend = seriesKeys.length >= 2 || chartType === 'pie'

  const tooltipChrome = {
    backgroundColor: n.surface,
    borderColor: n.border,
    borderWidth: 1,
    padding: [8, 12] as [number, number],
    textStyle: { color: n.title, fontSize: 12 },
    extraCssText: 'border-radius:8px; box-shadow:0 6px 22px rgba(20,30,45,0.12);',
  }
  const valueFormatter = (v: unknown) => (typeof v === 'number' ? v.toLocaleString() : String(v ?? ''))

  const legend = showLegend
    ? {
        show: true,
        bottom: 0,
        type: 'scroll' as const,
        icon: 'roundRect',
        itemWidth: 11,
        itemHeight: 11,
        itemGap: 16,
        textStyle: { color: n.label, fontSize: 12 },
      }
    : { show: false }

  const grid = { left: 8, right: 18, top: 18, bottom: showLegend ? 40 : 10, containLabel: true }

  const categoryAxis = (isBar: boolean) => ({
    type: 'category' as const,
    data: data.map((row) => String(row[config.x] ?? '')),
    boundaryGap: isBar,
    axisLine: { lineStyle: { color: n.axis } },
    axisTick: { show: false },
    axisLabel: { color: n.label, fontSize: 11, hideOverlap: true },
  })

  const valueAxis = {
    type: 'value' as const,
    axisLine: { show: false },
    axisTick: { show: false },
    splitLine: { lineStyle: { color: n.grid } },
    axisLabel: { color: n.label, fontSize: 11, formatter: (v: number) => compactNumber.format(v) },
  }

  const animation = { animationDuration: 640, animationEasing: 'cubicOut' as const }

  switch (chartType) {
    case 'bar':
      return {
        color: [...CATEGORICAL_COLORS],
        ...animation,
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow', shadowStyle: { color: withAlpha(colorAt(0), 0.06) } }, valueFormatter, ...tooltipChrome },
        legend,
        grid,
        xAxis: categoryAxis(true),
        yAxis: valueAxis,
        series: seriesKeys.map((key, i) => ({
          name: key,
          type: 'bar',
          stack: config.stacked ? 'total' : undefined,
          barMaxWidth: 46,
          barCategoryGap: '32%',
          data: data.map((row) => toNumber(row[key])),
          itemStyle: {
            color: config.stacked ? colorAt(i) : verticalGradient(lighten(colorAt(i), 0.24), colorAt(i)),
            borderRadius: config.stacked ? 0 : [5, 5, 0, 0],
            borderColor: config.stacked ? n.surface : 'transparent',
            borderWidth: config.stacked ? 1.5 : 0,
            shadowColor: withAlpha(colorAt(i), 0.18),
            shadowBlur: 6,
            shadowOffsetY: 3,
          },
          emphasis: { focus: 'series', itemStyle: { shadowBlur: 14, shadowColor: withAlpha(colorAt(i), 0.32) } },
        })),
      }

    case 'line':
    case 'area':
      return {
        color: [...CATEGORICAL_COLORS],
        ...animation,
        tooltip: { trigger: 'axis', axisPointer: { type: 'line', lineStyle: { color: n.axis } }, valueFormatter, ...tooltipChrome },
        legend,
        grid,
        xAxis: categoryAxis(false),
        yAxis: valueAxis,
        series: seriesKeys.map((key, i) => ({
          name: key,
          type: 'line',
          smooth: true,
          showSymbol: false,
          symbol: 'circle',
          symbolSize: 7,
          stack: chartType === 'area' && config.stacked ? 'total' : undefined,
          data: data.map((row) => toNumber(row[key])),
          lineStyle: { width: 3, color: colorAt(i), shadowColor: withAlpha(colorAt(i), 0.32), shadowBlur: 10, shadowOffsetY: 6 },
          itemStyle: { color: colorAt(i), borderColor: n.surface, borderWidth: 2 },
          areaStyle: chartType === 'area' ? { color: verticalGradient(withAlpha(colorAt(i), 0.34), withAlpha(colorAt(i), 0.02)) } : undefined,
          emphasis: { focus: 'series', scale: 1.4 },
        })),
      }

    case 'scatter': {
      const yKey = seriesKeys[0]
      const points = data
        .map((row) => [toNumber(row[config.x]), toNumber(row[yKey])])
        .filter((p): p is [number, number] => p[0] !== null && p[1] !== null)
      return {
        ...animation,
        tooltip: {
          trigger: 'item',
          formatter: (p: { value: [number, number] }) => `${config.x}: ${valueFormatter(p.value[0])}<br/>${yKey}: ${valueFormatter(p.value[1])}`,
          ...tooltipChrome,
        },
        grid,
        xAxis: { ...valueAxis, name: config.x, nameLocation: 'middle', nameGap: 28, nameTextStyle: { color: n.label, fontSize: 11 }, splitLine: { lineStyle: { color: n.grid } } },
        yAxis: { ...valueAxis, name: yKey, nameTextStyle: { color: n.label, fontSize: 11 } },
        series: [
          {
            type: 'scatter',
            symbolSize: 14,
            data: points,
            itemStyle: { color: withAlpha(colorAt(0), 0.72), borderColor: n.surface, borderWidth: 1 },
            emphasis: { focus: 'self', itemStyle: { color: colorAt(0), shadowBlur: 10, shadowColor: withAlpha(colorAt(0), 0.5) } },
          },
        ],
      }
    }

    case 'pie': {
      // Pie identity comes from the x column; value from the first y column.
      const raw = data
        .map((row) => ({ name: String(row[config.x]), value: toNumber(row[seriesKeys[0]]) ?? 0 }))
        .filter((d) => d.value > 0)
        .sort((a, b) => b.value - a.value)
      const kept = raw.slice(0, MAX_SERIES - 1)
      const rest = raw.slice(MAX_SERIES - 1)
      const slices = rest.length > 0 ? [...kept, { name: 'Other', value: rest.reduce((s, d) => s + d.value, 0) }] : kept
      return {
        ...animation,
        tooltip: { trigger: 'item', formatter: (p: { name: string; value: number; percent: number }) => `${p.name}<br/><strong>${p.value.toLocaleString()}</strong> (${p.percent}%)`, ...tooltipChrome },
        legend,
        series: [
          {
            type: 'pie',
            radius: ['42%', '72%'],
            center: ['50%', '46%'],
            data: slices.map((s, i) => ({ name: s.name, value: s.value, itemStyle: { color: colorAt(i) } })),
            itemStyle: { borderColor: n.surface, borderWidth: 2, borderRadius: 6 },
            label: { color: n.label, fontSize: 12, formatter: '{b}  {d}%' },
            labelLine: { lineStyle: { color: n.axis } },
            emphasis: { scale: true, scaleSize: 6, itemStyle: { shadowBlur: 18, shadowColor: 'rgba(20,30,45,0.18)' } },
          },
        ],
      }
    }
  }
}

export function ChartRenderer({ chartType, config, result, height = 360 }: ChartRendererProps) {
  const hasData = config.x && config.y.length > 0 && result.rows.length > 0
  const option = useMemo(
    () => (hasData ? buildOption(chartType, config, result) : null),
    [hasData, chartType, config, result],
  )

  if (!option) {
    return (
      <div
        className="flex items-center justify-center rounded border accu-text-body-md"
        style={{ height, borderColor: 'var(--accu-gray-2)', color: 'var(--accu-gray-4)' }}
      >
        Pick an X column and at least one Y column
      </div>
    )
  }

  return <EChart option={option} height={height} />
}
