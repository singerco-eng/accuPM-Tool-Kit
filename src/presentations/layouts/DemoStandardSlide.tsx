import { createContext, useContext } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import AccuLynxLogoColor from '../../assets/acculynx-logo.png'

export interface DemoStandardSlideProps {
  title: string
  /** Body as markdown. See context/presentation/STYLE-GUIDE.md for the conventions. */
  body?: string
}

// Track list nesting so top-level bullets render the orange "→" arrow and nested
// ones render the gray "■" square — the AccuLynx content-slide bullet convention.
const ListDepth = createContext(0)

/**
 * Markdown → AccuLynx content-slide styling. Bullets follow the brand pattern:
 * top-level items get an orange arrow, nested items a gray square; a bold lead-in
 * (**Label:**) reads navy. The agent's markdown drives the look — a plain list of
 * `-` items renders as arrows-only; add bold/nesting for the emphasised variant.
 */
const CONTENT_MD: Components = {
  h2: ({ children }) => (
    <h2 style={{ color: 'var(--accu-blue-dark)', fontSize: 30, fontWeight: 500, margin: '18px 0 10px', lineHeight: 1.15 }}>{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 style={{ color: 'var(--accu-blue-dark)', fontSize: 24, fontWeight: 700, margin: '16px 0 8px' }}>{children}</h3>
  ),
  p: ({ children }) => (
    <p style={{ color: 'var(--accu-gray-6)', fontSize: 25, lineHeight: 1.45, margin: '0 0 8px' }}>{children}</p>
  ),
  strong: ({ children }) => (
    <strong style={{ color: 'var(--accu-blue-dark)', fontWeight: 700 }}>{children}</strong>
  ),
  em: ({ children }) => <em style={{ fontStyle: 'italic' }}>{children}</em>,
  a: ({ children }) => (
    <span style={{ color: 'var(--accu-primary-blue)', fontWeight: 700 }}>{children}</span>
  ),
  ul: ({ children }) => {
    const depth = useContext(ListDepth)
    return (
      <ListDepth.Provider value={depth + 1}>
        <ul
          style={{
            listStyle: 'none',
            margin: depth === 0 ? 0 : '8px 0 0',
            padding: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: depth === 0 ? 18 : 8,
          }}
        >
          {children}
        </ul>
      </ListDepth.Provider>
    )
  },
  li: ({ children }) => {
    const depth = useContext(ListDepth) // 1 = top level, 2+ = nested
    const top = depth <= 1
    return (
      <li style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
        <span
          aria-hidden="true"
          style={{
            color: top ? 'var(--accu-primary-orange)' : 'var(--accu-gray-4)',
            fontWeight: 700,
            flexShrink: 0,
            fontSize: top ? 22 : 15,
            lineHeight: top ? '36px' : '32px',
            width: top ? 24 : 16,
            textAlign: 'center',
          }}
        >
          {top ? '→' : '■'}
        </span>
        <div style={{ color: 'var(--accu-gray-6)', fontSize: top ? 25 : 23, lineHeight: 1.4, flex: 1, minWidth: 0 }}>
          {children}
        </div>
      </li>
    )
  },
}

/**
 * AccuLynx standard demo CONTENT slide: a light-weight navy title top-left, a
 * markdown body (arrow-bulleted per the brand convention), and the color AccuLynx
 * logo in the bottom-right footer. Mirrors the brand demo content slides.
 */
export function DemoStandardSlide({ title, body }: DemoStandardSlideProps) {
  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden"
      style={{ background: 'var(--accu-white)', fontFamily: "'Roboto', sans-serif", padding: '64px 88px 104px' }}
    >
      <h1 style={{ color: 'var(--accu-blue-dark)', fontSize: 46, fontWeight: 300, lineHeight: 1.1, marginBottom: 40 }}>
        {title}
      </h1>

      <div className="min-h-0 flex-1 overflow-hidden">
        {body && body.trim() !== '' ? (
          <ReactMarkdown remarkPlugins={[remarkGfm]} components={CONTENT_MD}>
            {body}
          </ReactMarkdown>
        ) : (
          <p style={{ color: 'var(--accu-gray-4)', fontSize: 24 }}>Add body content in the slide editor…</p>
        )}
      </div>

      {/* Color AccuLynx logo, bottom-right footer. */}
      <img
        src={AccuLynxLogoColor}
        alt="AccuLynx"
        className="absolute"
        style={{ right: '88px', bottom: '44px', height: 22, width: 'auto' }}
      />
    </div>
  )
}
