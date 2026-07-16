import AccuLynxLogoColor from '../../assets/acculynx-logo.png'

export interface ShareRow {
  /** Row label, e.g. "Accounts" or "Revenue (MRR)". */
  label: string
  /** Highlighted share of this row, 0–100 (drives the colored segment width). */
  pct: number
  /** Override the printed percent (defaults to the rounded pct). */
  pctDisplay?: string
  /** Small context printed at the right of the track, e.g. "514 of 4,958". */
  valueDisplay?: string
}

export interface ValueSkewSlideProps {
  title: string
  caption?: string
  /** Legend label for the highlighted portion, e.g. "Engaged customers". */
  highlightLabel: string
  /** Legend label for the gray remainder (default "Everyone else"). */
  restLabel?: string
  rows: ShareRow[]
  /** Bold plain-English punchline under the bars. */
  takeaway?: string
  footnote?: string
}

function pctText(n: number, override?: string): string {
  if (override) return override
  return Number.isFinite(n) ? `${Math.round(n)}%` : ''
}

/**
 * A bespoke "share split" slide: a small number of full-width 100% bars, each
 * with a single highlighted segment, stacked so two shares of the SAME group
 * (e.g. engaged customers as a share of accounts vs of MRR) can be compared at a
 * glance — the wider colored segment is the whole point. One highlight color,
 * minimal chrome. DS tokens carry the brand; logo footer bottom-right.
 */
export function ValueSkewSlide({
  title,
  caption,
  highlightLabel,
  restLabel = 'Everyone else',
  rows,
  takeaway,
  footnote,
}: ValueSkewSlideProps) {
  const data = rows.length > 0 ? rows : [{ label: '—', pct: 0 }]

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden"
      style={{ background: 'var(--accu-white)', fontFamily: "'Roboto', sans-serif", padding: '64px 88px 104px' }}
    >
      <h1 style={{ color: 'var(--accu-blue-dark)', fontSize: 46, fontWeight: 300, lineHeight: 1.12, marginBottom: 8 }}>
        {title}
      </h1>
      {caption ? (
        <p style={{ color: 'var(--accu-gray-5)', fontSize: 22, lineHeight: 1.4, marginBottom: 8, maxWidth: '84%' }}>
          {caption}
        </p>
      ) : null}

      {/* legend */}
      <div className="flex items-center" style={{ gap: 28, marginBottom: 26 }}>
        <span className="inline-flex items-center" style={{ gap: 9, fontSize: 17, fontWeight: 700, color: 'var(--accu-blue-dark)' }}>
          <span style={{ width: 28, height: 14, borderRadius: 3, background: 'var(--accu-primary-orange)' }} />
          {highlightLabel}
        </span>
        <span className="inline-flex items-center" style={{ gap: 9, fontSize: 17, fontWeight: 500, color: 'var(--accu-gray-5)' }}>
          <span style={{ width: 28, height: 14, borderRadius: 3, background: 'var(--accu-gray-2)' }} />
          {restLabel}
        </span>
      </div>

      <div className="flex flex-col justify-center" style={{ gap: 34 }}>
        {data.map((r, i) => {
          const pct = Math.max(0, Math.min(100, Number.isFinite(r.pct) ? r.pct : 0))
          return (
            <div key={i}>
              <div className="flex items-baseline justify-between" style={{ marginBottom: 8 }}>
                <span style={{ fontSize: 24, fontWeight: 700, color: 'var(--accu-blue-dark)' }}>{r.label}</span>
                {r.valueDisplay ? (
                  <span style={{ fontSize: 16, color: 'var(--accu-gray-5)' }}>{r.valueDisplay}</span>
                ) : null}
              </div>
              <div
                className="relative"
                style={{ width: '100%', height: 64, background: 'var(--accu-gray-2)', borderRadius: 12, overflow: 'hidden' }}
              >
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: `${pct}%`,
                    background: 'linear-gradient(90deg, var(--accu-primary-orange), var(--accu-gold))',
                    borderRadius: 12,
                  }}
                />
                {/* percent label: sits inside the segment if wide enough, else just past it */}
                <span
                  style={{
                    position: 'absolute',
                    top: '50%',
                    ...(pct >= 16
                      ? { left: `calc(${pct}% - 16px)`, transform: 'translate(-100%, -50%)', color: 'var(--accu-white)' }
                      : { left: `calc(${pct}% + 14px)`, transform: 'translateY(-50%)', color: 'var(--accu-blue-dark)' }),
                    fontSize: 30,
                    fontWeight: 700,
                  }}
                >
                  {pctText(pct, r.pctDisplay)}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      {takeaway ? (
        <p style={{ color: 'var(--accu-blue-dark)', fontSize: 30, fontWeight: 700, lineHeight: 1.25, marginTop: 34, maxWidth: '88%' }}>
          {takeaway}
        </p>
      ) : null}

      {footnote ? (
        <span style={{ color: 'var(--accu-gray-4)', fontSize: 14, marginTop: 'auto' }}>{footnote}</span>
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
