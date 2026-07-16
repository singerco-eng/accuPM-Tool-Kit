import { LAYOUT_META, layoutsForProject } from '../presentations'
import type { Slide, SlideLayout } from '../data-workbench/lib/types'

/**
 * Layout options for the add-slide / layout-picker menus: canon layouts plus the
 * current project's own scoped layouts (another project's bespoke layouts are hidden).
 */
export function layoutOptionsForProject(projectSlug?: string): { value: SlideLayout; label: string }[] {
  return layoutsForProject(projectSlug).map((m) => ({ value: m.key, label: m.name }))
}

/** Human label for a layout key, from the code registry. */
export function layoutName(layout: SlideLayout): string {
  return LAYOUT_META.find((m) => m.key === layout)?.name ?? layout
}

/** A short, one-line summary of a slide for the slide list. */
export function slideSummary(slide: Slide): string {
  const p = slide.props ?? {}
  const pick = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v : null)
  switch (slide.layout) {
    case 'demo-title':
    case 'demo-transition':
    case 'demo-standard':
    case 'demo-bullets':
      return pick(p.title) ?? layoutName(slide.layout)
    case 'data-table':
      return pick(p.title) ?? 'Data table'
    case 'data-ramp':
      return pick(p.title) ?? `Volume ramp · ${Array.isArray(p.bars) ? p.bars.length : 0} bars`
    case 'data-funnel':
      return pick(p.title) ?? `Adoption funnel · ${Array.isArray(p.stages) ? p.stages.length : 0} stages`
    case 'data-value-skew':
      return pick(p.title) ?? `Share split · ${Array.isArray(p.rows) ? p.rows.length : 0} rows`
    default:
      return layoutName(slide.layout)
  }
}

/** Slugify a title into a URL-safe deck slug. */
export function slugify(input: string): string {
  const s = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return s || 'deck'
}

/** Make `base` unique against a set of already-taken slugs by suffixing -2, -3, … */
export function uniqueSlug(base: string, taken: string[]): string {
  const set = new Set(taken)
  if (!set.has(base)) return base
  let i = 2
  while (set.has(`${base}-${i}`)) i += 1
  return `${base}-${i}`
}

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `slide-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

/** Starter props for a layout: a deep copy of the registry sample props. */
function starterProps(layout: SlideLayout): Record<string, unknown> {
  const meta = LAYOUT_META.find((m) => m.key === layout)
  return (meta ? JSON.parse(JSON.stringify(meta.sampleProps)) : {}) as Record<string, unknown>
}

/** Build a fresh slide of the given layout with sensible starter props. */
export function newSlide(layout: SlideLayout): Slide {
  return { id: newId(), layout, props: starterProps(layout) }
}

// Deck templates were retired 2026-07-16: deck creation is agent-led, and the
// old starter shapes live as prose guidance in context/presentation/PLAYBOOK.md
// ("Deck intent & precedent" — precedent over templates).
