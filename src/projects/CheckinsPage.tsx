import { useEffect, useMemo, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Card } from '../components/Card'
import { Table } from '../components/Table'
import { type TableColumn } from '../components/Table/Table.types'
import { Tag } from '../components/Tag'
import { Button } from '../components/Button'
import { readProjectJson, readProjectJsonFile } from '../data-workbench/lib/projectFiles'
import { projectFileUrl } from '../data-workbench/lib/projectManifest'
import { MD_COMPONENTS } from './DocViewerPage'
import { useProjectContext } from './ProjectContext'

const CHECKPOINT_FILE = 'checkpoints/session-checkpoint.md'
const LOG_FILE = 'checkpoints/log.md'
const EVALS_FILE = 'checkpoints/evals.json'

/** Collapse threshold for log.md — anything longer starts collapsed. */
const LOG_COLLAPSE_CHARS = 2500

/** The seven self-reported session metrics, in display order (evals.json schema v1). */
const METRIC_KEYS = [
  'sqlAttempts',
  'sqlCorrections',
  'deckRevisions',
  'connectorFetches',
  'connectorCacheHits',
  'questionsAsked',
  'guideInvocations',
] as const

type MetricKey = (typeof METRIC_KEYS)[number]

const METRIC_LABEL: Record<MetricKey, string> = {
  sqlAttempts: 'SQL attempts',
  sqlCorrections: 'SQL corrections',
  deckRevisions: 'Deck revisions',
  connectorFetches: 'Connector fetches',
  connectorCacheHits: 'Cache hits',
  questionsAsked: 'Questions asked',
  guideInvocations: 'Guide invocations',
}

/** PM answers to the four fixed check-in questions (schema v1; entry-optional). */
interface PmBlock {
  useful: number | null
  confidence: number | null
  rework: string
  timeSavedEstimate: string
  notes: string
}

/** One parsed evals.json entry, flattened for the table. */
interface EvalRow extends Record<MetricKey, number> {
  date: string
  session: string
  notes: string
  stage: string[]
  pm: PmBlock | null
  isTotal?: boolean
}

/** Read a 1-5 style rating defensively; null when absent or not a finite number. */
function parseRating(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null
}

/** Defensively parse the evals.json array (agent-written; never trust the shape). */
function parseEvals(raw: unknown): EvalRow[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((e): e is Record<string, unknown> => Boolean(e) && typeof e === 'object' && !Array.isArray(e))
    .map((e) => {
      const metrics =
        e.metrics && typeof e.metrics === 'object' && !Array.isArray(e.metrics)
          ? (e.metrics as Record<string, unknown>)
          : {}
      const pmRaw =
        e.pm && typeof e.pm === 'object' && !Array.isArray(e.pm) ? (e.pm as Record<string, unknown>) : null
      const row = {
        date: typeof e.date === 'string' ? e.date : '',
        session: typeof e.session === 'string' ? e.session : '',
        notes: typeof e.notes === 'string' ? e.notes : '',
        stage: Array.isArray(e.stage) ? e.stage.filter((s): s is string => typeof s === 'string') : [],
        pm: pmRaw
          ? {
              useful: parseRating(pmRaw.useful),
              confidence: parseRating(pmRaw.confidence),
              rework: typeof pmRaw.rework === 'string' ? pmRaw.rework : '',
              timeSavedEstimate: typeof pmRaw.timeSavedEstimate === 'string' ? pmRaw.timeSavedEstimate : '',
              notes: typeof pmRaw.notes === 'string' ? pmRaw.notes : '',
            }
          : null,
      } as EvalRow
      for (const key of METRIC_KEYS) {
        const v = metrics[key]
        row[key] = typeof v === 'number' && Number.isFinite(v) ? v : 0
      }
      return row
    })
}

