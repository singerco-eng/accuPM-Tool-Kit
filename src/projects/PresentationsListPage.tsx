import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Play, Presentation, Trash2 } from 'lucide-react'
import { Announcement } from '../components/Announcement'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Modal } from '../components/Modal'
import { Tag } from '../components/Tag'
import { usePresentations, type PresentationEntry } from '../data-workbench/hooks/usePresentations'
import { useProjectContext } from './ProjectContext'

function formatDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

export default function PresentationsListPage() {
  const navigate = useNavigate()
  const { project } = useProjectContext()
  const { presentations, loading, error, deletePresentation } = usePresentations({
    projectSlug: project.slug,
  })

  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<PresentationEntry | null>(null)

  const openBuilder = (deck: PresentationEntry) =>
    navigate(`/projects/${project.slug}/presentations/${deck.slug}/edit`)
  const openViewer = (deck: PresentationEntry) => navigate(`/present/${project.slug}/${deck.slug}`)

  const handleDelete = async () => {
    if (!confirmDelete) return
    setBusy(true)
    setActionError(null)
    try {
      await deletePresentation(confirmDelete.id)
      setConfirmDelete(null)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-[1100px] px-10 py-8 space-y-6">
      <div>
        <h1 className="accu-text-display-sm font-bold" style={{ color: 'var(--accu-black)' }}>
          Presentations
        </h1>
        <p className="mt-1 accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>
          This project's slide decks. Ask Claude to draft a new one — it will ask who it's for and
          what it should accomplish.
        </p>
      </div>

      {error ? <Announcement variant="error" title="Could not load presentations" message={error} /> : null}
      {actionError ? (
        <Announcement variant="error" title="Something went wrong" message={actionError} onDismiss={() => setActionError(null)} />
      ) : null}

      {loading && presentations.length === 0 ? (
        <Card>
          <Card.Body>
            <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>Loading presentations…</p>
          </Card.Body>
        </Card>
      ) : presentations.length === 0 ? (
        <Card>
          <Card.Body className="py-12 text-center">
            <Presentation className="mx-auto mb-3 h-10 w-10" style={{ color: 'var(--accu-gray-4)' }} />
            <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>
              No decks yet — ask Claude to draft one. It will ask who it's for and what it should
              accomplish.
            </p>
          </Card.Body>
        </Card>
      ) : (
        <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))' }}>
          {presentations.map((deck) => {
            const slideCount = Array.isArray(deck.deck) ? deck.deck.length : 0
            return (
              <Card key={deck.id} variant="default" className="flex flex-col">
                <Card.Body className="flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => openBuilder(deck)}
                      className="text-left accu-text-body-lg font-bold hover:underline"
                      style={{ color: 'var(--accu-black)' }}
                    >
                      {deck.title}
                    </button>
                    {deck.status === 'ready' ? (
                      <Tag variant="blue">Ready</Tag>
                    ) : (
                      <Tag variant="gray">Draft</Tag>
                    )}
                  </div>
                  <p className="mt-2 accu-text-body-sm" style={{ color: 'var(--accu-gray-5)' }}>
                    {slideCount} {slideCount === 1 ? 'slide' : 'slides'} · Updated {formatDate(deck.updated_at)}
                  </p>
                  {deck.intent || deck.audience ? (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {deck.intent ? <Tag variant="darkBlue">{deck.intent}</Tag> : null}
                      {deck.audience ? <Tag variant="gray">for {deck.audience}</Tag> : null}
                    </div>
                  ) : null}
                </Card.Body>
                <Card.Footer align="between">
                  <Button
                    variant="text"
                    size="sm"
                    iconLeft={<Trash2 size={15} />}
                    onClick={() => setConfirmDelete(deck)}
                  >
                    Delete
                  </Button>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => openBuilder(deck)}>
                      Edit
                    </Button>
                    <Button size="sm" iconLeft={<Play size={14} />} onClick={() => openViewer(deck)}>
                      Present
                    </Button>
                  </div>
                </Card.Footer>
              </Card>
            )
          })}
        </div>
      )}

      {/* Delete confirmation */}
      <Modal
        open={confirmDelete !== null}
        onClose={() => setConfirmDelete(null)}
        title="Delete presentation"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmDelete(null)} disabled={busy}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => void handleDelete()} disabled={busy}>
              {busy ? 'Deleting…' : 'Delete'}
            </Button>
          </>
        }
      >
        <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>
          Delete “{confirmDelete?.title}”? This can’t be undone.
        </p>
      </Modal>
    </div>
  )
}
