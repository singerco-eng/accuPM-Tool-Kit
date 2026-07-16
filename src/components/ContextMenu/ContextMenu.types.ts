import { type ReactNode } from 'react'

export interface ContextMenuItem {
  label: string
  onClick: () => void
  icon?: ReactNode
  dividerAfter?: boolean
  disabled?: boolean
}

export interface ContextMenuProps {
  items: ContextMenuItem[]
  className?: string
  triggerClassName?: string
  menuClassName?: string
  menuVariant?: 'default' | 'toolbar'
  minMenuWidth?: number
  triggerVariant?: 'solid' | 'ghost' | 'rail'
  /** Custom trigger element. When provided, replaces the default 3-dot icon button. */
  trigger?: ReactNode
  /** How the menu is activated. Default `'click'`. */
  triggerOn?: 'click' | 'hover'
  /** Alignment of the dropdown relative to the trigger. Default `'right'`. */
  align?: 'left' | 'right'
}
