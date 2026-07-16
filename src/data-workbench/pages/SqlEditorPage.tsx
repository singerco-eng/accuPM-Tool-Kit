import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import type { EditorView } from '@codemirror/view'
import { BarChart3, Download, Play, Save } from 'lucide-react'
import { Announcement } from '../../components/Announcement'
import { Button } from '../../components/Button'
import { Modal } from '../../components/Modal'
import { TextInput } from '../../components/TextInput'
import { Tooltip } from '../../components/Tooltip'
import { useWorkbench } from '../WorkbenchContext'
import { useWorkbenchBasePath } from '../DataWorkbenchRoutes'
import { useQuery } from '../hooks/useQuery'
import { useSavedQueries } from '../hooks/useSavedQueries'
import { ResultsGrid } from '../components/ResultsGrid'
import { SchemaSidebar } from '../components/SchemaSidebar'
import { SqlEditor, insertAtCursor } from '../components/SqlEditor'
import { downloadResultAsCsv } from '../lib/exportCsv'
import { extractReferencedTables } from '../lib/sqlTables'

const DATE_HELP = `-- Redash date columns often import as VARCHAR (e.g. '07/08/26 12:00').
-- Parse them with: strptime(ColumnName, '%m/%d/%y %H:%M')`

const BIG_RESULT_WARNING_ROWS = 100_000

