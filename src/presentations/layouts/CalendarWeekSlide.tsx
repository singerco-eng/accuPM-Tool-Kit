import AccuLynxLogoColor from '../../assets/acculynx-logo.png'

export type CalendarEventKind = 'appt' | 'material' | 'labor'

export interface CalendarEvent {
  /** Column this event sits in — must match one of `dayLabels`. */
  day: string
  kind: CalendarEventKind
  /** Chip text, e.g. "9:00 Roof estimate" or "ABC Supply delivery". */
  text: string
}

export interface CalendarStat {
  value: string
  label: string
  /** Render the stat card with the orange "this is the problem" accent. */
  bad?: boolean
}

export interface CalendarWeekSlideProps {
  title: string
  caption?: string
  /** Column headers, left→right, e.g. ["Mon 15", "Tue 16", …]. */
  dayLabels: string[]
  events: CalendarEvent[]
  /** 1–3 summary cards under the calendar. */
  stats?: CalendarStat[]
  footnote?: string
}

const CHIP_STYLE: Record<CalendarEventKind, React.CSSProperties> = {
  appt: { background: 'var(--accu-blue-dark)', color: 'var(--accu-white)' },
  material: { background: 'var(--accu-primary-orange)', color: 'var(--accu-blue-dark)' },
  labor: { background: 'var(--accu-gray-1)', color: 'var(--accu-gray-6)', borderLeft: '4px solid var(--accu-gray-4)' },
}

const LEGEND: { kind: CalendarEventKind; label: string }[] = [
  { kind: 'appt', label: 'Sales appointment' },
  { kind: 'material', label: 'Material delivery' },
  { kind: 'labor', label: 'Labor start' },
]

/**
 * Bespoke data slide — a rep's working week drawn as an actual calendar, so the
 * clutter is felt, not stated: navy sales appointments buried under the orange
 * material deliveries and gray labor starts the rep never scheduled. All content
 * is editable inline (dayLabels, events, stats). DS tokens carry the brand.
 */
export function CalendarWeekSlide({ title, caption, dayLabels, events, stats, footnote }: CalendarWeekSlideProps) {
  const cols = dayLabels.length > 0 ? dayLabels : ['—']

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden"
      style={{ background: 'var(--accu-white)', fontFamily: "'Roboto', sans-serif", padding: '60px 88px 92px' }}
    >
      <h1 style={{ color: 'var(--accu-blue-dark)', fontSize: 44, fontWeight: 300, lineHeight: 1.1, marginBottom: 6 }}>
        {title}
      </h1>
      {caption ? (
        <p style={{ color: 'var(--accu-gray-5)', fontSize: 21, lineHeight: 1.35, marginBottom: 14, maxWidth: '90%' }}>
          {caption}
        </p>
      ) : null}

      {/* legend */}
      <div className="flex items-center" style={{ gap: 26, marginBottom: 20 }}>
        {LEGEND.map((l) => (
          <span key={l.kind} className="inline-flex items-center" style={{ gap: 8, fontSize: 16, color: 'var(--accu-gray-5)' }}>
            <span style={{ width: 16, height: 16, borderRadius: 4, ...CHIP_STYLE[l.kind] }} />
            {l.label}
          </span>
        ))}
      </div>

      {/* calendar grid */}
      <div className="grid" style={{ gridTemplateColumns: `repeat(${cols.length}, 1fr)`, gap: 12, flex: '0 0 auto' }}>
        {cols.map((day) => (
          <div key={day}>
            <div style={{ fontSize: 17, fontWeight: 700, color: 'var(--accu-gray-5)', marginBottom: 10 }}>{day}</div>
            <div className="flex flex-col">
              {events
                .filter((e) => e.day === day)
                .map((e, i) => (
                  <div
                    key={i}
                    style={{
                      borderRadius: 8,
                      padding: '9px 11px',
                      fontSize: 15.5,
                      fontWeight: 500,
                      lineHeight: 1.2,
                      marginBottom: 8,
                      ...CHIP_STYLE[e.kind],
                    }}
                  >
                    {e.text}
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>

      {/* summary cards */}
      {stats && stats.length > 0 ? (
        <div className="grid" style={{ gridTemplateColumns: `repeat(${stats.length}, 1fr)`, gap: 16, marginTop: 24 }}>
          {stats.map((s, i) => (
            <div
              key={i}
              style={{
                background: 'var(--accu-gray-1)',
                borderRadius: 12,
                padding: '18px 22px',
                borderLeft: s.bad ? '5px solid var(--accu-primary-orange)' : undefined,
              }}
            >
              <div style={{ fontSize: 40, fontWeight: 700, color: 'var(--accu-blue-dark)', lineHeight: 1 }}>{s.value}</div>
              <div style={{ fontSize: 16, color: 'var(--accu-gray-5)', marginTop: 7 }}>{s.label}</div>
            </div>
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
