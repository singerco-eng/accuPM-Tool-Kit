import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FilePlus2, FileText, Paperclip, Pencil, Trash2, Upload } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Announcement } from '../components/Announcement'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Tag } from '../components/Tag'
import {
  deleteProjectFile,
  projectFileUrl,
  readProjectJson,
  removeContextItem,
  upsertContextItem,
  writeProjectFile,
} from '../data-workbench/lib/projectFiles'
import type { ManifestContextItem } from '../data-workbench/lib/projectManifest'
import { useProjectContext } from './ProjectContext'

/** Extensions the guarded write endpoint accepts under context/attachments/. */
const ALLOWED_ATTACHMENT_EXT = [
  '.md', '.txt', '.json', '.csv', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.pdf',
]

type Notice = { variant: 'info' | 'success' | 'warning' | 'error'; title: string; message?: string }

/** Defensively read the context[] array from a raw project.json object. */
function readContextArray(manifest: Record<string, unknown>): ManifestContextItem[] {
  const raw = manifest.context
  if (!Array.isArray(raw)) return []
  return raw
    .filter((c): c is Record<string, unknown> => Boolean(c) && typeof c === 'object')
    .filter((c) => typeof c.file === 'string' && typeof c.title === 'string')
    .map((c) => ({
      file: c.file as string,
      title: c.title as string,
      kind: c.kind === 'attachment' ? 'attachment' : 'note',
      addedAt: typeof c.addedAt === 'string' ? c.addedAt : undefined,
      note: typeof c.note === 'string' ? c.note : undefined,
    }))
}

