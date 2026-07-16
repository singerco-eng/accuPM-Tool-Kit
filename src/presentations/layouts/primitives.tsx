import type { ReactNode } from 'react'
import { AlertTriangle, ImageOff } from 'lucide-react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { cn } from '../../lib/utils'

/**
 * Every slide is authored against a fixed 16:9 surface. Layout components fill
 * their parent (h-full/w-full); the parent is sized to these base dimensions and
 * scaled down for the gallery / up for present mode (see SlideStage).
 */
export const SLIDE_BASE_WIDTH = 1280
export const SLIDE_BASE_HEIGHT = 720
export const SLIDE_ASPECT = SLIDE_BASE_HEIGHT / SLIDE_BASE_WIDTH

/** Human labels for the known trust flags (matches DocViewer's convention). */
export const TRUST_LABEL: Record<string, string> = {
  deprecated: 'Deprecated',
  directional_only: 'Directional only',
  stale: 'Stale',
  not_measurable: 'Not measurable',
}

/** Map a raw caveat token (trust key or free text) to a display label. */
export function caveatLabel(raw: string): string {
  return TRUST_LABEL[raw] ?? raw.replace(/_/g, ' ')
}

/**
 * The full-bleed slide canvas. Fills its parent, white background, generous
 * padding. `center` vertically+horizontally centers content (title / quote /
 * divider); otherwise content stacks from the top.
 */
export function SlideSurface({
  children,
  center = false,
  className,
}: {
  children: ReactNode
  center?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex h-full w-full flex-col overflow-hidden',
        center ? 'items-center justify-center text-center' : 'justify-start',
        className,
      )}
      style={{
        background: 'var(--accu-white)',
        padding: center ? '96px 120px' : '80px 96px',
        fontFamily: "'Roboto', sans-serif",
      }}
    >
      {children}
    </div>
  )
}

/** Small uppercase eyebrow label above a slide heading. */
export function SlideEyebrow({ children }: { children: ReactNode }) {
  return (
    <p
      className="accu-text-body-md font-bold uppercase"
      style={{ color: 'var(--accu-primary-blue)', letterSpacing: '0.12em' }}
    >
      {children}
    </p>
  )
}

/**
 * A trust caveat, rendered gold so a directional-only / not-measurable number
 * can never flatten into an apparent hard fact. Never hidden. First-class.
 */
export function CaveatPill({ children }: { children: ReactNode }) {
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 accu-text-body-md font-bold"
      style={{
        background: 'var(--accu-light-orange)',
        color: 'var(--accu-gray-6)',
        border: '1.5px solid var(--accu-gold)',
      }}
    >
      <AlertTriangle className="h-4 w-4 shrink-0" style={{ color: 'var(--accu-gold)' }} />
      <span>{children}</span>
    </span>
  )
}

/** A row of caveat pills built from raw trust tokens. Renders nothing if empty. */
export function CaveatRow({ caveats, className }: { caveats?: string[]; className?: string }) {
  const items = (caveats ?? []).filter((c) => typeof c === 'string' && c.trim() !== '')
  if (items.length === 0) return null
  return (
    <div className={cn('flex flex-wrap items-center gap-3', className)}>
      {items.map((c, i) => (
        <CaveatPill key={`${c}-${i}`}>{caveatLabel(c)}</CaveatPill>
      ))}
    </div>
  )
}

/**
 * Visible placeholder for a dangling / unresolved artifact (missing chartId,
 * unresolved chart node, or a malformed slide). NEVER a crash.
 */
export function MissingArtifact({
  title = 'Missing artifact',
  detail,
}: {
  title?: string
  detail?: string
}) {
  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-[var(--accu-radius-lg)] text-center"
      style={{
        border: '2px dashed var(--accu-gray-3)',
        background: 'var(--accu-gray-0)',
        padding: '32px',
      }}
    >
      <ImageOff className="h-12 w-12" style={{ color: 'var(--accu-gray-4)' }} />
      <p className="accu-text-display-sm font-bold" style={{ color: 'var(--accu-gray-5)' }}>
        {title}
      </p>
      {detail ? (
        <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-4)' }}>
          {detail}
        </p>
      ) : null}
    </div>
  )
}

/**
 * Markdown → slide-scaled DS typography. Larger than the doc-viewer scale so
 * prose reads from across a room. Used by the demo content slides.
 */
export const SLIDE_MD_COMPONENTS: Components = {
  h1: ({ children }) => (
    <h1 className="accu-text-display-md font-bold mb-4 first:mt-0" style={{ color: 'var(--accu-black)' }}>
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="accu-text-display-sm font-bold mt-5 mb-3" style={{ color: 'var(--accu-black)' }}>
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="accu-text-body-lg font-bold mt-4 mb-2" style={{ color: 'var(--accu-black)' }}>
      {children}
    </h3>
  ),
  p: ({ children }) => (
    <p className="my-3 leading-relaxed" style={{ color: 'var(--accu-gray-6)', fontSize: '22px', lineHeight: 1.5 }}>
      {children}
    </p>
  ),
  ul: ({ children }) => <ul className="my-3 ml-6 list-disc space-y-2">{children}</ul>,
  ol: ({ children }) => <ol className="my-3 ml-6 list-decimal space-y-2">{children}</ol>,
  li: ({ children }) => (
    <li className="leading-relaxed" style={{ color: 'var(--accu-gray-6)', fontSize: '22px', lineHeight: 1.45 }}>
      {children}
    </li>
  ),
  strong: ({ children }) => (
    <strong className="font-bold" style={{ color: 'var(--accu-black)' }}>
      {children}
    </strong>
  ),
  em: ({ children }) => <em className="italic">{children}</em>,
  a: ({ children }) => (
    <span className="font-bold" style={{ color: 'var(--accu-primary-blue)' }}>
      {children}
    </span>
  ),
  blockquote: ({ children }) => (
    <blockquote
      className="my-4 border-l-4 pl-5 italic"
      style={{ borderColor: 'var(--accu-gold)', color: 'var(--accu-gray-5)', fontSize: '22px' }}
    >
      {children}
    </blockquote>
  ),
  code: ({ children }) => (
    <code
      className="rounded px-1.5 py-0.5 font-mono"
      style={{ background: 'var(--accu-gray-1)', color: 'var(--accu-black)', fontSize: '0.9em' }}
    >
      {children}
    </code>
  ),
}

/** Render inline/block markdown with slide typography. */
export function SlideMarkdown({ children }: { children: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={SLIDE_MD_COMPONENTS}>
      {children}
    </ReactMarkdown>
  )
}
