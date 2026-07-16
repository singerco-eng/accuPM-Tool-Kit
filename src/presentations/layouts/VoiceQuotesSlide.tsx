import AccuLynxLogoColor from '../../assets/acculynx-logo.png'

export interface VoiceQuote {
  /** The verbatim quote (no surrounding quotation marks — the layout adds them). */
  text: string
  /** Attribution, e.g. a company name. */
  source: string
  /** Accent this card (orange border + tint) — use for the one that lands hardest. */
  featured?: boolean
}

export interface VoiceQuotesSlideProps {
  title: string
  caption?: string
  quotes: VoiceQuote[]
  footnote?: string
}

/**
 * Bespoke content slide — a stylized "voice wall" of customer verbatims as quote
 * cards (one optionally featured), instead of a plain bullet list. Navy quote
 * marks, gray body, orange attribution dash; featured card gets the orange
 * accent. Inline props. DS tokens carry the brand.
 */
export function VoiceQuotesSlide({ title, caption, quotes, footnote }: VoiceQuotesSlideProps) {
  const data = quotes.length > 0 ? quotes : [{ text: '—', source: '' }]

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

      <div className="grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)', gap: 22, marginTop: caption ? 0 : 12 }}>
        {data.map((q, i) => (
          <div
            key={i}
            className="relative flex flex-col"
            style={{
              background: q.featured ? 'var(--accu-light-orange)' : 'var(--accu-gray-0)',
              border: '1px solid var(--accu-gray-2)',
              borderLeft: q.featured ? '6px solid var(--accu-primary-orange)' : '1px solid var(--accu-gray-2)',
              borderRadius: 14,
              padding: '22px 26px',
            }}
          >
            <span
              aria-hidden
              style={{
                position: 'absolute',
                top: 8,
                left: 18,
                fontSize: 64,
                lineHeight: 1,
                fontWeight: 700,
                color: q.featured ? 'var(--accu-primary-orange)' : 'var(--accu-gray-2)',
                opacity: 0.7,
              }}
            >
              &ldquo;
            </span>
            <p
              style={{
                position: 'relative',
                color: 'var(--accu-gray-6)',
                fontSize: 22,
                lineHeight: 1.4,
                fontWeight: 500,
                marginTop: 18,
                marginBottom: 14,
              }}
            >
              {q.text}
            </p>
            <span style={{ marginTop: 'auto', fontSize: 16, color: 'var(--accu-gray-5)' }}>
              <span style={{ color: 'var(--accu-primary-orange)', fontWeight: 700 }}>— </span>
              {q.source}
            </span>
          </div>
        ))}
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
