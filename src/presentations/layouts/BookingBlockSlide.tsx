import AccuLynxLogoColor from '../../assets/acculynx-logo.png'

export type SlotState = 'open' | 'blocked'

export interface BookingSlot {
  time: string
  state: SlotState
}

export interface BookingBlockSlideProps {
  title: string
  caption?: string
  /** Heading on the mock booking card, e.g. "Book time with Jordan". */
  bookingHeader?: string
  /** The day being shown, e.g. "Thursday, June 18". */
  dayLabel?: string
  /** The all-day banner that turns every slot Busy, e.g. "Material delivery — all day". */
  blocker?: string
  /** Time slots; blocked ones render struck-through / unavailable. */
  slots: BookingSlot[]
  /** Right-side explanation. */
  points?: string[]
  takeaway?: string
  footnote?: string
}

/**
 * Bespoke data slide — a booking-widget mock (Calendly/Google style) with the
 * rep's day greyed out by an all-day production event, so the revenue mechanism
 * is visible: a synced material/labor appointment marks the rep Busy and the
 * customer sees no times. Inline props.
 */
export function BookingBlockSlide({
  title,
  caption,
  bookingHeader = 'Book a time',
  dayLabel = '',
  blocker,
  slots,
  points,
  takeaway,
  footnote,
}: BookingBlockSlideProps) {
  const data = slots.length > 0 ? slots : [{ time: '—', state: 'open' as SlotState }]
  const anyOpen = data.some((s) => s.state === 'open')

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden"
      style={{ background: 'var(--accu-white)', fontFamily: "'Roboto', sans-serif", padding: '64px 88px 92px' }}
    >
      <h1 style={{ color: 'var(--accu-blue-dark)', fontSize: 44, fontWeight: 300, lineHeight: 1.1, marginBottom: 6 }}>
        {title}
      </h1>
      {caption ? (
        <p style={{ color: 'var(--accu-gray-5)', fontSize: 21, lineHeight: 1.35, marginBottom: 12, maxWidth: '92%' }}>
          {caption}
        </p>
      ) : null}

      <div className="flex" style={{ gap: 48, marginTop: 20, alignItems: 'flex-start' }}>
        {/* booking card */}
        <div
          style={{
            width: 440,
            background: 'var(--accu-white)',
            border: '1px solid var(--accu-gray-2)',
            borderRadius: 16,
            boxShadow: '0 8px 28px rgba(36,71,108,0.10)',
            overflow: 'hidden',
          }}
        >
          <div style={{ background: 'var(--accu-gray-0)', padding: '18px 22px', borderBottom: '1px solid var(--accu-gray-2)' }}>
            <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--accu-blue-dark)' }}>{bookingHeader}</div>
            {dayLabel ? <div style={{ fontSize: 15, color: 'var(--accu-gray-5)', marginTop: 2 }}>{dayLabel}</div> : null}
          </div>
          {blocker ? (
            <div
              style={{
                margin: '14px 22px 4px',
                background: 'var(--accu-primary-orange)',
                color: 'var(--accu-blue-dark)',
                borderRadius: 8,
                padding: '10px 14px',
                fontSize: 15.5,
                fontWeight: 700,
              }}
            >
              {blocker}
            </div>
          ) : null}
          <div style={{ padding: '10px 22px 18px' }} className="flex flex-col">
            {data.map((s, i) => {
              const blocked = s.state === 'blocked'
              return (
                <div
                  key={i}
                  style={{
                    border: `1px solid ${blocked ? 'var(--accu-gray-2)' : 'var(--accu-primary-blue)'}`,
                    color: blocked ? 'var(--accu-gray-4)' : 'var(--accu-primary-blue)',
                    background: blocked ? 'var(--accu-gray-1)' : 'var(--accu-white)',
                    borderRadius: 8,
                    padding: '11px 14px',
                    fontSize: 17,
                    fontWeight: 700,
                    marginTop: 8,
                    textAlign: 'center',
                    textDecoration: blocked ? 'line-through' : 'none',
                  }}
                >
                  {blocked ? `${s.time} · Unavailable` : s.time}
                </div>
              )
            })}
            {!anyOpen ? (
              <div style={{ fontSize: 15, color: 'var(--accu-gray-5)', marginTop: 14, textAlign: 'center', fontStyle: 'italic' }}>
                No times available this day
              </div>
            ) : null}
          </div>
        </div>

        {/* explanation */}
        <div style={{ flex: 1, paddingTop: 6 }}>
          {points && points.length > 0 ? (
            <div className="flex flex-col" style={{ gap: 16 }}>
              {points.map((p, i) => (
                <div key={i} className="flex" style={{ gap: 12 }}>
                  <span style={{ color: 'var(--accu-primary-orange)', fontSize: 22, fontWeight: 700, lineHeight: 1.3 }}>→</span>
                  <span style={{ color: 'var(--accu-gray-6)', fontSize: 22, lineHeight: 1.4 }}>{p}</span>
                </div>
              ))}
            </div>
          ) : null}
          {takeaway ? (
            <p style={{ color: 'var(--accu-blue-dark)', fontSize: 27, fontWeight: 700, lineHeight: 1.25, marginTop: points && points.length ? 28 : 0 }}>
              {takeaway}
            </p>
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
