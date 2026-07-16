import { useEffect, useMemo, useState } from 'react'
import { TextInput } from '../components/TextInput'
import type { Slide } from '../data-workbench/lib/types'
import { LAYOUT_META } from '../presentations'
import { SchemaForm } from './SchemaForm'

/**
 * The inline-prop editor for one slide. Editability is now DECLARATIVE: each
 * layout declares a `fields` schema in LAYOUT_META (the single source of truth),
 * and the generic SchemaForm renders it. A layout is editable the moment its
 * LAYOUT_META entry exists — no per-layout switch. Emits a fully replaced `props`
 * object on every change; the builder owns the deck state.
 *
 * If a layout has no schema, a JSON-props fallback keeps it editable (never a
 * dead end) — it parses on change and shows a validation error instead of
 * writing invalid JSON.
 */
export interface SlidePropsFormProps {
  slide: Slide
  onChange: (props: Record<string, unknown>) => void
}

export function SlidePropsForm({ slide, onChange }: SlidePropsFormProps) {
  const props = useMemo(() => slide.props ?? {}, [slide.props])
  const meta = LAYOUT_META.find((m) => m.key === slide.layout)

  if (meta && meta.fields.length > 0) {
    // Keyed by slide id so per-field local state (e.g. numeric buffers) resets
    // cleanly when the user switches slides.
    return <SchemaForm key={slide.id} fields={meta.fields} value={props} onChange={onChange} />
  }

  return <JsonPropsFallback key={slide.id} value={props} onChange={onChange} />
}

/** Last-resort editor: raw JSON props, parsed on change, invalid input is shown but not written. */
function JsonPropsFallback({
  value,
  onChange,
}: {
  value: Record<string, unknown>
  onChange: (props: Record<string, unknown>) => void
}) {
  const [text, setText] = useState(() => JSON.stringify(value, null, 2))
  const [error, setError] = useState<string | null>(null)

  // Re-seed when the underlying slide props change from outside this editor.
  useEffect(() => {
    setText(JSON.stringify(value, null, 2))
    setError(null)
  }, [value])

  const handle = (next: string) => {
    setText(next)
    try {
      const parsed = JSON.parse(next)
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setError('Props must be a JSON object.')
        return
      }
      setError(null)
      onChange(parsed as Record<string, unknown>)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid JSON.')
    }
  }

  return (
    <div className="space-y-2">
      <p className="accu-text-body-sm" style={{ color: 'var(--accu-gray-5)' }}>
        This layout has no editor schema yet — edit its props as JSON. (developer view)
      </p>
      <TextInput multiline rows={10} value={text} error={error ?? undefined} onChange={(e) => handle(e.currentTarget.value)} />
    </div>
  )
}
