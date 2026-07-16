import { forwardRef } from 'react'
import { cn } from '../../lib/utils'
import { type DetailsNavigationProps } from './DetailsNavigation.types'

export const DetailsNavigation = forwardRef<HTMLDivElement, DetailsNavigationProps>(function DetailsNavigation(
  { items, activeId, onChange, className },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(
        'flex w-full items-stretch overflow-x-auto border-b border-[var(--accu-gray-2)] bg-[var(--accu-white)]',
        className,
      )}
    >
      {items.map((item) => {
        const active = item.id === activeId

        return (
          <button
            key={item.id}
            type="button"
            disabled={item.disabled}
            onClick={() => onChange(item.id)}
            className={cn(
              'relative inline-flex h-[50px] shrink-0 items-center gap-2 border-r border-[var(--accu-gray-2)] px-4',
              'accu-text-body-lg transition-colors focus-visible:outline-none focus-visible:shadow-[var(--accu-focus-ring)]',
              'disabled:cursor-not-allowed disabled:opacity-50',
              active
                ? 'bg-[var(--accu-white)] text-[var(--accu-primary-blue)]'
                : 'bg-[var(--accu-white)] text-[var(--accu-gray-5)] hover:bg-[var(--accu-gray-0)] hover:text-[var(--accu-primary-blue)]',
            )}
          >
            {item.icon ? (
              <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center text-current">
                {item.icon}
              </span>
            ) : null}
            <span className={cn('whitespace-nowrap', active ? 'font-medium' : 'font-normal')}>
              {item.label}
            </span>
            {active ? (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[3px] bg-[var(--accu-primary-blue)]"
              />
            ) : null}
          </button>
        )
      })}
    </div>
  )
})
