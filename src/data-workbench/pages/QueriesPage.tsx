import { useEffect, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { ChevronDown, ChevronRight, Terminal } from 'lucide-react'
import { Announcement } from '../../components/Announcement'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { Modal } from '../../components/Modal'
import { Tag } from '../../components/Tag'
import type { DataWorkbenchOutletContext } from '../DataWorkbenchLayout'
import { useWorkbenchBasePath } from '../DataWorkbenchRoutes'
import { useSavedQueries, type SavedQueryRow } from '../hooks/useSavedQueries'

/**
 * Queries — the PM-facing, read-only STORY of the project's saved queries
 * (owner decision: PMs never author/run/organize SQL; the agent does). Each
 * query shows its purpose, when it last changed, its current SQL (collapsed),
 * and the revision timeline of how it evolved. Management affordances
 * (edit/duplicate/delete/new) live nowhere in this tab; "Open in SQL editor"
 * appears only when the Advanced toggle is on.
 */

function formatDate(value: string | null): string {
  if (!value) return '—'
  return new Date(value).toLocaleString()
}

function QueryStory({
  query,
  advanced,
  onOpenInEditor,
}: {
  query: SavedQueryRow
  advanced: boolean
  onOpenInEditor: () => void
}) {
  const [sqlOpen, setSqlOpen] = useState(false)
  // Newest first — the latest change is the headline of the story.
  const timeline = [...query.revisions].reverse()

  return (
    <Card padding="md">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="accu-text-body-lg font-bold" style={{ color: 'var(--accu-black)' }}>
            {query.name}
          </h3>
          <p className="accu-text-body-md mt-1" style={{ color: 'var(--accu-gray-6)' }}>
            {query.purpose || 'No purpose recorded for this query yet.'}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <span className="accu-text-body-sm whitespace-nowrap" style={{ color: 'var(--accu-gray-5)' }}>
            Last updated {formatDate(query.updated_at || null)}
          </span>
          {advanced && (
            <Button
              variant="outline"
              size="sm"
              iconLeft={<Terminal size={14} />}
              onClick={onOpenInEditor}
            >
              Open in SQL editor
            </Button>
          )}
        </div>
      </div>

      {/* Current SQL — read-only, collapsed by default */}
      <button
        type="button"
        aria-expanded={sqlOpen}
        onClick={() => setSqlOpen((v) => !v)}
        className="mt-3 flex items-center gap-1 accu-text-body-sm focus-visible:outline-none focus-visible:shadow-[var(--accu-focus-ring)]"
        style={{ color: 'var(--accu-gray-5)' }}
      >
        {sqlOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        {sqlOpen ? 'Hide SQL' : 'Show SQL'}
      </button>
      {sqlOpen && (
        <pre
          className="mt-2 max-h-[40vh] overflow-auto rounded p-3 accu-text-body-sm font-mono whitespace-pre"
          style={{ background: 'var(--accu-gray-1)', color: 'var(--accu-gray-6)' }}
        >
          {query.sql}
        </pre>
      )}

      {/* Revision timeline — how the query evolved */}
      {timeline.length > 0 && (
        <div className="mt-4">
          <h4
            className="accu-text-body-sm font-bold uppercase"
            style={{ color: 'var(--accu-gray-5)', fontSize: '10px' }}
          >
            History
          </h4>
          <ul className="mt-1 flex flex-col">
            {timeline.map((rev, i) => (
              <li
                key={`${rev.date}-${i}`}
                className="flex items-baseline gap-3 border-t border-[var(--accu-gray-1)] py-1.5 first:border-t-0"
              >
                <span
                  className="accu-text-body-sm shrink-0 whitespace-nowrap"
                  style={{ color: 'var(--accu-gray-5)' }}
                >
                  {formatDate(rev.date)}
                </span>
                <span className="accu-text-body-sm" style={{ color: 'var(--accu-gray-6)' }}>
                  {rev.note}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  )
}

export default function QueriesPage() {
  const navigate = useNavigate()
  const basePath = useWorkbenchBasePath()
  const { advanced } = useOutletContext<DataWorkbenchOutletContext>()
  const { queries, loading, error, loadQuerySql } = useSavedQueries()
  const [viewing, setViewing] = useState<SavedQueryRow | null>(null)
  const [viewingSql, setViewingSql] = useState<string | null>(null)
  const [showReference, setShowReference] = useState(false)

  const referenceQueries = queries.filter((q) => q.kind === 'reference')
  const analysisQueries = queries.filter((q) => q.kind !== 'reference')

  // Reference pulls keep their SQL in a .sql file on disk — load it when the
  // view modal opens.
  useEffect(() => {
    if (!viewing) {
      setViewingSql(null)
      return
    }
    let cancelled = false
    setViewingSql(viewing.file ? null : viewing.sql)
    if (viewing.file) {
      loadQuerySql(viewing)
        .then((sql) => {
          if (!cancelled) setViewingSql(sql)
        })
        .catch((err) => {
          if (!cancelled) setViewingSql(`-- Could not load SQL: ${err instanceof Error ? err.message : String(err)}`)
        })
    }
    return () => {
      cancelled = true
    }
  }, [viewing, loadQuerySql])

  return (
    <div className="flex flex-col gap-8">
      {error && <Announcement variant="error" title="Could not load queries" message={error} />}

      {/* ── The queries behind this project's analysis ─────────────────── */}
      <section className="flex flex-col gap-3">
        <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>
          The queries behind this project&apos;s analysis — what each one is for and how it has
          evolved. Claude writes and maintains these as you work.
        </p>

        {loading ? (
          <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-5)' }}>Loading…</p>
        ) : analysisQueries.length === 0 ? (
          <p className="accu-text-body-md py-8 text-center" style={{ color: 'var(--accu-gray-5)' }}>
            No saved queries yet — ask Claude a question about your data and it will save the
            query with its purpose here.
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {analysisQueries.map((q) => (
              <QueryStory
                key={q.id}
                query={q}
                advanced={advanced}
                onOpenInEditor={() => navigate(`${basePath}/sql/${q.id}`)}
              />
            ))}
          </div>
        )}
      </section>

      {/* ── Source pulls (read-only reference, collapsed by default) ───── */}
      <section className="flex flex-col gap-3">
        <button
          type="button"
          aria-expanded={showReference}
          onClick={() => setShowReference((v) => !v)}
          className="flex items-center gap-2 text-left focus-visible:outline-none focus-visible:shadow-[var(--accu-focus-ring)]"
        >
          <span className="inline-flex shrink-0" style={{ color: 'var(--accu-gray-5)' }}>
            {showReference ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </span>
          <h2 className="accu-text-body-lg font-medium" style={{ color: 'var(--accu-black)' }}>
            How this data was pulled (reference)
          </h2>
        </button>

        {showReference && (
          <>
            <p className="accu-text-body-sm" style={{ color: 'var(--accu-gray-5)' }}>
              The original source queries that produced each project&apos;s data files. Read-only — shown for reference.
            </p>

            {loading ? (
              <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-5)' }}>Loading…</p>
            ) : referenceQueries.length === 0 ? (
              <p className="accu-text-body-md py-6 text-center" style={{ color: 'var(--accu-gray-5)' }}>
                No source pulls — a project&apos;s pulls live on disk under projects/&lt;slug&gt;/pulls/.
              </p>
            ) : (
              <ul className="flex flex-col border-t border-[var(--accu-gray-2)]">
                {referenceQueries.map((q, i) => (
                  <li key={q.id}>
                    <button
                      type="button"
                      onClick={() => setViewing(q)}
                      className="flex w-full items-center gap-3 border-b border-[var(--accu-gray-2)] px-2 py-3 text-left hover:bg-[var(--accu-gray-1)] focus-visible:outline-none focus-visible:shadow-[var(--accu-focus-ring)]"
                    >
                      <Badge variant="grayBlue">{q.ordinal ?? i + 1}</Badge>
                      <span className="flex-1 font-medium" style={{ color: 'var(--accu-gray-6)' }}>
                        {q.display_name ?? q.name}
                      </span>
                      {q.source_table && <Tag variant="blue">{q.source_table}</Tag>}
                      <Tag variant="gray">reference</Tag>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>

      {/* View SQL (read-only) modal for reference pulls */}
      <Modal
        open={viewing !== null}
        onClose={() => setViewing(null)}
        title={viewing ? viewing.display_name ?? viewing.name : ''}
        size="xl"
      >
        {viewing && (
          <div className="flex flex-col gap-4">
            <Announcement
              variant="info"
              title="Reference — read only"
              message="This is the original source query that produced this data file. It's shown for reference and can't be run here."
            />
            <pre
              className="max-h-[55vh] overflow-auto rounded p-4 accu-text-body-sm font-mono whitespace-pre"
              style={{ background: 'var(--accu-gray-1)', color: 'var(--accu-gray-6)' }}
            >
              {viewingSql ?? 'Loading…'}
            </pre>
          </div>
        )}
      </Modal>
    </div>
  )
}
