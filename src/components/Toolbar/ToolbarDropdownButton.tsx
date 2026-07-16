import { useCallback, useEffect, useRef, useState } from 'react'
import { cn } from '../../lib/utils'
import { type ContextMenuItem } from '../ContextMenu/ContextMenu.types'
import { ToolbarButton } from './ToolbarButton'
import { type ToolbarNavItem } from './Toolbar.types'

const HOVER_OPEN_DELAY = 60
const HOVER_CLOSE_DELAY = 180

interface ToolbarDropdownButtonProps {
  label: ToolbarNavItem['label']
  icon?: ToolbarNavItem['icon']
  variant?: ToolbarNavItem['variant']
  items: ContextMenuItem[]
  align?: 'left' | 'right'
  triggerOn?: 'click' | 'hover'
  minMenuWidth?: number
  menuClassName?: string
  className?: string
}

export function ToolbarDropdownButton({
  label,
  icon,
  variant = 'default',
  items,
  align = 'left',
  triggerOn = 'hover',
  minMenuWidth,
  menuClassName,
  className,
}: ToolbarDropdownButtonProps) {
  const [open, setOpen] = useState(false)
  const [hovered, setHovered] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearTimers = useCallback(() => {
    if (openTimerRef.current) clearTimeout(openTimerRef.current)
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
  }, [])

  useEffect(() => {
    return () => clearTimers()
  }, [clearTimers])

  useEffect(() => {
    if (!open) return

    const handleOutside = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [open])

  const openWithHover = useCallback(() => {
    if (triggerOn !== 'hover') return
    clearTimers()
    openTimerRef.current = setTimeout(() => setOpen(true), HOVER_OPEN_DELAY)
  }, [clearTimers, triggerOn])

  const closeWithHover = useCallback(() => {
    if (triggerOn !== 'hover') return
    clearTimers()
    closeTimerRef.current = setTimeout(() => setOpen(false), HOVER_CLOSE_DELAY)
  }, [clearTimers, triggerOn])

  const minWidth = minMenuWidth ?? 326
  const triggerIsHighlighted = open || hovered
  const triggerClassName = cn(
    triggerIsHighlighted && [
      'bg-[var(--accu-white)] text-[var(--accu-primary-blue)]',
      'hover:bg-[var(--accu-white)] hover:text-[var(--accu-primary-blue)] hover:brightness-100',
    ],
    className,
  )

  return (
    <div
      ref={rootRef}
      className="relative flex h-full"
      onMouseEnter={() => {
        setHovered(true)
        openWithHover()
      }}
      onMouseLeave={() => {
        setHovered(false)
        closeWithHover()
      }}
    >
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' && event.key !== ' ') return
          event.preventDefault()
          setOpen((prev) => !prev)
        }}
        className="h-full bg-transparent p-0 focus-visible:outline-none focus-visible:shadow-[var(--accu-focus-ring)]"
      >
        <ToolbarButton
          as="div"
          label={label}
          icon={icon}
          variant={variant}
          active={variant === 'accent' ? undefined : open}
          className={triggerClassName}
        />
      </button>

      {open ? (
        <div
          role="menu"
          className={cn(
            'absolute top-full z-50 overflow-hidden border border-[var(--accu-gray-2)] bg-[var(--accu-white)] shadow-[var(--accu-shadow-lg)]',
            align === 'right' ? 'right-0' : 'left-0',
            menuClassName,
          )}
          style={{ minWidth }}
        >
          {items.map((item) => (
            <div key={`${item.label}-${item.disabled ? 'disabled' : 'enabled'}`}>
              <button
                type="button"
                role="menuitem"
                disabled={item.disabled}
                className={cn(
                  'flex w-full items-center gap-[var(--accu-space-2)] px-[18px] py-[11px] text-left accu-text-body-lg font-normal text-[var(--accu-primary-blue)] transition-colors',
                  item.disabled
                    ? 'cursor-not-allowed text-[var(--accu-gray-4)]'
                    : 'hover:bg-[#F3F6FA]',
                )}
                onClick={() => {
                  if (item.disabled) return
                  item.onClick()
                  setOpen(false)
                }}
              >
                {item.icon ? (
                  <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center">{item.icon}</span>
                ) : null}
                <span>{item.label}</span>
              </button>
              {item.dividerAfter ? <div className="h-px w-full bg-[var(--accu-gray-1)]" /> : null}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}
