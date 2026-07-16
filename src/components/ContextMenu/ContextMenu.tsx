import { createPortal } from 'react-dom'
import { forwardRef, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '../../lib/utils'
import { ContextMenuIcon } from './ContextMenuIcon'
import { type ContextMenuProps } from './ContextMenu.types'

const HOVER_OPEN_DELAY = 80
const HOVER_CLOSE_DELAY = 250

export const ContextMenu = forwardRef<HTMLDivElement, ContextMenuProps>(function ContextMenu(
  {
    items,
    className,
    triggerClassName,
    menuClassName,
    menuVariant = 'default',
    minMenuWidth,
    triggerVariant = 'solid',
    trigger,
    triggerOn = 'click',
    align = 'right',
  },
  ref,
) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const [menuPosition, setMenuPosition] = useState<{ top: number; left: number; minWidth: number } | null>(null)

  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearTimers = useCallback(() => {
    if (openTimerRef.current) clearTimeout(openTimerRef.current)
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
  }, [])

  useLayoutEffect(() => {
    if (!open || !rootRef.current || !menuRef.current) return

    const updatePosition = () => {
      if (!rootRef.current || !menuRef.current) return

      const triggerRect = rootRef.current.getBoundingClientRect()
      const menuRect = menuRef.current.getBoundingClientRect()
      const viewportWidth = window.innerWidth
      const viewportHeight = window.innerHeight
      const offset = 4

      const baseMinWidth = minMenuWidth ?? (menuVariant === 'toolbar' ? 320 : 200)
      const minWidth = Math.max(menuRect.width, triggerRect.width, baseMinWidth)
      let left = align === 'left'
        ? triggerRect.left
        : triggerRect.right - minWidth
      let top = triggerRect.bottom + offset

      if (left < 8) left = 8
      if (left + minWidth > viewportWidth - 8) {
        left = Math.max(8, viewportWidth - minWidth - 8)
      }

      if (top + menuRect.height > viewportHeight - 8) {
        top = Math.max(8, triggerRect.top - menuRect.height - offset)
      }

      setMenuPosition({ top, left, minWidth })
    }

    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)

    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open, align, menuVariant, minMenuWidth])

  useEffect(() => {
    const onOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) return
      setOpen(false)
    }
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', onOutside)
    document.addEventListener('keydown', onEscape)
    return () => {
      document.removeEventListener('mousedown', onOutside)
      document.removeEventListener('keydown', onEscape)
    }
  }, [])

  useEffect(() => {
    return () => clearTimers()
  }, [clearTimers])

  const handleHoverOpen = useCallback(() => {
    if (triggerOn !== 'hover') return
    clearTimers()
    openTimerRef.current = setTimeout(() => setOpen(true), HOVER_OPEN_DELAY)
  }, [triggerOn, clearTimers])

  const handleHoverClose = useCallback(() => {
    if (triggerOn !== 'hover') return
    clearTimers()
    closeTimerRef.current = setTimeout(() => setOpen(false), HOVER_CLOSE_DELAY)
  }, [triggerOn, clearTimers])

  const hoverProps = triggerOn === 'hover'
    ? { onMouseEnter: handleHoverOpen, onMouseLeave: handleHoverClose }
    : {}

  const menuHoverProps = triggerOn === 'hover'
    ? {
        onMouseEnter: () => { clearTimers() },
        onMouseLeave: handleHoverClose,
      }
    : {}

  const defaultTrigger = (
    <button
      type="button"
      onClick={() => setOpen((prev) => !prev)}
      className={cn(
        'inline-flex items-center justify-center rounded-[var(--accu-radius-sm)] text-[var(--accu-primary-blue)] transition-colors focus-visible:outline-none focus-visible:shadow-[var(--accu-focus-ring)]',
        triggerVariant === 'solid'
          ? 'bg-[var(--accu-btn-menu-blue)] hover:bg-[var(--accu-btn-menu-hover)]'
          : triggerVariant === 'rail'
            ? 'h-full w-full rounded-none bg-transparent hover:bg-[var(--accu-btn-menu-hover)]'
            : 'bg-transparent hover:bg-[var(--accu-light-blue)]',
        triggerClassName,
      )}
      style={{
        width: triggerVariant === 'rail' ? '100%' : 'var(--accu-context-trigger-width)',
        height: triggerVariant === 'rail' ? '100%' : 'var(--accu-context-trigger-height)',
        padding: triggerVariant === 'solid' ? 'var(--accu-space-2) 18px' : triggerVariant === 'rail' ? 0 : 'var(--accu-space-1)',
      }}
      aria-expanded={open}
      aria-haspopup="menu"
    >
      <ContextMenuIcon open={open} variant={triggerVariant === 'rail' ? 'horizontal' : 'vertical'} />
    </button>
  )

  const customTrigger = trigger ? (
    <div
      role="button"
      tabIndex={0}
      onClick={() => setOpen((prev) => !prev)}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return
        e.preventDefault()
        setOpen((prev) => !prev)
      }}
      aria-expanded={open}
      aria-haspopup="menu"
      className={triggerClassName}
    >
      {trigger}
    </div>
  ) : null

  return (
    <div
      ref={(node) => {
        rootRef.current = node
        if (typeof ref === 'function') ref(node)
        else if (ref) ref.current = node
      }}
      className={cn('relative inline-flex', className)}
      {...hoverProps}
    >
      {trigger ? customTrigger : defaultTrigger}

      {open && typeof document !== 'undefined'
        ? createPortal(
            <div
              ref={menuRef}
              role="menu"
              className={cn(
                'fixed z-40 overflow-hidden rounded-[var(--accu-radius-md)] border border-[var(--accu-gray-2)] bg-[var(--accu-white)] shadow-[var(--accu-shadow-lg)] origin-top-right animate-[context-menu-in_140ms_ease-out]',
                menuVariant === 'toolbar' && 'border-[var(--accu-gray-2)] shadow-[var(--accu-shadow-lg)]',
                menuClassName,
              )}
              style={{
                top: menuPosition?.top ?? 0,
                left: menuPosition?.left ?? 0,
                minWidth: menuPosition?.minWidth ?? 200,
              }}
              {...menuHoverProps}
            >
              {items.map((item) => (
                <div key={item.label}>
                  <button
                    type="button"
                    disabled={item.disabled}
                    className={cn(
                      'flex w-full items-center gap-[var(--accu-space-2)] text-left font-normal transition-colors',
                      menuVariant === 'toolbar'
                        ? 'min-h-[38px] px-[20px] py-[10px] accu-text-body-lg text-[var(--accu-primary-blue)]'
                        : 'px-[var(--accu-space-3)] py-[var(--accu-space-2)] accu-text-body-md text-[var(--accu-primary-blue)]',
                      item.disabled
                        ? 'cursor-not-allowed text-[var(--accu-gray-4)]'
                        : menuVariant === 'toolbar'
                          ? 'hover:bg-[#F5F8FC]'
                          : 'hover:bg-[var(--accu-light-blue)]',
                    )}
                    onClick={() => {
                      if (item.disabled) return
                      item.onClick()
                      setOpen(false)
                    }}
                  >
                    {item.icon && (
                      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center">{item.icon}</span>
                    )}
                    <span>{item.label}</span>
                  </button>
                  {item.dividerAfter ? <div className="h-px w-full bg-[var(--accu-gray-1)]" /> : null}
                </div>
              ))}
            </div>,
            document.body,
          )
        : null}
    </div>
  )
})
