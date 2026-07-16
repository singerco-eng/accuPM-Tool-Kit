import AccuLynxLogoColor from '../../assets/acculynx-logo.png'

export interface FunnelStage {
  /** Stage name (e.g. "Tried an outcome"). */
  label: string
  /** Count driving the bar width. */
  value: number
  /** Pretty count drawn in the bar (defaults to a comma-grouped value). */
  display?: string
  /** A short qualifier under the label (e.g. "37% of calendar-adoption target"). */
  sublabel?: string
  /** Accent this stage in brand orange (the punchline stage). */
  highlight?: boolean
}

export interface AdoptionFunnelSlideProps {
  title: string
  stages: FunnelStage[]
  /** One-line read under the title. */
  caption?: string
}

function comma(n: number): string {
  return Number.isFinite(n) ? n.toLocaleString('en-US') : ''
}

// Bar widths use a √-scale so the deep drop-off stays visible instead of
// collapsing the small stages to slivers; the printed counts are exact.
const MIN_PCT = 26
function widthPct(value: number, maxValue: number): number {
  if (!Number.isFinite(value) || value <= 0 || maxValue <= 0) return MIN_PCT
  const scaled = Math.sqrt(value) / Math.sqrt(maxValue)
  return MIN_PCT + (100 - MIN_PCT) * scaled
}

/** Conversion from the previous stage, as a rounded percent string. */
function stepPct(value: number, prev: number): string | null {
  if (!Number.isFinite(value) || !Number.isFinite(prev) || prev <= 0) return null
  const pct = (value / prev) * 100
  return pct >= 10 ? `${Math.round(pct)}%` : `${pct.toFixed(1)}%`
}

/**
 * A bespoke adoption funnel: centered, tapering bars from the widest top-of-funnel
 * stage down to the punchline, with the step-conversion called out between stages.
 * Purpose-built (not the stock kpi/table templates); DS tokens carry the brand.
 */
export function AdoptionFunnelSlide({ title, stages, caption }: AdoptionFunnelSlideProps) {
  const data = stages.length > 0 ? stages : [{ label: '—', value: 0 }]
  const max = Math.max(...data.map((s) => (Number.isFinite(s.value) ? s.value : 0)), 1)

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden"
      style={{ background: 'var(--accu-white)', fontFamily: "'Roboto', sans-serif", padding: '64px 88px 104px' }}
    >
      <h1 style={{ color: 'var(--accu-blue-dark)', fontSize: 46, fontWeight: 300, lineHeight: 1.1, marginBottom: 8 }}>
        {title}
      </h1>
      {caption ? (
        <p style={{ color: 'var(--accu-gray-5)', fontSize: 22, lineHeight: 1.4, marginBottom: 8, maxWidth: '82%' }}>
          {caption}
        </p>
      ) : null}

      <div className="flex min-h-0 flex-1 flex-col justify-center" style={{ gap: 6 }}>
        {data.map((s, i) => {
          const prev = i > 0 ? data[i - 1].value : null
          const conv = prev != null ? stepPct(s.value, prev) : null
          const w = widthPct(s.value, max)
          const bg = s.highlight
            ? 'linear-gradient(90deg, var(--accu-primary-orange), var(--accu-gold))'
            : 'linear-gradient(90deg, var(--accu-primary-blue), var(--accu-blue-dark))'
          return (
            <div key={i} className="flex flex-col items-center">
              {conv ? (
                <div className="flex items-center" style={{ gap: 8, margin: '1px 0' }}>
                  <span style={{ color: 'var(--accu-gray-4)', fontSize: 17, lineHeight: 1 }}>▼</span>
                  <span style={{ color: 'var(--accu-gray-5)', fontSize: 16, fontWeight: 700 }}>
                    {conv} continue
                  </span>
                </div>
              ) : null}
              <div
                className="flex items-center justify-between"
                style={{
                  width: `${w}%`,
                  minWidth: 320,
                  background: bg,
                  borderRadius: 12,
                  padding: '14px 30px',
                  boxShadow: '0 1px 3px rgba(36,71,108,0.18)',
                }}
              >
                <div className="flex flex-col" style={{ minWidth: 0 }}>
                  <span style={{ color: 'var(--accu-white)', fontSize: 24, fontWeight: 700, lineHeight: 1.1 }}>
                    {s.label}
                  </span>
                  {s.sublabel ? (
                    <span style={{ color: 'rgba(255,255,255,0.82)', fontSize: 16, fontWeight: 500, lineHeight: 1.2, marginTop: 2 }}>
                      {s.sublabel}
                    </span>
                  ) : null}
                </div>
                <span style={{ color: 'var(--accu-white)', fontSize: 34, fontWeight: 700, lineHeight: 1, marginLeft: 20, whiteSpace: 'nowrap' }}>
                  {s.display ?? comma(s.value)}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      <span style={{ color: 'var(--accu-gray-4)', fontSize: 14, marginTop: 6 }}>
        Bar widths √-scaled for legibility; counts are exact.
      </span>

      <img
        src={AccuLynxLogoColor}
        alt="AccuLynx"
        className="absolute"
        style={{ right: '88px', bottom: '44px', height: 22, width: 'auto' }}
      />
    </div>
  )
}
