import { useEffect, useState } from 'react'
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react'
import { Button } from '../components/Button'
import { SelectMenu } from '../components/SelectMenu'
import { TextInput } from '../components/TextInput'
import { Toggle } from '../components/Toggle'
import type { FieldSpec } from '../presentations'

/**
 * SchemaForm — the single generic editor that renders any layout from its
 * declarative FieldSpec[] schema (Phase 2). It emits a fully replaced props
 * object on every change — the same contract SlidePropsForm has always had.
 *
 * Fidelity contract: numbers are stored as JS numbers, toggles as booleans,
 * stringList as string[], table as string[][], and `list` as an array of
 * objects whose keys match the sub-field keys exactly. Text/textarea/select
 * store strings (empty string tolerated, consistent with renderSlide.nonEmpty()).
 */

type Props = Record<string, unknown>

export interface SchemaFormProps {
  fields: FieldSpec[]
  /** Current values keyed by field key. */
  value: Props
  /** Emits a fully replaced values object. */
  onChange: (next: Props) => void
}

export function SchemaForm({ fields, value, onChange }: SchemaFormProps) {
  const setKey = (key: string, v: unknown) => {
    const next: Props = { ...value }
    if (v === undefined) delete next[key]
    else next[key] = v
    onChange(next)
  }

  return (
    <div className="space-y-4">
      {fields.map((spec) => (
        <FieldRenderer key={spec.key} spec={spec} value={value[spec.key]} onChange={(v) => setKey(spec.key, v)} />
      ))}
    </div>
  )
}

// --- shared bits ---------------------------------------------------------------

function str(v: unknown): string {
  return typeof v === 'string' ? v : v == null ? '' : String(v)
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p
      className="accu-text-body-sm font-bold uppercase"
      style={{ color: 'var(--accu-gray-5)', letterSpacing: '0.06em' }}
    >
      {children}
    </p>
  )
}

function Hint({ text }: { text?: string }) {
  if (!text) return null
  return (
    <p className="accu-text-body-sm" style={{ color: 'var(--accu-gray-5)' }}>
      {text}
    </p>
  )
}

// --- one field -----------------------------------------------------------------

function FieldRenderer({
  spec,
  value,
  onChange,
}: {
  spec: FieldSpec
  value: unknown
  onChange: (v: unknown) => void
}) {
  switch (spec.kind) {
    case 'text':
      return (
        <div className="space-y-1">
          <TextInput
            label={spec.label}
            required={spec.required}
            placeholder={spec.placeholder}
            value={str(value)}
            onChange={(e) => onChange(e.currentTarget.value)}
          />
          <Hint text={spec.hint} />
        </div>
      )

    case 'textarea':
      return (
        <div className="space-y-1">
          <TextInput
            label={spec.label}
            required={spec.required}
            placeholder={spec.placeholder}
            multiline
            rows={spec.rows ?? 4}
            value={str(value)}
            onChange={(e) => onChange(e.currentTarget.value)}
          />
          <Hint text={spec.hint} />
        </div>
      )

    case 'number':
      return <NumberField spec={spec} value={value} onChange={onChange} />

    case 'toggle':
      return (
        <div className="space-y-1">
          <Toggle
            label={spec.label}
            checked={value === true}
            onCheckedChange={(checked) => onChange(checked ? true : undefined)}
          />
          <Hint text={spec.hint} />
        </div>
      )

    case 'select':
      return (
        <div className="space-y-1">
          <SelectMenu
            label={spec.label}
            required={spec.required}
            options={spec.options}
            value={typeof value === 'string' ? value : ''}
            onChange={(v) => onChange(typeof v === 'string' ? v : undefined)}
          />
          <Hint text={spec.hint} />
        </div>
      )

    case 'stringList':
      return (
        <StringListEditor
          label={spec.label}
          itemLabel={spec.itemLabel ?? spec.label}
          placeholder={spec.placeholder}
          hint={spec.hint}
          items={Array.isArray(value) ? value.map(str) : []}
          onChange={(next) => onChange(next)}
        />
      )

    case 'table':
      return (
        <TableEditor
          label={spec.label}
          hint={spec.hint}
          rows={
            Array.isArray(value) ? value.map((r) => (Array.isArray(r) ? r.map(str) : [])) : []
          }
          onChange={(next) => onChange(next)}
        />
      )

    case 'list':
      return (
        <ListEditor
          spec={spec}
          items={Array.isArray(value) ? (value as unknown[]) : []}
          onChange={(next) => onChange(next)}
        />
      )

    default:
      return null
  }
}

// --- numeric field (local buffer so partial input like "3." survives) ---------