/** Fetch a project text file from disk (cache-busted); null when it doesn't exist. */
async function readProjectTextFile(slug: string, relPath: string): Promise<string | null> {
  const res = await fetch(`${projectFileUrl(slug, relPath)}?t=${Date.now()}`, { cache: 'no-store' })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${relPath}`)
  return res.text()
}

/** Read checkpoints[] updatedAt for a file from a raw project.json object. */
function checkpointDate(manifest: Record<string, unknown>, file: string): string | null {
  const raw = manifest.checkpoints
  if (!Array.isArray(raw)) return null
  const entry = raw.find(
    (c): c is Record<string, unknown> =>
      Boolean(c) && typeof c === 'object' && (c as Record<string, unknown>).file === file,
  )
  return entry && typeof entry.updatedAt === 'string' ? entry.updatedAt : null
}

/** Wrap a table cell so the running-totals row reads bold. */
function cell(value: unknown, row: EvalRow) {
  return row.isTotal ? (
    <span className="font-bold" style={{ color: 'var(--accu-black)' }}>{String(value)}</span>
  ) : (
    <>{String(value)}</>
  )
}

const EVAL_COLUMNS: TableColumn<EvalRow>[] = [
  { key: 'date', header: 'Date', width: '100px', render: cell },
  { key: 'session', header: 'Session', render: cell },
  {
    key: 'stage',
    header: 'Stage',
    width: '130px',
    render: (_value, row) =>
      row.stage.length > 0 ? (
        <span className="inline-flex flex-wrap gap-1">
          {row.stage.map((s) => (
            <Tag key={s}>{s}</Tag>
          ))}
        </span>
      ) : (
        <>{row.isTotal ? '' : '—'}</>
      ),
  },
  ...METRIC_KEYS.map<TableColumn<EvalRow>>((key) => ({
    key,
    header: METRIC_LABEL[key],
    width: '88px',
    render: cell,
  })),
  { key: 'notes', header: 'Notes', render: cell },
]

/** Format an average to one decimal place (e.g. 4.3). */
function avg(values: number[]): string {
  return (values.reduce((sum, v) => sum + v, 0) / values.length).toFixed(1)
}

export default function CheckinsPage() {
  const { project } = useProjectContext()
  const slug = project.slug

  const [checkpointMd, setCheckpointMd] = useState<string | null>(null)
  const [checkpointDated, setCheckpointDated] = useState<string | null>(null)
  const [logMd, setLogMd] = useState<string | null>(null)
  const [logDated, setLogDated] = useState<string | null>(null)
  const [evals, setEvals] = useState<EvalRow[]>([])
  const [hasEvalsFile, setHasEvalsFile] = useState(false)
  const [logExpanded, setLogExpanded] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Live-read everything from disk via /project-files — no store, disk wins.
  useEffect(() => {
    let cancelled = false
    void (async () => {
      setLoading(true)
      setError(null)
      try {
        const [manifest, checkpoint, log, evalsRaw] = await Promise.all([
          readProjectJson(slug).catch(() => ({}) as Record<string, unknown>),
          readProjectTextFile(slug, CHECKPOINT_FILE),
          readProjectTextFile(slug, LOG_FILE),
          readProjectJsonFile(slug, EVALS_FILE),
        ])
        if (cancelled) return
        setCheckpointMd(checkpoint)
        setLogMd(log)
        setCheckpointDated(checkpointDate(manifest, CHECKPOINT_FILE))
        setLogDated(checkpointDate(manifest, LOG_FILE))
        setHasEvalsFile(evalsRaw !== null)
        setEvals(parseEvals(evalsRaw))
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [slug])

  // PM ratings across entries that carry a pm block (entry-optional; ratings nullable).
  const pmUseful = useMemo(() => evals.flatMap((e) => (e.pm?.useful != null ? [e.pm.useful] : [])), [evals])
  const pmConfidence = useMemo(
    () => evals.flatMap((e) => (e.pm?.confidence != null ? [e.pm.confidence] : [])),
    [evals],
  )
  const pmEntries = useMemo(() => evals.filter((e) => e.pm !== null), [evals])

  // Table rows: entries in file order (append-only = chronological) + a totals row.
  const evalRows = useMemo<EvalRow[]>(() => {
    if (evals.length === 0) return []
    const pmAverages = [
      pmUseful.length > 0 ? `avg useful ${avg(pmUseful)}/5` : null,
      pmConfidence.length > 0 ? `avg confidence ${avg(pmConfidence)}/5` : null,
    ].filter((s): s is string => s !== null)
    const sums = Object.fromEntries(
      METRIC_KEYS.map((key) => [key, evals.reduce((sum, e) => sum + e[key], 0)]),
    ) as Record<MetricKey, number>
    const totals: EvalRow = {
      ...sums,
      date: '',
      session: `Totals (${evals.length} session${evals.length === 1 ? '' : 's'})`,
      notes: pmAverages.join(' · '),
      stage: [],
      pm: null,
      isTotal: true,
    }
    return [...evals, totals]
  }, [evals, pmUseful, pmConfidence])

  const logIsLong = (logMd?.length ?? 0) > LOG_COLLAPSE_CHARS
  const noCheckpointFiles = checkpointMd === null && logMd === null

  if (loading) {
    return (
      <div className="mx-auto max-w-[1100px] px-10 py-8">
        <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>Loading check-ins…</p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[1100px] px-10 py-8 space-y-5">
      <div>
        <h1 className="accu-text-display-sm font-bold" style={{ color: 'var(--accu-black)' }}>Check-ins</h1>
        <p className="accu-text-body-sm mt-1" style={{ color: 'var(--accu-gray-4)' }}>
          Agent session handoffs, read from <span className="font-mono">projects/{slug}/checkpoints/</span> — disk is
          the source of truth.
        </p>
      </div>

      {error ? (
        <p className="accu-text-body-md" style={{ color: 'var(--accu-red, #c0392b)' }}>
          Could not load check-in files: {error}
        </p>
      ) : null}

      {noCheckpointFiles ? (
        <Card>
          <Card.Body className="py-8 text-center space-y-2">
            <p className="accu-text-body-lg font-bold" style={{ color: 'var(--accu-black)' }}>
              No check-ins yet
            </p>
            <p className="accu-text-body-md mx-auto max-w-[560px]" style={{ color: 'var(--accu-gray-6)' }}>
              At the end of a work session the agent runs <span className="font-mono">/checkin</span>, which writes a
              rolling <span className="font-mono">checkpoints/session-checkpoint.md</span> (where things stand) and
              appends to <span className="font-mono">checkpoints/log.md</span> (what happened, session by session).
              Once the first check-in lands, both show up here.
            </p>
          </Card.Body>
        </Card>
      ) : null}

      {/* (a) Rolling session checkpoint */}
      {checkpointMd !== null ? (
        <Card>
          <Card.Body className="py-6">
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <h2 className="accu-text-body-lg font-bold" style={{ color: 'var(--accu-black)' }}>
                Session checkpoint
              </h2>
              {checkpointDated ? <Tag variant="darkBlue">Checked in {checkpointDated}</Tag> : null}
              <span className="accu-text-body-sm font-mono" style={{ color: 'var(--accu-gray-4)' }}>
                {CHECKPOINT_FILE}
              </span>
            </div>
            <article className="max-w-[820px]">
              <ReactMarkdown remarkPlugins={[remarkGfm]} components={MD_COMPONENTS}>
                {checkpointMd}
              </ReactMarkdown>
            </article>
          </Card.Body>
        </Card>
      ) : null}

      {/* (b) Evals — agent self-reported session metrics */}
      <Card>
        <Card.Body className="py-6">
          <div className="mb-1 flex flex-wrap items-center gap-3">
            <h2 className="accu-text-body-lg font-bold" style={{ color: 'var(--accu-black)' }}>Evals</h2>
            <span className="accu-text-body-sm font-mono" style={{ color: 'var(--accu-gray-4)' }}>
              {EVALS_FILE}
            </span>
          </div>
          <p className="accu-text-body-sm mb-4" style={{ color: 'var(--accu-gray-6)' }}>
            Self-reported per-session metrics — how many tries things took. Honest counts, not a scorecard.
          </p>
          {evalRows.length > 0 ? (
            <Table columns={EVAL_COLUMNS} data={evalRows} />
          ) : (
            <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>
              No session metrics yet — the agent records these at <span className="font-mono">/checkin</span>.
              {hasEvalsFile ? ' (evals.json exists but has no entries.)' : ''}
            </p>
          )}

          {/* PM answers to the four fixed check-in questions, per session that has them */}
          {pmEntries.length > 0 ? (
            <div className="mt-5">
              <div className="mb-2 flex flex-wrap items-baseline gap-3">
                <h3 className="accu-text-body-md font-bold" style={{ color: 'var(--accu-black)' }}>
                  PM answers
                </h3>
                <span className="accu-text-body-sm" style={{ color: 'var(--accu-gray-6)' }}>
                  The four fixed check-in questions — asked verbatim every session, so answers compare over time.
                </span>
              </div>
              <div className="space-y-2">
                {pmEntries.map((row, index) => (
                  <div key={`${row.date}-${index}`} className="border border-[var(--accu-gray-1)] px-4 py-3">
                    <p className="accu-text-body-sm font-bold" style={{ color: 'var(--accu-black)' }}>
                      {row.date || '(undated)'}
                      {row.session ? ` — ${row.session}` : ''}
                    </p>
                    <dl className="mt-1.5 grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1">
                      {[
                        ['Useful', row.pm?.useful != null ? `${row.pm.useful} / 5` : '—'],
                        ['Confidence', row.pm?.confidence != null ? `${row.pm.confidence} / 5` : '—'],
                        ['Rework', row.pm?.rework || '—'],
                        ['Old-way estimate', row.pm?.timeSavedEstimate || '—'],
                        ...(row.pm?.notes ? [['Notes', row.pm.notes]] : []),
                      ].map(([label, value]) => (
                        <div key={label} className="contents">
                          <dt className="accu-text-body-sm" style={{ color: 'var(--accu-gray-4)' }}>
                            {label}
                          </dt>
                          <dd className="accu-text-body-sm" style={{ color: 'var(--accu-gray-6)' }}>
                            {value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </Card.Body>
      </Card>

      {/* (c) Append-only session log */}
      {logMd !== null ? (
        <Card>
          <Card.Body className="py-6">
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <h2 className="accu-text-body-lg font-bold" style={{ color: 'var(--accu-black)' }}>Session log</h2>
              {logDated ? <Tag variant="darkBlue">Last entry {logDated}</Tag> : null}
              <span className="accu-text-body-sm font-mono" style={{ color: 'var(--accu-gray-4)' }}>
                {LOG_FILE}
              </span>
            </div>
            <div
              className="relative max-w-[820px]"
              style={logIsLong && !logExpanded ? { maxHeight: 420, overflow: 'hidden' } : undefined}
            >
              <article>
                <ReactMarkdown remarkPlugins={[remarkGfm]} components={MD_COMPONENTS}>
                  {logMd}
                </ReactMarkdown>
              </article>
              {logIsLong && !logExpanded ? (
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-16"
                  style={{ background: 'linear-gradient(to bottom, transparent, var(--accu-white))' }}
                />
              ) : null}
            </div>
            {logIsLong ? (
              <div className="mt-3">
                <Button variant="outline" onClick={() => setLogExpanded((v) => !v)}>
                  {logExpanded ? 'Collapse log' : 'Show full log'}
                </Button>
              </div>
            ) : null}
          </Card.Body>
        </Card>
      ) : null}
    </div>
  )
}