export default function SqlEditorPage() {
  const { queryId } = useParams<{ queryId: string }>()
  const navigate = useNavigate()
  const basePath = useWorkbenchBasePath()
  const { datasets, runQuery } = useWorkbench()
  const { result, error, running, execute } = useQuery()
  const { queries, saveQuery, touchLastRun, loadQuerySql } = useSavedQueries()

  const [sql, setSql] = useState('')
  const [depWarning, setDepWarning] = useState<string | null>(null)
  const [loadedQueryId, setLoadedQueryId] = useState<string | null>(null)
  const [loadedQueryName, setLoadedQueryName] = useState<string | null>(null)
  const [loadedQueryPurpose, setLoadedQueryPurpose] = useState<string>('')
  const [saveOpen, setSaveOpen] = useState(false)
  const [saveName, setSaveName] = useState('')
  const [savePurpose, setSavePurpose] = useState('')
  const [saveNote, setSaveNote] = useState('')
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const editorViewRef = useRef<EditorView | null>(null)
  const sqlRef = useRef(sql)
  sqlRef.current = sql

  // Load a saved query when routed as /data/sql/:queryId
  useEffect(() => {
    if (!queryId || queries.length === 0) return
    if (queryId === loadedQueryId) return
    const saved = queries.find((q) => q.id === queryId)
    if (saved) {
      setLoadedQueryId(saved.id)
      setLoadedQueryName(saved.name)
      setLoadedQueryPurpose(saved.purpose)
      if (saved.file) {
        // Reference pull: the SQL text lives in its .sql file on disk.
        loadQuerySql(saved)
          .then(setSql)
          .catch((err) => setSql(`-- Could not load SQL: ${err instanceof Error ? err.message : String(err)}`))
      } else {
        setSql(saved.sql)
      }
    }
  }, [queryId, queries, loadedQueryId, loadQuerySql])

  const schema = useMemo(() => {
    const map: Record<string, string[]> = {}
    for (const dataset of datasets) {
      if (!dataset.missingLocally) {
        map[dataset.table_name] = dataset.columns.map((c) => c.name)
      }
    }
    return map
  }, [datasets])

  const runCurrent = async () => {
    const current = sqlRef.current
    if (!current.trim() || running) return
    setDepWarning(null)

    // Pre-run dependency check: warn (instead of a raw DuckDB crash) when the
    // SQL references a table that isn't present in DuckDB — usually a dataset
    // that hasn't been synced from disk yet.
    const referenced = extractReferencedTables(current)
    if (referenced.length > 0) {
      try {
        const present = await runQuery(
          `SELECT table_name FROM information_schema.tables WHERE table_schema = 'main'`,
        )
        const presentSet = new Set(present.rows.map((r) => String(r.table_name)))
        const missing = referenced.filter((t) => !presentSet.has(t))
        if (missing.length > 0) {
          const plural = missing.length > 1
          setDepWarning(
            `Query references table${plural ? 's' : ''} ${missing.join(', ')} which ${
              plural ? "aren't" : "isn't"
            } synced — run "Sync project" on the Datasets tab.`,
          )
          return
        }
      } catch {
        // information_schema unavailable — fall through and let RUN surface it.
      }
    }

    const res = await execute(current)
    if (res && loadedQueryId) void touchLastRun(loadedQueryId)
  }

  // Re-saving an existing (non-reference) query appends a revision — that save
  // asks for a one-line note so the query's history stays meaningful.
  const isResave = Boolean(loadedQueryId && !loadedQueryId.startsWith('ref:'))

  const openSaveModal = () => {
    setSaveName(loadedQueryName ?? '')
    setSavePurpose(loadedQueryPurpose)
    setSaveNote('')
    setSaveError(null)
    setSaveOpen(true)
  }

  const handleSave = async () => {
    setSaving(true)
    setSaveError(null)
    try {
      const saved = await saveQuery({
        // A loaded reference pull is read-only — saving forks it as a new query.
        id: isResave ? loadedQueryId ?? undefined : undefined,
        name: saveName.trim() || loadedQueryName || 'Untitled query',
        sql,
        purpose: savePurpose,
        revisionNote: saveNote,
      })
      setLoadedQueryId(saved.id)
      setLoadedQueryName(saved.name)
      setLoadedQueryPurpose(saved.purpose)
      setSaveOpen(false)
      if (!queryId) navigate(`${basePath}/sql/${saved.id}`, { replace: true })
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex gap-6 items-start">
      {/* Schema sidebar */}
      <aside
        className="w-[240px] shrink-0 rounded border p-3 overflow-y-auto"
        style={{ background: 'var(--accu-white)', borderColor: 'var(--accu-gray-2)', maxHeight: 'calc(100vh - 220px)' }}
      >
        <h2 className="accu-text-body-sm font-bold mb-2 uppercase" style={{ color: 'var(--accu-gray-5)', fontSize: '10px' }}>
          Tables
        </h2>
        <SchemaSidebar datasets={datasets} onInsert={(text) => insertAtCursor(editorViewRef.current, text)} />
      </aside>

      {/* Editor + results */}
      <div className="flex-1 min-w-0 flex flex-col gap-4">
        {loadedQueryName && (
          <p className="accu-text-body-sm" style={{ color: 'var(--accu-gray-5)' }}>
            Editing saved query: <strong style={{ color: 'var(--accu-black)' }}>{loadedQueryName}</strong>
          </p>
        )}

        <SqlEditor
          value={sql}
          onChange={setSql}
          onRun={runCurrent}
          schema={schema}
          onCreateEditor={(view) => {
            editorViewRef.current = view
          }}
        />

        <div className="flex items-center gap-2 flex-wrap">
          <Button iconLeft={<Play size={15} />} disabled={running || !sql.trim()} onClick={runCurrent}>
            {running ? 'Running…' : 'Run'}
          </Button>
          <Button
            variant="outline"
            iconLeft={<Save size={15} />}
            disabled={!sql.trim()}
            onClick={openSaveModal}
          >
            Save
          </Button>
          <Button
            variant="outline"
            iconLeft={<Download size={15} />}
            disabled={!result}
            onClick={() => result && downloadResultAsCsv(result, `${loadedQueryName ?? 'query-result'}.csv`)}
          >
            Export CSV
          </Button>
          {loadedQueryId ? (
            <Button
              variant="outline"
              iconLeft={<BarChart3 size={15} />}
              onClick={() => navigate(`${basePath}/charts/new?queryId=${loadedQueryId}`)}
            >
              Create chart
            </Button>
          ) : (
            <Tooltip content="Save the query first — charts re-run their saved query">
              <span>
                <Button variant="outline" iconLeft={<BarChart3 size={15} />} disabled>
                  Create chart
                </Button>
              </span>
            </Tooltip>
          )}

          <div className="flex-1" />
          {result && (
            <span className="accu-text-body-sm" style={{ color: 'var(--accu-gray-5)' }}>
              {result.rowCount.toLocaleString()} row{result.rowCount === 1 ? '' : 's'} · {result.elapsedMs} ms
            </span>
          )}
        </div>

        <details className="accu-text-body-sm" style={{ color: 'var(--accu-gray-5)' }}>
          <summary className="cursor-pointer">Tips: dates &amp; dialect</summary>
          <pre className="mt-2 rounded p-3 whitespace-pre-wrap" style={{ background: 'var(--accu-gray-1)', color: 'var(--accu-gray-6)' }}>
            {DATE_HELP}
          </pre>
        </details>

        {depWarning && (
          <Announcement
            variant="warning"
            title="Missing table(s)"
            message={depWarning}
            onDismiss={() => setDepWarning(null)}
          />
        )}

        {error && <Announcement variant="error" title="Query failed" message={error} />}

        {result && result.rowCount > BIG_RESULT_WARNING_ROWS && (
          <Announcement
            variant="warning"
            title={`Large result (${result.rowCount.toLocaleString()} rows) held in memory`}
            message="Consider adding a LIMIT or aggregating — only the first 500 rows render below."
          />
        )}

        {result && <ResultsGrid result={result} />}
      </div>

      {/* Save modal */}
      <Modal
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        title={isResave ? 'Update saved query' : 'Save query'}
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSaveOpen(false)}>Cancel</Button>
            <Button
              disabled={saving || !(saveName.trim() || loadedQueryName) || !savePurpose.trim()}
              onClick={() => void handleSave()}
            >
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-3">
          <TextInput
            label="Name"
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
            placeholder="e.g. Orders by crew"
          />
          <TextInput
            label="Purpose"
            required
            value={savePurpose}
            onChange={(e) => setSavePurpose(e.target.value)}
            placeholder="What question does this query answer?"
          />
          <p className="accu-text-body-sm" style={{ color: 'var(--accu-gray-5)' }}>
            The purpose is what the Queries tab shows — one line on what this query is for.
          </p>
          {isResave && (
            <>
              <TextInput
                label="Revision note"
                value={saveNote}
                onChange={(e) => setSaveNote(e.target.value)}
                placeholder="What changed in this version?"
              />
              <p className="accu-text-body-sm" style={{ color: 'var(--accu-gray-5)' }}>
                One line on what changed — it becomes this save&apos;s entry in the query&apos;s
                history. Left blank, it&apos;s recorded as &quot;Updated&quot;.
              </p>
            </>
          )}
          {saveError && <Announcement variant="error" title="Save failed" message={saveError} />}
        </div>
      </Modal>
    </div>
  )
}
