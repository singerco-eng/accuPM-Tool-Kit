import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { Button } from '../components/Button/Button'
import { usePresentations } from '../data-workbench/hooks/usePresentations'
import type { Slide } from '../data-workbench/lib/types'
import { renderSlide, SlideStage } from '../presentations'

/** Full-bleed centered message (escapes the hub chrome; used for error/loading). */
function FullBleedMessage({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="flex h-screen w-screen items-center justify-center"
      style={{ background: 'var(--accu-presentation-stage)' }}
    >
      <div className="text-center" style={{ color: 'var(--accu-gray-3)' }}>
        {children}
      </div>
    </div>
  )
}

/**
 * FULL-SCREEN present mode. Lives OUTSIDE the hub shell (top-level route), like
 * the production-scheduler prototype. Reads the deck straight from disk (slug is
 * the universal key — no project row lookup needed) and renders one slide at a
 * time with keyboard navigation.
 */
export default function PresentationViewerPage() {
  const navigate = useNavigate()
  const { projectSlug = '', deckSlug = '' } = useParams()
  const { presentations, loading, error } = usePresentations({ projectSlug })

  const deck = presentations.find((p) => p.slug === deckSlug)
  const slides = useMemo<Slide[]>(() => (deck ? deck.deck : []), [deck])

  const [index, setIndex] = useState(0)
  useEffect(() => {
    setIndex((i) => Math.max(0, Math.min(i, Math.max(0, slides.length - 1))))
  }, [slides.length])

  const exit = useCallback(
    () => navigate(`/projects/${projectSlug}/presentations`),
    [navigate, projectSlug],
  )
  const next = useCallback(() => setIndex((i) => Math.min(i + 1, slides.length - 1)), [slides.length])
  const prev = useCallback(() => setIndex((i) => Math.max(i - 1, 0)), [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowRight':
        case 'ArrowDown':
        case 'PageDown':
        case ' ':
          e.preventDefault()
          next()
          break
        case 'ArrowLeft':
        case 'ArrowUp':
        case 'PageUp':
          e.preventDefault()
          prev()
          break
        case 'Home':
          e.preventDefault()
          setIndex(0)
          break
        case 'End':
          e.preventDefault()
          setIndex(Math.max(0, slides.length - 1))
          break
        case 'Escape':
          e.preventDefault()
          exit()
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev, exit, slides.length])

  if (loading && !deck) return <FullBleedMessage>Loading presentation…</FullBleedMessage>

  if (!deck) {
    return (
      <FullBleedMessage>
        <p className="accu-text-display-sm font-bold">Presentation not found</p>
        <p className="mt-2 accu-text-body-md">
          {error ?? `No deck matches “${deckSlug}” in project “${projectSlug}”.`}
        </p>
        <button type="button" onClick={exit} className="mt-4 underline" style={{ color: 'var(--accu-gray-2)' }}>
          Back to presentations
        </button>
      </FullBleedMessage>
    )
  }

  const activeSlide = slides[index]

  return (
    <div
      className="relative flex h-screen w-screen items-center justify-center"
      style={{ background: 'var(--accu-presentation-stage)' }}
    >
      {/* Exit */}
      <Button
        variant="text"
        iconOnly
        onClick={exit}
        aria-label="Exit presentation"
        iconLeft={<X size={22} />}
        className="absolute right-5 top-5 z-10 !rounded-full !text-[var(--accu-presentation-chrome-fg)] hover:!bg-[var(--accu-presentation-chrome-hover-bg)] hover:!text-[var(--accu-white)]"
      />

      {/* Slide */}
      <div style={{ width: 'min(96vw, calc(96vh * 16 / 9))' }}>
        {activeSlide ? (
          <SlideStage fill chrome={false}>
            {renderSlide(activeSlide)}
          </SlideStage>
        ) : (
          <div className="text-center" style={{ color: 'var(--accu-gray-3)' }}>
            This presentation has no slides yet.
          </div>
        )}
      </div>

      {/* Controls */}
      {slides.length > 0 ? (
        <div className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 items-center gap-4">
          <Button
            variant="text"
            iconOnly
            onClick={prev}
            disabled={index === 0}
            aria-label="Previous slide"
            iconLeft={<ChevronLeft size={24} />}
            className="!rounded-full !text-[var(--accu-presentation-chrome-fg)] hover:!bg-[var(--accu-presentation-chrome-hover-bg)] hover:!text-[var(--accu-white)] disabled:opacity-25"
          />
          <span className="accu-text-body-md tabular-nums" style={{ color: 'var(--accu-gray-2)' }}>
            {index + 1} / {slides.length}
          </span>
          <Button
            variant="text"
            iconOnly
            onClick={next}
            disabled={index === slides.length - 1}
            aria-label="Next slide"
            iconLeft={<ChevronRight size={24} />}
            className="!rounded-full !text-[var(--accu-presentation-chrome-fg)] hover:!bg-[var(--accu-presentation-chrome-hover-bg)] hover:!text-[var(--accu-white)] disabled:opacity-25"
          />
        </div>
      ) : null}
    </div>
  )
}
