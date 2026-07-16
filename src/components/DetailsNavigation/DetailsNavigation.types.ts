import { type ReactNode } from 'react'

export interface DetailsNavigationItem {
  id: string
  label: string
  icon?: ReactNode
  disabled?: boolean
}

export interface DetailsNavigationProps {
  items: DetailsNavigationItem[]
  activeId: string
  onChange: (id: string) => void
  className?: string
}
