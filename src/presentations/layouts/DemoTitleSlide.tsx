import AccuLynxLogoReversed from '../../assets/acculynx-logo-reversed.svg'

export interface DemoTitleSlideProps {
  title: string
  date?: string
}

// Depth of the "V" notch hanging below the band, in base-canvas (1280×720) px.
const NOTCH_HEIGHT = 34
const NOTCH_HALF_WIDTH = 26

/**
 * AccuLynx standard demo TITLE slide: a full-width dark-blue band across the top
 * half with the reversed AccuLynx logo, a small downward-pointing blue "V" at the
 * band's bottom-center (the brand transition detail), then the title + date on
 * white below. Mirrors the brand demo template (Demo Template.pptx, layout 1).
 */
export function DemoTitleSlide({ title, date }: DemoTitleSlideProps) {
  return (
    <div
      className="flex h-full w-full flex-col"
      style={{ background: 'var(--accu-white)', fontFamily: "'Roboto', sans-serif" }}
    >
      {/* Full-width brand band, top half, plus the "V" notch below it. Band and
          notch are ONE clip-path shape (not a rectangle + a separately-positioned
          triangle) so there's no seam between them — a two-element seam leaves a
          hairline gap at some render scales, since this whole slide is drawn at a
          fixed 1280×720 and then CSS-scaled to fit (see SlideStage), so a fixed-px
          overlap between elements shrinks to sub-pixel at small scales. */}
      <div className="relative shrink-0" style={{ height: `calc(50% + ${NOTCH_HEIGHT}px)` }}>
        <div
          className="absolute inset-0"
          style={{
            background: 'var(--accu-blue-dark)',
            clipPath: `polygon(
              0 0, 100% 0, 100% calc(100% - ${NOTCH_HEIGHT}px),
              calc(50% + ${NOTCH_HALF_WIDTH}px) calc(100% - ${NOTCH_HEIGHT}px),
              50% 100%,
              calc(50% - ${NOTCH_HALF_WIDTH}px) calc(100% - ${NOTCH_HEIGHT}px),
              0 calc(100% - ${NOTCH_HEIGHT}px)
            )`,
          }}
        />
        <div
          className="absolute inset-x-0 top-0 flex items-center justify-center"
          style={{ height: `calc(100% - ${NOTCH_HEIGHT}px)` }}
        >
          <img src={AccuLynxLogoReversed} alt="AccuLynx" style={{ width: '68%', maxHeight: '48%', height: 'auto' }} />
        </div>
      </div>

      {/* Title + date, in the white lower half. */}
      <div className="flex flex-1 flex-col items-center text-center" style={{ padding: '7% 120px 0' }}>
        <h1 className="font-bold" style={{ color: 'var(--accu-blue-dark)', fontSize: 56, lineHeight: 1.1 }}>
          {title}
        </h1>
        {date ? (
          <p style={{ color: 'var(--accu-blue-dark)', fontSize: 24, marginTop: 18 }}>{date}</p>
        ) : null}
      </div>
    </div>
  )
}
