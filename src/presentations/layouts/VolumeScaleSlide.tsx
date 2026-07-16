import AccuLynxLogoColor from '../../assets/acculynx-logo.png'

export interface VolumeStat {
  value: string
  label: string
  /** Orange-accent this stat (the "at scale" number). */
  emphasis?: boolean
}

export interface VolumeScaleSlideProps {
  title: string
  caption?: string
  /** Number of chips to draw in the pictograph (clamped for legibility). */
  pictoCount?: number
  /** Caption to the right of / under the pictograph, e.g. "…on the average rep, monthly". */
  pictoLabel?: string
  /** 1–3 supporting stat cards (volume, per-rep, concentration). */
  stats?: VolumeStat[]
  takeaway?: string
  footnote?: string
}

/**
 * Bespoke data slide — a magnitude/volume statement: a pictograph of production
 * events (orange chips) to make the sheer count felt, plus supporting stat cards
 * (total volume, per-rep level, concentration at the largest accounts). Not a
 * chart — the pile of chips carries the "level of disruption". Inline props.
 */
export function VolumeScaleSlide({
  title,
  caption,
  pictoCount,
  pictoLabel,
  stats,
  takeaway,
  footnote,
}: VolumeScaleSlideProps) {
  const n = Math.max(0, Math.min(48, Math.round(pictoCount ?? 0)))
  const chips = Array.from({ length: n })

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden"
      style={{ background: 'var(--accu-white)', fontFamily: "'Roboto', sans-serif", padding: '60px 88px 92px' }}
    >
      <h1 style={{ color: 'var(--accu-blue-dark)', fontSize: 44, fontWeight: 300, lineHeight: 1.1, marginBottom: 6 }}>
        {title}
      </h1>
      {caption ? (
        <p style={{ color: 'var(--accu-gray-5)', fontSize: 21, lineHeight: 1.35, marginBottom: 20, maxWidth: '92%' }}>
          {caption}
        </p>
      ) : null}

      {/* pictograph */}
      {n > 0 ? (
        <div
          style={{
            background: 'var(--accu-gray-0)',
            border: '1px solid var(--accu-gray-2)',
            borderRadius: 14,
            padding: '22px 26px',
            marginTop: 6,
          }}
        >
          <div className="flex" style={{ flexWrap: 'wrap', gap: 10, maxWidth: 760 }}>
            {chips.map((_, i) => (
              <span key={i} style={{ width: 30, height: 30, borderRadius: 6, background: 'var(--accu-primary-orange)' }} />
            ))}
          </div>
          {pictoLabel ? (
            <p style={{ color: 'var(--accu-blue-dark)', fontSize: 22, fontWeight: 700, marginTop: 16, maxWidth: 820 }}>
              {pictoLabel}
            </p>
          ) : null}
        </div>
      ) : null}

      {/* stat cards */}
      {stats && stats.length > 0 ? (
        <div className="grid" style={{ gridTemplateColumns: `repeat(${stats.length}, 1fr)`, gap: 16, marginTop: 26 }}>
          {stats.map((s, i) => (
            <div
              key={i}
              style={{
                background: s.emphasis ? 'var(--accu-light-orange)' : 'var(--accu-gray-1)',
                borderRadius: 12,
                padding: '20px 24px',
                borderLeft: s.emphasis ? '5px solid var(--accu-primary-orange)' : undefined,
              }}
            >
              <div style={{ fontSize: 46, fontWeight: 700, color: 'var(--accu-blue-dark)', lineHeight: 1 }}>{s.value}</div>
              <div style={{ fontSize: 17, color: 'var(--accu-gray-5)', marginTop: 8, lineHeight: 1.3 }}>{s.label}</div>
            </div>
          ))}
        </div>
      ) : null}

      {takeaway ? (
        <p style={{ color: 'var(--accu-blue-dark)', fontSize: 27, fontWeight: 700, lineHeight: 1.25, marginTop: 28, maxWidth: '90%' }}>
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
