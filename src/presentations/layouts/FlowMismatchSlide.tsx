import AccuLynxLogoColor from '../../assets/acculynx-logo.png'

export interface FlowNode {
  label: string
  sublabel?: string
}

export interface FlowMismatchSlideProps {
  title: string
  caption?: string
  /** The people who actually do the work — rendered muted on the left. */
  sources: FlowNode[]
  /** Small label over the source column, e.g. "Who does the work". */
  sourcesLabel?: string
  /** The single node every appointment lands on — highlighted on the right. */
  target: FlowNode
  /** Small label over the target, e.g. "Whose calendar it lands on". */
  targetLabel?: string
  takeaway?: string
  footnote?: string
}

/**
 * Bespoke data slide — a routing/mismatch diagram: the crews, PMs, and suppliers
 * who do the work (muted, left) all funnel via converging arrows into a single
 * highlighted node (the sales rep, right). Makes "there is no routing — it always
 * goes to one person" legible without a meaningless full bar. Inline props.
 */
export function FlowMismatchSlide({
  title,
  caption,
  sources,
  sourcesLabel = 'Who does the work',
  target,
  targetLabel = 'Whose calendar it lands on',
  takeaway,
  footnote,
}: FlowMismatchSlideProps) {
  const src = sources.length > 0 ? sources : [{ label: '—' }]
  // Vertical centers for up to ~4 source cards inside the 260px-tall SVG band.
  const bandH = 260
  const step = bandH / (src.length + 1)
  const ys = src.map((_, i) => Math.round(step * (i + 1)))
  const targetY = Math.round(bandH / 2)

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden"
      style={{ background: 'var(--accu-white)', fontFamily: "'Roboto', sans-serif", padding: '64px 88px 92px' }}
    >
      <h1 style={{ color: 'var(--accu-blue-dark)', fontSize: 44, fontWeight: 300, lineHeight: 1.1, marginBottom: 6 }}>
        {title}
      </h1>
      {caption ? (
        <p style={{ color: 'var(--accu-gray-5)', fontSize: 21, lineHeight: 1.35, marginBottom: 10, maxWidth: '92%' }}>
          {caption}
        </p>
      ) : null}

      <div className="flex items-center" style={{ gap: 0, marginTop: 24, height: bandH }}>
        {/* sources (left, muted) */}
        <div style={{ width: 360 }}>
          <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--accu-gray-4)', marginBottom: 12 }}>
            {sourcesLabel}
          </div>
          <div className="flex flex-col" style={{ gap: 12 }}>
            {src.map((n, i) => (
              <div
                key={i}
                style={{
                  background: 'var(--accu-gray-1)',
                  border: '1px solid var(--accu-gray-2)',
                  borderRadius: 10,
                  padding: '12px 16px',
                }}
              >
                <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--accu-gray-5)' }}>{n.label}</div>
                {n.sublabel ? <div style={{ fontSize: 14, color: 'var(--accu-gray-4)', marginTop: 2 }}>{n.sublabel}</div> : null}
              </div>
            ))}
          </div>
        </div>

        {/* converging arrows */}
        <div style={{ flex: 1, height: bandH }}>
          <svg viewBox={`0 0 260 ${bandH}`} width="100%" height={bandH} preserveAspectRatio="none">
            <defs>
              <marker id="fm-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M2 1L8 5L2 9" fill="none" stroke="var(--accu-primary-orange)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </marker>
            </defs>
            {ys.map((y, i) => (
              <path
                key={i}
                d={`M0 ${y} C 110 ${y}, 150 ${targetY}, 250 ${targetY}`}
                fill="none"
                stroke="var(--accu-primary-orange)"
                strokeWidth="2.5"
                markerEnd="url(#fm-arrow)"
              />
            ))}
          </svg>
        </div>

        {/* target (right, highlighted) */}
        <div style={{ width: 380 }}>
          <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--accu-blue-dark)', marginBottom: 12 }}>
            {targetLabel}
          </div>
          <div
            style={{
              background: 'var(--accu-blue-dark)',
              borderRadius: 14,
              padding: '26px 28px',
            }}
          >
            <div style={{ fontSize: 34, fontWeight: 700, color: 'var(--accu-white)', lineHeight: 1.1 }}>{target.label}</div>
            {target.sublabel ? (
              <div style={{ fontSize: 18, color: 'var(--accu-primary-orange)', fontWeight: 700, marginTop: 8 }}>{target.sublabel}</div>
            ) : null}
          </div>
        </div>
      </div>

      {takeaway ? (
        <p style={{ color: 'var(--accu-blue-dark)', fontSize: 28, fontWeight: 700, lineHeight: 1.25, marginTop: 34, maxWidth: '92%' }}>
          {takeaway}
        </p>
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
