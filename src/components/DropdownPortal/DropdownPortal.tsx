import {
  useCallback,
  useLayoutEffect,
  useState,
  type CSSProperties,
  type MouseEventHandler,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'

export interface DropdownPortalProps {
  /** Element the panel is anchored to (panel hangs from its bottom edge). */
  anchorRef: RefObject<HTMLElement | null>
  open: boolean
  children: ReactNode
  /** Match the anchor's width. Defaults to true. */
  matchWidth?: boolean
  /** Gap between anchor and panel in px. Defaults to 8. */
  offset?: number
  /**
   * Approximate max panel height, used to flip the panel above the anchor
   * when the viewport space below is insufficient. Defaults to 320.
   */
  estimatedMaxHeight?: number
  className?: string
  style?: CSSProperties
  onMouseDown?: MouseEventHandler<HTMLDivElement>
  /** Receives the panel node, e.g. for outside-click containment checks. */
  panelRef?: (node: HTMLDivElement | null) => void
}

type Position = {
  left: number
  width?: number
  top?: number
  bottom?: number
}

/**
 * Renders dropdown panels into document.body with fixed positioning so they
 * are never clipped by `overflow: hidden` ancestors (Card, scrollable tables,
 * modals). Tracks the anchor on scroll/resize while open.
 *
 * NOTE for consumers: portal content is NOT a DOM descendant of the anchor.
 * Outside-click handlers must check the panel node (via `panelRef`) in
 * addition to the anchor, and focus/blur-based closing will not work.
 */
export function DropdownPortal({
  anchorRef,
  open,
  children,
  matchWidth = true,
  offset = 8,
  estimatedMaxHeight = 320,
  className,
  style,
  onMouseDown,
  panelRef,
}: DropdownPortalProps) {
  const [position, setPosition] = useState<Position | null>(null)

  const updatePosition = useCallback(() => {
    const anchor = anchorRef.current
    if (!anchor) return
    const rect = anchor.getBoundingClientRect()
    const spaceBelow = window.innerHeight - rect.bottom
    const flipUp = spaceBelow < estimatedMaxHeight && rect.top > spaceBelow
    setPosition({
      left: rect.left,
      width: matchWidth ? rect.width : undefined,
      top: flipUp ? undefined : rect.bottom + offset,
      bottom: flipUp ? window.innerHeight - rect.top + offset : undefined,
    })
  }, [anchorRef, estimatedMaxHeight, matchWidth, offset])

  useLayoutEffect(() => {
    if (!open) {
      setPosition(null)
      return
    }
    updatePosition()
    const frame = window.requestAnimationFrame(updatePosition)
    // Capture-phase scroll catches scrollable ancestors, not just window.
    window.addEventListener('scroll', updatePosition, true)
    window.addEventListener('resize', updatePosition)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', updatePosition, true)
      window.removeEventListener('resize', updatePosition)
    }
  }, [open, updatePosition])

  if (!open || !position) return null

  return createPortal(
    <div
      ref={panelRef}
      className={className}
      style={{
        position: 'fixed',
        zIndex: 50,
        left: position.left,
        top: position.top,
        bottom: position.bottom,
        width: position.width,
        ...style,
      }}
      onMouseDown={onMouseDown}
    >
      {children}
    </div>,
    document.body,
  )
}
