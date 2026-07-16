import AccuLynxLogoColor from '../../assets/acculynx-logo.png'

export type DistributionTone = 'good' | 'neutral' | 'bad' | 'badStrong'

export interface DistributionBar {
  /** X-axis bucket label, e.g. "0%" or "50–75%". */
  label: string
  /** Bar height driver (a count). */
  value: number
  /** Printed count above the bar (defaults to value). */
  display?: string
  /** Small note under the label, e.g. "clean". */
  sublabel?: string
  /** Color band: good (green), neutral (navy), bad / badStrong (orange). */
  tone?: DistributionTone
}

export interface DistributionKey {
  tone: DistributionTone
  text: string
}

export interface DistributionSlideProps {
  title: string
  caption?: string
  bars: DistributionBar[]
  /** Legend / annotation rows beneath the chart. */
  keys?: DistributionKey[]
  footnote?: string
}

const TONE_COLOR: Record<DistributionTone, string> = {
  good: 'var(--accu-green)',
  neutral: 'var(--accu-blue-dark)',
  bad: 'var(--accu-primary-orange)',
  badStrong: 'var(--accu-gold)',
}

/**
 * Bespoke data slide — a distribution (histogram) of a per-entity ratio across a
 * whole population, colored by severity so the shape reads instantly: clean on
 * the left (green), majority-affected on the right (orange). Reveals a bimodal
 * spread that a single average would hide. Inline data props.
 */
export function DistributionSlide({ title, caption, bars, keys, footnote }: DistributionSlideProps) {
  const data = bars.length > 0 ? bars : [{ label: '—', value: 0 }]
  const max = Math.max(1, ...data.map((b) => (Number.isFinite(b.value) ? b.value : 0)))
  const CHART_H = 300

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden"
      style={{ background: 'var(--accu-white)', fontFamily: "'Roboto', sans-serif", padding: '60px 88px 92px' }}
    >
      <h1 style={{ color: 'var(--accu-blue-dark)', fontSize: 44, fontWeight: 300, lineHeight: 1.1, marginBottom: 6 }}>
        {title}
      </h1>
      {caption ? (
        <p style={{ color: 'var(--accu-gray-5)', fontSize: 21, lineHeight: 1.35, marginBottom: 8, maxWidth: '92%' }}>
          {caption}
        </p>
      ) : null}

      {/* bars */}
      <div className="flex" style={{ alignItems: 'flex-end', gap: 26, height: CHART_H, marginTop: 30, padding: '0 8px' }}>
        {data.map((b, i) => {
          const v = Number.isFinite(b.value) ? b.value : 0
          const h = Math.round((v / max) * CHART_H)
          return (
            <div key={i} className="flex flex-col items-center justify-end" style={{ flex: 1, height: '100%' }}>
              <span style={{ fontSize: 18, fontWeight: 700, color: 'var(--accu-gray-6)', marginBottom: 7 }}>
                {b.display ?? String(v)}
              </span>
              <div
                style={{
                  width: '100%',
                  height: Math.max(3, h),
                  background: TONE_COLOR[b.tone ?? 'neutral'],
                  borderRadius: '8px 8px 0 0',
                }}
              />
            </div>
          )
        })}
      </div>
      {/* x labels */}
      <div className="flex" style={{ gap: 26, padding: '0 8px', marginTop: 10 }}>
        {data.map((b, i) => (
          <div key={i} className="text-center" style={{ flex: 1 }}>
            <div style={{ fontSize: 17, fontWeight: 500, color: 'var(--accu-gray-6)' }}>{b.label}</div>
            {b.sublabel ? <div style={{ fontSize: 13, color: 'var(--accu-gray-4)', marginTop: 2 }}>{b.sublabel}</div> : null}
          </div>
        ))}
      </div>

      {/* legend / annotations */}
      {keys && keys.length > 0 ? (
        <div
          className="flex flex-wrap items-center"
          style={{ gap: 26, marginTop: 26, paddingTop: 18, borderTop: '1px solid var(--accu-gray-2)' }}
        >
          {keys.map((k, i) => (
            <span key={i} className="inline-flex items-center" style={{ gap: 9, fontSize: 17, color: 'var(--accu-gray-6)' }}>
              <span style={{ width: 16, height: 16, borderRadius: 4, background: TONE_COLOR[k.tone] }} />
              {k.text}
            </span>
          ))}
        </div>
      ) : null}

      {footnote ? <span style={{ color: 'var(--accu-gray-4)', fontSize: 14, marginTop: 'auto' }}>{footnote}</span> : null}

      <img
        src={AccuLynxLogoColor}
        alt="AccuLynx"
        className="absolute"
        style={{ right: '88px', bottom: '40px', height: 22, width: 'auto' }}
      />
    </div>
  )
}