/** Derive the editor slug (route :itemSlug) from a note's on-disk file path. */
function noteSlugFromFile(file: string): string {
  return file.replace(/^context\//, '').replace(/\.md$/i, '')
}

function formatDate(iso?: string): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

export default function ContextListPage() {
  const navigate = useNavigate()
  const { project } = useProjectContext()
  const slug = project.slug

  const [items, setItems] = useState<ManifestContextItem[]>([])
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [busy, setBusy] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const manifest = await readProjectJson(slug)
      setItems(readContextArray(manifest))
    } catch {
      // project.json missing / unreadable — degrade to an empty list, no crash.
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [slug])

  useEffect(() => {
    void load()
  }, [load])

  const { notes, attachments } = useMemo(
    () => ({
      notes: items.filter((i) => i.kind === 'note'),
      attachments: items.filter((i) => i.kind === 'attachment'),
    }),
    [items],
  )

  const handleUploadClick = () => fileInputRef.current?.click()

  const handleFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // allow re-selecting the same file later
    if (!file) return

    const dot = file.name.lastIndexOf('.')
    const ext = dot >= 0 ? file.name.slice(dot).toLowerCase() : ''
    if (!ALLOWED_ATTACHMENT_EXT.includes(ext)) {
      setNotice({
        variant: 'warning',
        title: 'Unsupported file type',
        message: `“${file.name}” — allowed: ${ALLOWED_ATTACHMENT_EXT.join(' ')}`,
      })
      return
    }

    setBusy(true)
    setNotice(null)
    const relPath = `context/attachments/${file.name}`
    try {
      await writeProjectFile(slug, relPath, file)
      await upsertContextItem(slug, {
        file: relPath,
        title: file.name,
        kind: 'attachment',
        addedAt: new Date().toISOString().slice(0, 10),
      })
      setNotice({ variant: 'success', title: 'File uploaded', message: file.name })
      await load()
    } catch (err) {
      setNotice({
        variant: 'error',
        title: 'Upload failed',
        message: `${err instanceof Error ? err.message : String(err)} — writes require “npm run dev”.`,
      })
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async (item: ManifestContextItem) => {
    setBusy(true)
    setNotice(null)
    try {
      await deleteProjectFile(slug, item.file)
      await removeContextItem(slug, item.file)
      setNotice({ variant: 'success', title: 'Removed', message: item.title })
      await load()
    } catch (err) {
      setNotice({
        variant: 'error',
        title: 'Could not remove item',
        message: `${err instanceof Error ? err.message : String(err)} — writes require “npm run dev”.`,
      })
    } finally {
      setBusy(false)
    }
  }

  const isEmpty = !loading && items.length === 0

  return (
    <div className="mx-auto max-w-[1100px] px-10 py-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="accu-text-display-sm font-bold" style={{ color: 'var(--accu-black)' }}>Context</h1>
          <p className="mt-1 accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>
            Notes and files you give the project so the local agent reads them as orientation. Disk is the source of truth.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            iconLeft={<Upload size={16} />}
            onClick={handleUploadClick}
            disabled={busy}
          >
            Upload file
          </Button>
          <Button
            iconLeft={<FilePlus2 size={16} />}
            onClick={() => navigate(`/projects/${slug}/context/new`)}
            disabled={busy}
          >
            New note
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={handleFileChosen}
          />
        </div>
      </div>

      {notice ? (
        <Announcement
          variant={notice.variant}
          title={notice.title}
          message={notice.message}
          onDismiss={() => setNotice(null)}
        />
      ) : null}

      {loading && items.length === 0 ? (
        <Card>
          <Card.Body>
            <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>Loading context…</p>
          </Card.Body>
        </Card>
      ) : isEmpty ? (
        <Card>
          <Card.Body className="py-10 text-center">
            <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>
              No context yet for this project.
            </p>
            <p className="mt-1 accu-text-body-sm" style={{ color: 'var(--accu-gray-5)' }}>
              Add a note describing goals and constraints, or upload a reference file.
            </p>
          </Card.Body>
        </Card>
      ) : (
        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="accu-text-body-lg font-bold" style={{ color: 'var(--accu-black)' }}>Notes</h2>
            {notes.length === 0 ? (
              <p className="accu-text-body-sm" style={{ color: 'var(--accu-gray-5)' }}>No notes yet.</p>
            ) : (
              <div className="space-y-2">
                {notes.map((item) => (
                  <Card key={item.file}>
                    <Card.Body className="flex items-center justify-between gap-4 py-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText size={18} style={{ color: 'var(--accu-gray-5)' }} />
                        <div className="min-w-0">
                          <p className="font-medium truncate" style={{ color: 'var(--accu-black)' }}>{item.title}</p>
                          <p className="accu-text-body-sm" style={{ color: 'var(--accu-gray-4)' }}>
                            Added {formatDate(item.addedAt)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Tag variant="blue">Note</Tag>
                        <Button
                          variant="text"
                          size="sm"
                          iconLeft={<Pencil size={15} />}
                          onClick={() => navigate(`/projects/${slug}/context/${noteSlugFromFile(item.file)}/edit`)}
                          disabled={busy}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="text"
                          size="sm"
                          iconLeft={<Trash2 size={15} />}
                          onClick={() => void handleDelete(item)}
                          disabled={busy}
                        >
                          Delete
                        </Button>
                      </div>
                    </Card.Body>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="accu-text-body-lg font-bold" style={{ color: 'var(--accu-black)' }}>Attachments</h2>
            {attachments.length === 0 ? (
              <p className="accu-text-body-sm" style={{ color: 'var(--accu-gray-5)' }}>No attachments yet.</p>
            ) : (
              <div className="space-y-2">
                {attachments.map((item) => (
                  <Card key={item.file}>
                    <Card.Body className="flex items-center justify-between gap-4 py-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <Paperclip size={18} style={{ color: 'var(--accu-gray-5)' }} />
                        <div className="min-w-0">
                          <a
                            href={projectFileUrl(slug, item.file)}
                            target="_blank"
                            rel="noreferrer"
                            className="font-medium truncate hover:underline"
                            style={{ color: 'var(--accu-primary-blue)' }}
                          >
                            {item.title}
                          </a>
                          <p className="accu-text-body-sm" style={{ color: 'var(--accu-gray-4)' }}>
                            Added {formatDate(item.addedAt)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Tag variant="darkBlue">Attachment</Tag>
                        <Button
                          variant="text"
                          size="sm"
                          iconLeft={<Trash2 size={15} />}
                          onClick={() => void handleDelete(item)}
                          disabled={busy}
                        >
                          Delete
                        </Button>
                      </div>
                    </Card.Body>
                  </Card>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
