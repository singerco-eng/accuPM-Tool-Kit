import { useMemo } from 'react'
import { LAYOUT_META, type LayoutMeta } from './layoutRegistry'
import { renderSlide } from './renderSlide'
import { SlideStage } from './SlideStage'

const GALLERY_SLIDE_WIDTH = 480

/**
 * Read-only gallery of every slide layout, each rendered live at a scaled-down
 * 16:9 size with its sample props. Routed at /projects/gallery. Canon layouts
 * lead; each project's bespoke (scoped) layouts follow in their own section.
 */
export default function PresentationTemplateGalleryPage() {
  const groups = useMemo(() => {
    const canon = LAYOUT_META.filter((m) => m.scope === undefined)
    const scopes = [...new Set(LAYOUT_META.map((m) => m.scope).filter((s): s is string => s !== undefined))]
    const sections: { group: string; items: LayoutMeta[] }[] = [
      { group: 'Canon layouts', items: canon },
      ...scopes.map((scope) => ({
        group: `Project-specific — ${scope}`,
        items: LAYOUT_META.filter((m) => m.scope === scope),
      })),
    ]
    return sections.filter((s) => s.items.length > 0)
  }, [])

  return (
    <div className="space-y-12 px-8 py-8">
      <header>
        <h1 className="accu-text-display-md font-bold" style={{ color: 'var(--accu-black)' }}>
          Presentation Templates
        </h1>
        <p className="accu-text-body-lg mt-2 max-w-[820px]" style={{ color: 'var(--accu-gray-5)' }}>
          Slide layouts are code, composed from the Design System. Decks bind each slide to inline markdown and
          props. Trust caveats are first-class — a directional-only number always shows its caveat. A
          malformed slide renders a visible placeholder, never a crash.
        </p>
      </header>

      {groups.map(({ group, items }) => (
        <section key={group} className="space-y-5">
          <h2 className="accu-text-body-sm font-bold uppercase" style={{ color: 'var(--accu-gray-4)', letterSpacing: '0.08em' }}>
            {group}
          </h2>
          <div
            className="grid gap-x-8 gap-y-10"
            style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${GALLERY_SLIDE_WIDTH}px, 1fr))` }}
          >
            {items
              .flatMap((meta) => [
                { id: meta.key, layout: meta.key, name: meta.name, code: meta.key, badge: null as string | null, description: meta.description, props: meta.sampleProps },
                ...(meta.variants ?? []).map((v, i) => ({
                  id: `${meta.key}--v${i}`,
                  layout: meta.key,
                  name: meta.name,
                  code: meta.key,
                  badge: v.label,
                  description: v.description ?? meta.description,
                  props: v.sampleProps,
                })),
              ])
              .map((card) => (
                <figure key={card.id} className="space-y-3">
                  <div className="flex justify-center">
                    <SlideStage width={GALLERY_SLIDE_WIDTH}>{renderSlide({ id: card.id, layout: card.layout, props: card.props })}</SlideStage>
                  </div>
                  <figcaption>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="accu-text-body-lg font-bold" style={{ color: 'var(--accu-black)' }}>
                        {card.name}
                      </span>
                      <code
                        className="rounded px-1.5 py-0.5 font-mono accu-text-body-sm"
                        style={{ background: 'var(--accu-gray-1)', color: 'var(--accu-gray-6)' }}
                      >
                        {card.code}
                      </code>
                      {card.badge ? (
                        <code
                          className="rounded px-1.5 py-0.5 font-mono accu-text-body-sm"
                          style={{ background: 'var(--accu-light-green)', color: 'var(--accu-dark-green)' }}
                        >
                          variant: {card.badge.toLowerCase()}
                        </code>
                      ) : null}
                    </div>
                    <p className="accu-text-body-md mt-1" style={{ color: 'var(--accu-gray-5)' }}>
                      {card.description}
                    </p>
                  </figcaption>
                </figure>
              ))}
          </div>
        </section>
      ))}
    </div>
  )
}