function NumberField({
  spec,
  value,
  onChange,
}: {
  spec: Extract<FieldSpec, { kind: 'number' }>
  value: unknown
  onChange: (v: unknown) => void
}) {
  const toStr = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? String(v) : '')
  const [raw, setRaw] = useState<string>(() => toStr(value))

  // Adopt an externally-changed numeric value (e.g. list reorder) without
  // clobbering in-progress typing (external === parsed local ⇒ no reseed).
  useEffect(() => {
    const ext = typeof value === 'number' && Number.isFinite(value) ? value : null
    const parsed = raw.trim() === '' ? null : Number(raw.replace(/[, ]/g, ''))
    if (ext !== null && ext !== parsed) setRaw(String(ext))
    // Stale-after-reorder: the buffer shows a real number but the model has none
    // (e.g. an empty value was moved into this slot). Clear it — but never clobber
    // partial non-numeric input like "." or "-" (those don't parse finite).
    else if (ext === null && parsed !== null && Number.isFinite(parsed)) setRaw('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  const handle = (s: string) => {
    setRaw(s)
    const t = s.trim()
    if (t === '') {
      onChange(undefined)
      return
    }
    const n = Number(t.replace(/[, ]/g, ''))
    onChange(Number.isFinite(n) ? n : undefined)
  }

  return (
    <div className="space-y-1">
      <TextInput
        label={spec.label}
        required={spec.required}
        inputMode="decimal"
        value={raw}
        onChange={(e) => handle(e.currentTarget.value)}
      />
      <Hint text={spec.hint} />
    </div>
  )
}

// --- string list (retained pattern from SlidePropsForm) ------------------------

function StringListEditor({
  label,
  itemLabel,
  items,
  onChange,
  placeholder,
  hint,
}: {
  label: string
  itemLabel: string
  items: string[]
  onChange: (next: string[]) => void
  placeholder?: string
  hint?: string
}) {
  return (
    <div className="space-y-2">
      <SectionLabel>{label}</SectionLabel>
      <Hint text={hint} />
      {items.map((item, i) => (
        <div key={i} className="flex items-start gap-2">
          <div className="flex-1">
            <TextInput
              label={`${itemLabel} ${i + 1}`}
              placeholder={placeholder}
              value={item}
              onChange={(e) => onChange(items.map((it, j) => (j === i ? e.currentTarget.value : it)))}
            />
          </div>
          <Button
            variant="text"
            size="sm"
            iconOnly
            iconLeft={<Trash2 size={16} />}
            aria-label={`Remove ${itemLabel} ${i + 1}`}
            onClick={() => onChange(items.filter((_, j) => j !== i))}
          />
        </div>
      ))}
      <Button variant="outline" size="sm" iconLeft={<Plus size={14} />} onClick={() => onChange([...items, ''])}>
        Add {itemLabel.toLowerCase()}
      </Button>
    </div>
  )
}

// --- table (retained headers + pipe-separated rows UX) -------------------------

function TableEditor({
  label,
  rows,
  onChange,
  hint,
}: {
  label: string
  rows: string[][]
  onChange: (next: string[][]) => void
  hint?: string
}) {
  const rowsText = rows.map((r) => r.join(' | ')).join('\n')
  return (
    <div className="space-y-1">
      <SectionLabel>{label}</SectionLabel>
      <p className="accu-text-body-sm" style={{ color: 'var(--accu-gray-5)' }}>
        One row per line. Separate cells with a vertical bar: <code>Cell A | Cell B | Cell C</code>
      </p>
      <Hint text={hint} />
      <TextInput
        multiline
        rows={6}
        value={rowsText}
        onChange={(e) => {
          const next = e.currentTarget.value
            .split('\n')
            .map((line) => line.split('|').map((c) => c.trim()))
            .filter((r) => r.some((c) => c !== ''))
          onChange(next)
        }}
      />
    </div>
  )
}

// --- list of objects (nested SchemaForm per item) ------------------------------

function ListEditor({
  spec,
  items,
  onChange,
}: {
  spec: Extract<FieldSpec, { kind: 'list' }>
  items: unknown[]
  onChange: (next: Props[]) => void
}) {
  const objs: Props[] = items.map((it) => (it && typeof it === 'object' ? (it as Props) : {}))

  const replace = (i: number, next: Props) => onChange(objs.map((o, j) => (j === i ? next : o)))
  const remove = (i: number) => onChange(objs.filter((_, j) => j !== i))
  const move = (i: number, dir: -1 | 1) => {
    const target = i + dir
    if (target < 0 || target >= objs.length) return
    const next = [...objs]
    ;[next[i], next[target]] = [next[target], next[i]]
    onChange(next)
  }
  const add = () => onChange([...objs, {}])

  return (
    <div className="space-y-3">
      <SectionLabel>{spec.label}</SectionLabel>
      <Hint text={spec.hint} />
      {objs.map((obj, i) => (
        <div
          key={i}
          className="space-y-3 rounded-[var(--accu-radius-md)] border p-3"
          style={{ borderColor: 'var(--accu-gray-2)' }}
        >
          <div className="flex items-center justify-between">
            <p className="accu-text-body-sm font-bold" style={{ color: 'var(--accu-gray-6)' }}>
              {spec.itemLabel} {i + 1}
            </p>
            <div className="flex items-center gap-1">
              <Button
                variant="text"
                size="sm"
                iconOnly
                iconLeft={<ChevronUp size={16} />}
                aria-label={`Move ${spec.itemLabel} ${i + 1} up`}
                disabled={i === 0}
                onClick={() => move(i, -1)}
              />
              <Button
                variant="text"
                size="sm"
                iconOnly
                iconLeft={<ChevronDown size={16} />}
                aria-label={`Move ${spec.itemLabel} ${i + 1} down`}
                disabled={i === objs.length - 1}
                onClick={() => move(i, 1)}
              />
              <Button
                variant="text"
                size="sm"
                iconOnly
                iconLeft={<Trash2 size={16} />}
                aria-label={`Remove ${spec.itemLabel} ${i + 1}`}
                onClick={() => remove(i)}
              />
            </div>
          </div>
          <SchemaForm fields={spec.item} value={obj} onChange={(next) => replace(i, next)} />
        </div>
      ))}
      <Button variant="outline" size="sm" iconLeft={<Plus size={14} />} onClick={add}>
        Add {spec.itemLabel.toLowerCase()}
      </Button>
    </div>
  )
}
