import { AlertTriangle } from 'lucide-react'
import AccuLynxLogoColor from '../../assets/acculynx-logo.png'

export interface RampBar {
  /** Axis label under the column (e.g. a month). */
  label: string
  /** Numeric magnitude — drives the column height. */
  value: number
  /** Pretty label drawn above the column (defaults to a comma-grouped value). */
  display?: string
  /** Render as a projected/partial column (striped, dashed) rather than actual. */
  projected?: boolean
  /** Accent this column in brand orange (the story beat). */
  highlight?: boolean
  /** A tiny annotation printed above the value (e.g. a spike note). */
  note?: string
}

export interface VolumeRampSlideProps {
  title: string
  bars: RampBar[]
  /** One-line read under the chart. */
  caption?: string
  /** Gold trust footnote (e.g. the partial-month caveat). */
  caveat?: string
}

// Internal SVG coordinate space; the <svg> scales to fill the slide surface.
const VB_W = 1040
const VB_H = 470
const PAD_L = 30
const PAD_R = 30
const BASE_Y = 380
const TOP_Y = 30
const PLOT_H = BASE_Y - TOP_Y

function comma(n: number): string {
  return Number.isFinite(n) ? n.toLocaleString('en-US') : ''
}

/**
 * A bespoke monthly-volume ramp: brand columns over a soft trend area, with one
 * highlighted "story" column and an optional projected/partial column drawn
 * striped + dashed. Not one of the stock metric templates — a purpose-built data
 * slide. Colors come from DS tokens; the AccuLynx logo footer keeps it on-brand.
 */
export function VolumeRampSlide({ title, bars, caption, caveat }: VolumeRampSlideProps) {
  const data = bars.length > 0 ? bars : [{ label: '—', value: 0 }]
  const n = data.length
  const max = Math.max(...data.map((b) => (Number.isFinite(b.value) ? b.value : 0)), 1)
  const plotW = VB_W - PAD_L - PAD_R
  const slot = plotW / n
  const barW = Math.min(104, slot * 0.52)

  const geom = data.map((b, i) => {
    const v = Number.isFinite(b.value) ? b.value : 0
    const h = Math.max((v / max) * PLOT_H, 3)
    const cx = PAD_L + slot * i + slot / 2
    return { ...b, i, cx, x: cx - barW / 2, y: BASE_Y - h, h }
  })

  const areaPath =
    `M ${geom[0].cx.toFixed(1)},${BASE_Y} ` +
    geom.map((g) => `L ${g.cx.toFixed(1)},${g.y.toFixed(1)}`).join(' ') +
    ` L ${geom[n - 1].cx.toFixed(1)},${BASE_Y} Z`
  const linePath =
    `M ${geom[0].cx.toFixed(1)},${geom[0].y.toFixed(1)} ` +
    geom
      .slice(1)
      .map((g) => `L ${g.cx.toFixed(1)},${g.y.toFixed(1)}`)
      .join(' ')

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden"
      style={{ background: 'var(--accu-white)', fontFamily: "'Roboto', sans-serif", padding: '64px 88px 104px' }}
    >
      <h1 style={{ color: 'var(--accu-blue-dark)', fontSize: 46, fontWeight: 300, lineHeight: 1.1, marginBottom: 8 }}>
        {title}
      </h1>
      {caption ? (
        <p style={{ color: 'var(--accu-gray-5)', fontSize: 22, lineHeight: 1.4, marginBottom: 4, maxWidth: '80%' }}>
          {caption}
        </p>
      ) : null}

      <div className="min-h-0 flex-1">
        <svg viewBox={`0 0 ${VB_W} ${VB_H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img">
          <defs>
            <linearGradient id="ramp-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accu-primary-orange)" stopOpacity="0.20" />
              <stop offset="100%" stopColor="var(--accu-primary-orange)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="ramp-bar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accu-primary-blue)" />
              <stop offset="100%" stopColor="var(--accu-blue-dark)" />
            </linearGradient>
            <pattern id="ramp-proj" width="10" height="10" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
              <rect width="10" height="10" fill="var(--accu-gray-1)" />
              <line x1="0" y1="0" x2="0" y2="10" stroke="var(--accu-primary-blue)" strokeWidth="4" strokeOpacity="0.45" />
            </pattern>
          </defs>

          {/* soft trend area + line behind the columns */}
          <path d={areaPath} fill="url(#ramp-area)" />
          <path d={linePath} fill="none" stroke="var(--accu-primary-orange)" strokeWidth="2.5" strokeDasharray="2 7" strokeLinecap="round" strokeOpacity="0.8" />

          {/* baseline */}
          <line x1={PAD_L} y1={BASE_Y} x2={VB_W - PAD_R} y2={BASE_Y} stroke="var(--accu-gray-3)" strokeWidth="1.5" />

          {geom.map((g) => {
            const fill = g.projected ? 'url(#ramp-proj)' : g.highlight ? 'var(--accu-primary-orange)' : 'url(#ramp-bar)'
            return (
              <g key={g.i}>
                {g.note ? (
                  <text x={g.cx} y={g.y - 34} textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--accu-primary-orange)">
                    {g.note}
                  </text>
                ) : null}
                <text x={g.cx} y={g.y - 12} textAnchor="middle" fontSize="24" fontWeight="700" fill="var(--accu-blue-dark)">
                  {g.display ?? comma(g.value)}
                </text>
                <rect
                  x={g.x}
                  y={g.y}
                  width={barW}
                  height={g.h}
                  rx="5"
                  fill={fill}
                  stroke={g.projected ? 'var(--accu-primary-blue)' : 'none'}
                  strokeOpacity={g.projected ? 0.5 : 0}
                  strokeWidth={g.projected ? 1.5 : 0}
                  strokeDasharray={g.projected ? '6 5' : undefined}
                />
                <text x={g.cx} y={BASE_Y + 30} textAnchor="middle" fontSize="21" fontWeight="500" fill="var(--accu-gray-6)">
                  {g.label}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      {caveat ? (
        <span
          className="inline-flex items-center gap-2"
          style={{ color: 'var(--accu-gray-6)', fontSize: 18, fontWeight: 700, marginTop: 4 }}
        >
          <AlertTriangle className="h-4 w-4 shrink-0" style={{ color: 'var(--accu-gold)' }} />
          {caveat}
        </span>
      ) : null}

      <img
        src={AccuLynxLogoColor}
        alt="AccuLynx"
        className="absolute"
        style={{ right: '88px', bottom: '44px', height: 22, width: 'auto' }}
      />
    </div>
  )
}
