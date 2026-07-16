import AccuLynxFox from '../../assets/acculynx-fox.png'
import AccuLynxLogoReversed from '../../assets/acculynx-logo-reversed.svg'

/** Color treatment for the transition slide. Navy is the default; green mirrors
 * the brand "Next Steps" section slide. */
export type DemoTransitionVariant = 'navy' | 'green'

export interface DemoTransitionSlideProps {
  /** Small eyebrow above the section title (e.g. "Section 2"). */
  label?: string
  title: string
  /** Full-bleed color: 'navy' (default) or 'green'. */
  variant?: DemoTransitionVariant
}

/** Per-variant palette. Title + reversed logo stay white in both; only the
 * background, eyebrow color, and fox-watermark treatment change. */
const VARIANTS: Record<DemoTransitionVariant, { bg: string; label: string; foxFilter?: string; foxOpacity: number }> = {
  navy: { bg: 'var(--accu-blue-dark)', label: 'var(--accu-primary-orange)', foxOpacity: 0.07 },
  // On green, a white fox would ghost lighter — invert it to a dark silhouette so
  // it reads as a darker-green watermark, like the brand "Next Steps" slide.
  green: { bg: 'var(--accu-green)', label: 'var(--accu-blue-dark)', foxFilter: 'brightness(0)', foxOpacity: 0.09 },
}

/**
 * AccuLynx standard demo TRANSITION / section-break slide: a full-bleed brand
 * color with a large faint AccuLynx fox watermark on the right and a left-aligned
 * section title. `variant` picks navy (default) or green. Mirrors the brand demo
 * template (Demo Template.pptx, layout 13) and the green "Next Steps" section slide.
 */
export function DemoTransitionSlide({ label, title, variant = 'navy' }: DemoTransitionSlideProps) {
  const v = VARIANTS[variant] ?? VARIANTS.navy
  return (
    <div
      className="relative flex h-full w-full flex-col justify-center overflow-hidden"
      style={{ background: v.bg, fontFamily: "'Roboto', sans-serif", padding: '96px 120px' }}
    >
      {/* Ghosted fox watermark, right side. */}
      <img
        src={AccuLynxFox}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute"
        style={{
          right: '-1%',
          top: '50%',
          transform: 'translateY(-50%)',
          height: '96%',
          width: 'auto',
          opacity: v.foxOpacity,
          filter: v.foxFilter,
        }}
      />

      <div className="relative" style={{ maxWidth: '66%' }}>
        {label ? (
          <p
            className="font-bold uppercase"
            style={{ color: v.label, letterSpacing: '0.12em', fontSize: 22, marginBottom: 18 }}
          >
            {label}
          </p>
        ) : null}
        <h2 className="font-bold" style={{ color: 'var(--accu-white)', fontSize: 62, lineHeight: 1.08 }}>
          {title}
        </h2>
      </div>

      {/* Small reversed logo, bottom-left. */}
      <img
        src={AccuLynxLogoReversed}
        alt="AccuLynx"
        className="absolute"
        style={{ left: '120px', bottom: '64px', height: 26, width: 'auto', opacity: 0.85 }}
      />
    </div>
  )
}
