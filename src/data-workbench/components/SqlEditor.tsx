import { useMemo } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { keymap, type EditorView } from '@codemirror/view'
import { Prec } from '@codemirror/state'
import { sql as sqlLang, StandardSQL } from '@codemirror/lang-sql'

export interface SqlEditorProps {
  value: string
  onChange: (value: string) => void
  onRun?: () => void
  /** table name → column names, feeds autocomplete */
  schema?: Record<string, string[]>
  height?: string
  onCreateEditor?: (view: EditorView) => void
}

/** Insert text at the current cursor/selection of a CodeMirror view. */
export function insertAtCursor(view: EditorView | null, text: string): void {
  if (!view) return
  view.dispatch(view.state.replaceSelection(text))
  view.focus()
}

export function SqlEditor({ value, onChange, onRun, schema, height = '220px', onCreateEditor }: SqlEditorProps) {
  const extensions = useMemo(() => {
    const runKeymap = Prec.highest(
      keymap.of([
        {
          key: 'Ctrl-Enter',
          mac: 'Cmd-Enter',
          run: () => {
            onRun?.()
            return true
          },
        },
      ]),
    )
    return [
      runKeymap,
      sqlLang({
        dialect: StandardSQL,
        schema,
        upperCaseKeywords: true,
      }),
    ]
  }, [onRun, schema])

  return (
    <div className="rounded border overflow-hidden" style={{ borderColor: 'var(--accu-gray-3)' }}>
      <CodeMirror
        value={value}
        onChange={onChange}
        onCreateEditor={onCreateEditor}
        extensions={extensions}
        height={height}
        basicSetup={{ foldGutter: false, autocompletion: true, highlightActiveLine: true }}
        style={{ fontSize: '13px' }}
      />
    </div>
  )
}
