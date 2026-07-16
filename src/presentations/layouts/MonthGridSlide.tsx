import AccuLynxLogoColor from '../../assets/acculynx-logo.png'

export interface MonthGridSlideProps {
  title: string
  caption?: string
  /** Weekday index (0=Sun … 6=Sat) that day 1 of the month falls on. */
  firstDayIndex?: number
  daysInMonth?: number
  /** Weekdays to fill as "a production event landed" (orange), in date order. */
  prodDays: number
  /** Next weekdays to fill as "only a real sales appointment" (navy). */
  apptDays: number
  takeaway?: string
  footnote?: string
}

type CellKind = 'blank' | 'weekend' | 'prod' | 'appt' | 'free'

const WEEKDAY_HEADERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

const CELL_STYLE: Record<Exclude<CellKind, 'blank'>, { bg: string; fg: string }> = {
  prod: { bg: 'var(--accu-primary-orange)', fg: 'var(--accu-blue-dark)' },
  appt: { bg: 'var(--accu-blue-dark)', fg: 'var(--accu-white)' },
  free: { bg: 'var(--accu-gray-1)', fg: 'var(--accu-gray-4)' },
  weekend: { bg: 'var(--accu-gray-0)', fg: 'var(--accu-gray-3)' },
}

/**
 * Bespoke data slide — a month drawn as a real calendar of ~30 squares, most
 * filled, so the sheer volume of auto-created production reads at a glance: a
 * rep's month overrun with orange material/labor days. Not boxes/stat-cards —
 * the calendar itself is the visual. Fill counts are editable props.
 */
export function MonthGridSlide({
  title,
  caption,
  firstDayIndex = 1,
  daysInMonth = 30,
  prodDays = 0,
  apptDays = 0,
  takeaway,
  footnote,
}: MonthGridSlideProps) {
  const fdi = Math.max(0, Math.min(6, Math.round(firstDayIndex)))
  const dim = Math.max(28, Math.min(31, Math.round(daysInMonth)))
  const totalCells = Math.ceil((fdi + dim) / 7) * 7

  // Assign each weekday (in date order) a state from the fill budget.
  const stateByDay: Record<number, CellKind> = {}
  let filled = 0
  for (let d = 1; d <= dim; d++) {
    const col = (fdi + d - 1) % 7
    if (col === 0 || col === 6) continue // weekend
    stateByDay[d] = filled < prodDays ? 'prod' : filled < prodDays + apptDays ? 'appt' : 'free'
    filled++
  }

  const cells = Array.from({ length: totalCells }, (_, p) => {
    const day = p - fdi + 1
    const col = p % 7
    if (day < 1 || day > dim) return { kind: 'blank' as CellKind, day: 0 }
    if (col === 0 || col === 6) return { kind: 'weekend' as CellKind, day }
    return { kind: stateByDay[day] ?? 'free', day }
  })

  const legend: { kind: Exclude<CellKind, 'blank' | 'weekend'>; label: string }[] = [
    { kind: 'prod', label: 'Day with an auto-created production event' },
    { kind: 'appt', label: 'Only a real sales appointment' },
    { kind: 'free', label: 'Free' },
  ]

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden"
      style={{ background: 'var(--accu-white)', fontFamily: "'Roboto', sans-serif", padding: '56px 88px 88px' }}
    >
      <h1 style={{ color: 'var(--accu-blue-dark)', fontSize: 44, fontWeight: 300, lineHeight: 1.08, marginBottom: 6 }}>
        {title}
      </h1>
      {caption ? (
        <p style={{ color: 'var(--accu-gray-5)', fontSize: 21, lineHeight: 1.3, marginBottom: 14, maxWidth: '92%' }}>
          {caption}
        </p>
      ) : null}

      <div className="flex" style={{ gap: 40, alignItems: 'flex-start' }}>
        {/* calendar */}
        <div style={{ width: 660, flex: '0 0 auto' }}>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(7, 1fr)', gap: 8, marginBottom: 6 }}>
            {WEEKDAY_HEADERS.map((w, i) => (
              <div key={i} style={{ textAlign: 'center', fontSize: 13, fontWeight: 700, color: 'var(--accu-gray-4)' }}>
                {w}
              </div>
            ))}
          </div>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(7, 1fr)', gap: 8 }}>
            {cells.map((c, i) =>
              c.kind === 'blank' ? (
                <div key={i} style={{ height: 62 }} />
              ) : (
                <div
                  key={i}
                  style={{
                    height: 62,
                    borderRadius: 8,
                    background: CELL_STYLE[c.kind].bg,
                    color: CELL_STYLE[c.kind].fg,
                    padding: '6px 8px',
                    fontSize: 13,
                    fontWeight: 600,
                  }}
                >
                  {c.day}
                </div>
              ),
            )}
          </div>
        </div>

        {/* legend + takeaway (prose, no boxes) */}
        <div style={{ flex: 1, paddingTop: 20 }}>
          <div className="flex flex-col" style={{ gap: 12, marginBottom: 22 }}>
            {legend.map((l) => (
              <span key={l.kind} className="inline-flex items-center" style={{ gap: 10, fontSize: 16, color: 'var(--accu-gray-6)' }}>
                <span style={{ width: 18, height: 18, borderRadius: 4, background: CELL_STYLE[l.kind].bg }} />
                {l.label}
              </span>
            ))}
          </div>
          {takeaway ? (
            <p style={{ color: 'var(--accu-blue-dark)', fontSize: 26, fontWeight: 700, lineHeight: 1.3 }}>{takeaway}</p>
          ) : null}
        </div>
      </div>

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
