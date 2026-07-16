import { useEffect, useState } from 'react'
import { BookOpen, FileText, Play, Presentation } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Tag } from '../components/Tag'
import { loadProjectManifest } from '../data-workbench/lib/projectManifest'
import { readCharts, readDeck, readQueries } from '../lib/projectStore'
import { useProjectContext } from './ProjectContext'

interface DataCounts {
  datasets: number
  /** Saved analysis queries (queries.json). */
  savedQueries: number
  /** Reference pulls (manifest pulls[]). */
  pulls: number
  charts: number
}

interface ManifestCounts {
  docs: number
  context: number
}

/** One deck row from manifest presentations[] (+ slide count from its file). */
interface DeckRow {
  slug: string
  title: string
  status: string
  updatedAt: string | null
  slideCount: number
  /** Free-text deck intent from the manifest (agent-captured at creation). */
  intent?: string
}

const KIND_LABEL: Record<string, string> = {
  customer: 'Customer',
  feature: 'Feature',
  mixed: 'Mixed',
  scratch: 'Scratch',
}

function plural(n: number, singular: string, pluralForm: string): string {
  return `${n} ${n === 1 ? singular : pluralForm}`
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

/** Deck route slug: manifest slug, falling back to the filename stem. */
function deckSlug(file: string, slug?: string): string {
  if (slug) return slug
  const base = file.split('/').pop() ?? file
  return base.replace(/\.deck\.json$/i, '')
}

export default function ProjectOverviewPage() {
  const navigate = useNavigate()
  const { project } = useProjectContext()
  const [dataCounts, setDataCounts] = useState<DataCounts | null>(null)
  const [manifestCounts, setManifestCounts] = useState<ManifestCounts | null>(null)
  const [decks, setDecks] = useState<DeckRow[] | null>(null)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      let manifest
      try {
        manifest = await loadProjectManifest(project.slug)
      } catch {
        // project.json missing / unreadable — zero counts, no crash.
        if (!cancelled) {
          setManifestCounts({ docs: 0, context: 0 })
          setDataCounts({ datasets: 0, savedQueries: 0, pulls: 0, charts: 0 })
          setDecks([])
        }
        return
      }
      if (cancelled) return

      setManifestCounts({ docs: manifest.docs.length, context: manifest.context.length })

      // queries.json / charts.json are stores of their own; missing file = [].
      const [queries, charts] = await Promise.all([
        readQueries(project.slug).catch(() => []),
        readCharts(project.slug).catch(() => []),
      ])
      if (cancelled) return
      setDataCounts({
        datasets: manifest.datasets.length,
        savedQueries: queries.length,
        pulls: manifest.pulls.length,
        charts: charts.length,
      })

      // Deck metadata lives in the manifest; slides (for the count) in the file.
      const deckRows = await Promise.all(
        manifest.presentations.map(async (p) => {
          const slides = await readDeck(project.slug, p.file).catch(() => [])
          return {
            slug: deckSlug(p.file, p.slug),
            title: p.name ?? deckSlug(p.file, p.slug),
            status: p.status ?? 'draft',
            updatedAt: p.updatedAt ?? null,
            slideCount: slides.length,
            intent: p.intent,
          }
        }),
      )
      if (cancelled) return
      setDecks(deckRows)
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [project.slug])

  const deliverableCards = [
    {
      key: 'documents',
      label: 'Documents',
      icon: <FileText size={22} />,
      value: manifestCounts?.docs,
      to: `/projects/${project.slug}/documents`,
    },
    {
      key: 'context',
      label: 'Context',
      icon: <BookOpen size={22} />,
      value: manifestCounts?.context,
      to: `/projects/${project.slug}/context`,
    },
  ]

  return (
    <div className="mx-auto max-w-[1000px] px-10 py-10 space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="accu-text-display-sm font-bold" style={{ color: 'var(--accu-black)' }}>
            {project.name}
          </h1>
          <p className="mt-1 accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>
            {project.narrative || 'No project narrative yet — the agent maintains it in project.json.'}
          </p>
        </div>
        <Tag variant={project.status === 'active' ? 'darkBlue' : 'gray'}>
          {KIND_LABEL[project.kind] ?? project.kind}
        </Tag>
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="accu-text-body-lg font-bold" style={{ color: 'var(--accu-black)' }}>
            Presentations
          </h2>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(`/projects/${project.slug}/presentations`)}
          >
            All presentations
          </Button>
        </div>

        {decks === null ? (
          <Card>
            <Card.Body>
              <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>Loading presentations…</p>
            </Card.Body>
          </Card>
        ) : decks.length === 0 ? (
          <Card>
            <Card.Body className="py-10 text-center">
              <Presentation className="mx-auto mb-3 h-10 w-10" style={{ color: 'var(--accu-gray-4)' }} />
              <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>
                No decks yet — ask Claude to draft one. It will ask who it's for and what it
                should accomplish.
              </p>
            </Card.Body>
          </Card>
        ) : (
          <Card>
            <Card.Body className="divide-y" style={{ borderColor: 'var(--accu-gray-2)' }}>
              {decks.map((deck) => (
                <div key={deck.slug} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => navigate(`/projects/${project.slug}/presentations/${deck.slug}/edit`)}
                      className="text-left accu-text-body-md font-bold hover:underline truncate"
                      style={{ color: 'var(--accu-black)' }}
                    >
                      {deck.title}
                    </button>
                    <p className="accu-text-body-sm" style={{ color: 'var(--accu-gray-5)' }}>
                      {plural(deck.slideCount, 'slide', 'slides')}
                      {deck.updatedAt ? ` · Updated ${formatDate(deck.updatedAt)}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {deck.intent ? <Tag variant="darkBlue">{deck.intent}</Tag> : null}
                    {deck.status === 'ready' ? <Tag variant="blue">Ready</Tag> : <Tag variant="gray">Draft</Tag>}
                    <Button
                      size="sm"
                      iconLeft={<Play size={14} />}
                      onClick={() => navigate(`/present/${project.slug}/${deck.slug}`)}
                    >
                      Present
                    </Button>
                  </div>
                </div>
              ))}
            </Card.Body>
          </Card>
        )}
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {deliverableCards.map((card) => (
          <Card key={card.key} interactive padding="lg" onClick={() => navigate(card.to)} role="link" aria-label={card.label}>
            <div className="flex items-center gap-4">
              <div
                className="flex items-center justify-center shrink-0 rounded-lg"
                style={{ width: '44px', height: '44px', background: 'var(--accu-light-blue)', color: 'var(--accu-primary-blue)' }}
              >
                {card.icon}
              </div>
              <div>
                <div className="accu-text-display-sm font-bold" style={{ color: 'var(--accu-black)' }}>
                  {card.value ?? '—'}
                </div>
                <div className="accu-text-body-sm" style={{ color: 'var(--accu-gray-6)' }}>{card.label}</div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <p className="accu-text-body-sm" style={{ color: 'var(--accu-gray-5)' }}>
        {dataCounts
          ? `${plural(dataCounts.datasets, 'dataset', 'datasets')} · ${plural(dataCounts.savedQueries, 'saved query', 'saved queries')} + ${plural(dataCounts.pulls, 'reference pull', 'reference pulls')} · ${plural(dataCounts.charts, 'chart', 'charts')}`
          : 'Loading data summary…'}
        {' — '}
        <Link
          to={`/projects/${project.slug}/data`}
          className="font-medium hover:underline"
          style={{ color: 'var(--accu-primary-blue)' }}
        >
          open Data
        </Link>
      </p>
    </div>
  )
}
