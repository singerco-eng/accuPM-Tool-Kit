import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '../lib/utils'
import { SLIDE_BASE_WIDTH, SLIDE_BASE_HEIGHT, SLIDE_ASPECT } from './layouts/primitives'

export interface SlideStageProps {
  /** Rendered slide node (from renderSlide). */
  children: ReactNode
  /**
   * Target width in px. The 1280x720 base surface is scaled to fit this width;
   * height follows the 16:9 aspect. Omit `width` and pass `fill` to size to the
   * parent instead (present mode).
   */
  width?: number
  /** Fill the parent box (maintaining 16:9) instead of a fixed width. */
  fill?: boolean
  className?: string
  /** Show the default card chrome (border/shadow/radius). Default true. */
  chrome?: boolean
}

const CHROME_CLS =
  'overflow-hidden rounded-[var(--accu-radius-lg)] border border-[var(--accu-gray-2)] shadow-[var(--accu-shadow-md)]'

/** Scaled slide surface at a fixed pixel width. */
function FixedStage({ children, width, className, chrome }: Required<Pick<SlideStageProps, 'children' | 'width' | 'chrome'>> & { className?: string }) {
  const scale = width / SLIDE_BASE_WIDTH
  return (
    <div
      className={cn('relative', chrome ? CHROME_CLS : 'overflow-hidden', className)}
      style={{ width, height: width * SLIDE_ASPECT }}
    >
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: SLIDE_BASE_WIDTH,
          height: SLIDE_BASE_HEIGHT,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
      >
        {children}
      </div>
    </div>
  )
}

/** Slide surface that fills its parent's width (16:9), rescaling on resize. */
function FillStage({ children, className, chrome }: Pick<SlideStageProps, 'children' | 'className' | 'chrome'>) {
  const ref = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const apply = () => setScale(el.clientWidth / SLIDE_BASE_WIDTH)
    apply()
    const ro = new ResizeObserver(apply)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      className={cn('relative w-full', chrome ? CHROME_CLS : 'overflow-hidden', className)}
      style={{ aspectRatio: `${SLIDE_BASE_WIDTH} / ${SLIDE_BASE_HEIGHT}` }}
    >
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: SLIDE_BASE_WIDTH,
          height: SLIDE_BASE_HEIGHT,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          // Avoid a flash of un-scaled (overflowing) content on first paint.
          visibility: scale === 0 ? 'hidden' : 'visible',
        }}
      >
        {children}
      </div>
    </div>
  )
}

/**
 * Renders a slide onto the fixed 1280x720 base surface and scales it to the
 * requested size with a CSS transform, so every layout composes at one known
 * coordinate space. Used by the gallery (fixed width) and present mode (fill).
 */
export function SlideStage({ children, width, fill = false, className, chrome = true }: SlideStageProps) {
  if (fill) return <FillStage className={className} chrome={chrome}>{children}</FillStage>
  return (
    <FixedStage width={width ?? 480} chrome={chrome} className={className}>
      {children}
    </FixedStage>
  )
}
