import { type ReactNode, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { cn } from '../lib/utils'
import { ToolbarButton } from './Toolbar/ToolbarButton'

export interface MigrationNavItem {
  key: string
  label: string
  icon?: ReactNode
}

export interface MigrationTopNavProps {
  logo?: ReactNode
  title?: string
  locationSummary?: string
  /** Leading toolbar controls rendered before nav items in the blue strip. */
  leadingControls?: ReactNode
  /** Skip the dark branding row (when a global hub bar already provides it). */
  hideBrandingRow?: boolean
  navItems: MigrationNavItem[]
  activeNavItem?: string
  onNavItemClick?: (key: string) => void
  onTitleClick?: () => void
  rightContent?: ReactNode
  className?: string
}

export function MigrationTopNav({
  logo,
  title = 'AccuLynx Migration',
  locationSummary,
  leadingControls,
  hideBrandingRow = false,
  navItems,
  activeNavItem,
  onNavItemClick,
  onTitleClick,
  rightContent,
  className,
}: MigrationTopNavProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <header className={cn('w-full', className)}>
      {/* Top row — dark blue branding strip */}
      {!hideBrandingRow && (
        <div className="flex h-[45px] w-full items-center bg-[var(--accu-blue-dark)]">
          <div className="flex items-center px-4 shrink-0" style={{ gap: '24px' }}>
            {logo}

            <button
              type="button"
              onClick={onTitleClick}
              className="flex items-center gap-3 h-[45px] text-white accu-text-body-sm font-normal hover:text-white/80 transition-colors cursor-pointer"
            >
              <span className="font-bold">{title}</span>
              {locationSummary && (
                <>
                  <span className="text-white/40">|</span>
                  <span className="text-white/70">{locationSummary}</span>
                </>
              )}
            </button>
          </div>

          <div className="flex-1" />

          {rightContent && (
            <div className="flex items-center h-full px-2">
              {rightContent}
            </div>
          )}
        </div>
      )}

      {/* Bottom row — primary blue nav strip */}
      <div className="relative bg-[var(--accu-primary-blue)]">
        <div className="flex h-[45px] w-full items-center">
          {/* Mobile hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
            className="flex lg:hidden items-center justify-center h-[45px] w-11 text-white hover:bg-white/10 cursor-pointer"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          {/* Desktop: left content slot + nav items */}
          <div className="hidden lg:flex items-center h-full shrink-0">
            {leadingControls}
            {navItems.map((item) => (
              <ToolbarButton
                key={item.key}
                label={item.label}
                icon={item.icon}
                active={activeNavItem === item.key}
                onClick={() => onNavItemClick?.(item.key)}
              />
            ))}
          </div>

          <div className="flex-1" />

          {/* When the branding row is hidden, surface the title/location in the blue strip */}
          {hideBrandingRow && (
            <button
              type="button"
              onClick={onTitleClick}
              className="hidden lg:flex items-center gap-3 h-[45px] px-4 text-white accu-text-body-sm font-normal hover:text-white/80 transition-colors cursor-pointer"
            >
              <span className="font-bold">{title}</span>
              {locationSummary && (
                <>
                  <span className="text-white/40">|</span>
                  <span className="text-white/70">{locationSummary}</span>
                </>
              )}
            </button>
          )}
          {hideBrandingRow && rightContent && (
            <div className="hidden lg:flex items-center h-full px-2">
              {rightContent}
            </div>
          )}
        </div>

        {/* Mobile dropdown menu */}
        {mobileMenuOpen && (
          <div className="absolute top-[45px] left-0 w-full bg-[var(--accu-primary-blue)] shadow-lg z-50 lg:hidden">
            <div className="flex flex-col py-1">
              {leadingControls ? (
                <div className="px-2 pb-1">
                  {leadingControls}
                </div>
              ) : null}
              {navItems.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    onNavItemClick?.(item.key)
                    setMobileMenuOpen(false)
                  }}
                  className={cn(
                    'flex items-center gap-2 px-4 py-3 text-white accu-text-body-md font-normal transition-colors cursor-pointer',
                    activeNavItem === item.key
                      ? 'bg-white/15'
                      : 'hover:bg-white/10',
                  )}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
