/**
 * FieldSpec — the declarative editor schema for a slide layout (Phase 2).
 *
 * Every layout in LAYOUT_META carries a `fields: FieldSpec[]` array; a single
 * generic SchemaForm renders any layout from its schema, so a new layout becomes
 * editable the moment its LAYOUT_META entry exists — no per-layout switch.
 *
 * The emitted props MUST match what renderSlide / the layout components consume:
 * numbers stored as JS numbers, toggles as booleans, list-item keys exactly.
 */

/** One option for a `select` field. */
export interface FieldOption {
  value: string
  label: string
}

/** Shared metadata every field carries. */
interface FieldBase {
  /** The prop key this field reads/writes on the slide's `props` object. */
  key: string
  /** Human label shown above the control. */
  label: string
  /** Optional helper text shown under the control. */
  hint?: string
}

/** A single-line text field → string. */
export interface TextFieldSpec extends FieldBase {
  kind: 'text'
  required?: boolean
  placeholder?: string
}

/** A multi-line text field → string. */
export interface TextareaFieldSpec extends FieldBase {
  kind: 'textarea'
  required?: boolean
  placeholder?: string
  rows?: number
}

/** A numeric field → JS number (stored as a number, never a string). */
export interface NumberFieldSpec extends FieldBase {
  kind: 'number'
  required?: boolean
  min?: number
  max?: number
}

/** An on/off switch → boolean. */
export interface ToggleFieldSpec extends FieldBase {
  kind: 'toggle'
}

/** A single-choice picker → string. */
export interface SelectFieldSpec extends FieldBase {
  kind: 'select'
  options: FieldOption[]
  required?: boolean
}

/** An editable list of plain strings → string[] (e.g. table headers). */
export interface StringListFieldSpec extends FieldBase {
  kind: 'stringList'
  itemLabel?: string
  placeholder?: string
}

/** A grid of string cells → string[][] (data-table rows). */
export interface TableFieldSpec extends FieldBase {
  kind: 'table'
}

/** A list of objects → Record<string, unknown>[], each edited by nested fields. */
export interface ListFieldSpec extends FieldBase {
  kind: 'list'
  /** Singular noun for one item, e.g. "Bar" / "Stage" / "Row". */
  itemLabel: string
  /** The schema for each item's object. */
  item: FieldSpec[]
}

/** A single editable field in a layout's declarative schema. */
export type FieldSpec =
  | TextFieldSpec
  | TextareaFieldSpec
  | NumberFieldSpec
  | ToggleFieldSpec
  | SelectFieldSpec
  | StringListFieldSpec
  | TableFieldSpec
  | ListFieldSpec
