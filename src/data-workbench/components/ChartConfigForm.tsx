import { SelectMenu } from '../../components/SelectMenu'
import { Toggle } from '../../components/Toggle'
import type { ChartConfig, ChartType, ColumnInfo } from '../lib/types'

const CHART_TYPES: { value: ChartType; label: string }[] = [
  { value: 'bar', label: 'Bar' },
  { value: 'line', label: 'Line' },
  { value: 'area', label: 'Area' },
  { value: 'pie', label: 'Pie' },
  { value: 'scatter', label: 'Scatter' },
]

export interface ChartConfigFormProps {
  columns: ColumnInfo[]
  chartType: ChartType
  config: ChartConfig
  onChartTypeChange: (type: ChartType) => void
  onConfigChange: (config: ChartConfig) => void
}

export function ChartConfigForm({ columns, chartType, config, onChartTypeChange, onConfigChange }: ChartConfigFormProps) {
  const columnOptions = columns.map((c) => ({ value: c.name, label: `${c.name} (${c.type})` }))
  const noneOption = { value: '', label: '— none —' }
  const supportsSeries = chartType === 'bar' || chartType === 'line' || chartType === 'area'
  const supportsStacked = chartType === 'bar' || chartType === 'area'
  const singleY = chartType === 'pie' || chartType === 'scatter' || Boolean(config.series)

  return (
    <div className="flex flex-col gap-4">
      <SelectMenu
        label="Chart type"
        options={CHART_TYPES.map((t) => ({ value: t.value, label: t.label }))}
        value={chartType}
        onChange={(value) => onChartTypeChange(value as ChartType)}
      />
      <SelectMenu
        label={chartType === 'pie' ? 'Slice labels' : 'X axis'}
        options={columnOptions}
        value={config.x}
        placeholder="Pick a column"
        onChange={(value) => onConfigChange({ ...config, x: value as string })}
      />
      <SelectMenu
        label={chartType === 'pie' ? 'Slice values' : singleY ? 'Y axis' : 'Y axis (multiple allowed)'}
        options={columnOptions}
        multiple={!singleY}
        value={singleY ? (config.y[0] ?? '') : config.y}
        placeholder="Pick column(s)"
        onChange={(value) =>
          onConfigChange({ ...config, y: Array.isArray(value) ? value : value ? [value] : [] })
        }
      />
      {supportsSeries && (
        <SelectMenu
          label="Group by (series)"
          options={[noneOption, ...columnOptions]}
          value={config.series ?? ''}
          onChange={(value) => {
            const series = (value as string) || undefined
            onConfigChange({
              ...config,
              series,
              // grouped mode pivots a single Y column
              y: series && config.y.length > 1 ? [config.y[0]] : config.y,
            })
          }}
        />
      )}
      {supportsStacked && (
        <div className="flex items-center gap-3">
          <Toggle
            label="Stacked"
            checked={config.stacked ?? false}
            onCheckedChange={(checked) => onConfigChange({ ...config, stacked: checked })}
          />
        </div>
      )}
    </div>
  )
}
