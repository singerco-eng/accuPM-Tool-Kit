import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Announcement } from '../components/Announcement'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { TextInput } from '../components/TextInput'
import {
  projectFileUrl,
  readProjectJson,
  upsertContextItem,
  writeProjectFile,
} from '../data-workbench/lib/projectFiles'
import type { ManifestContextItem } from '../data-workbench/lib/projectManifest'
import { slugify, uniqueSlug } from './presentationDeck'
import { MD_COMPONENTS } from './DocViewerPage'
import { useProjectContext } from './ProjectContext'

type Notice = { variant: 'info' | 'success' | 'warning' | 'error'; title: string; message?: string }

/** Read context[] defensively for locating the item being edited. */
function readContextArray(manifest: Record<string, unknown>): ManifestContextItem[] {
  const raw = manifest.context
  if (!Array.isArray(raw)) return []
  return raw.filter(
    (c): c is ManifestContextItem =>
      Boolean(c) && typeof c === 'object' && typeof (c as { file?: unknown }).file === 'string',
  )
}

export default function ContextEditorPage() {
  const navigate = useNavigate()
  const { project } = useProjectContext()
  const slug = project.slug
  const { itemSlug } = useParams()
  const isEditing = Boolean(itemSlug)

  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [loading, setLoading] = useState(isEditing)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)
  // For a NEW note, the base slugs already taken by existing note files
  // (context/<slug>.md) so a duplicate title doesn't clobber a prior note.
  const [takenSlugs, setTakenSlugs] = useState<string[]>([])
  // When editing, the note's original addedAt — preserved on save so editing
  // doesn't reset the "Added <date>" shown in the list to today.
  const [originalAddedAt, setOriginalAddedAt] = useState<string | undefined>(undefined)

  const backToList = () => navigate(`/projects/${slug}/context`)

  // When editing, load the existing note's title (from project.json) + body (live-read).
  useEffect(() => {
    if (!itemSlug) return
    let cancelled = false
    const file = `context/${itemSlug}.md`
    void (async () => {
      setLoading(true)
      try {
        const [manifest, res] = await Promise.all([
          readProjectJson(slug).catch(() => ({}) as Record<string, unknown>),
          fetch(`${projectFileUrl(slug, file)}?t=${Date.now()}`, { cache: 'no-store' }),
        ])
        if (cancelled) return
        const entry = readContextArray(manifest).find((c) => c.file === file)
        setTitle(entry?.title ?? itemSlug)
        setOriginalAddedAt(entry?.addedAt)
        setBody(res.ok ? await res.text() : '')
        if (!res.ok) {
          setNotice({
            variant: 'warning',
            title: 'Note file not found on disk',
            message: `Starting from an empty body for “${file}”.`,
          })
        }
      } catch (err) {
        if (!cancelled) {
          setNotice({
            variant: 'error',
            title: 'Could not load note',
            message: err instanceof Error ? err.message : String(err),
          })
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [itemSlug, slug])

  // For a new note, load the slugs already used by existing note files so we can
  // disambiguate a duplicate title instead of overwriting an existing note.
  useEffect(() => {
    if (itemSlug) return
    let cancelled = false
    void (async () => {
      const manifest = await readProjectJson(slug).catch(() => ({}) as Record<string, unknown>)
      if (cancelled) return
      const slugs = readContextArray(manifest)
        .map((c) => /^context\/([^/]+)\.md$/.exec(c.file)?.[1])
        .filter((s): s is string => Boolean(s))
      setTakenSlugs(slugs)
    })()
    return () => {
      cancelled = true
    }
  }, [itemSlug, slug])

  // Editing keeps the original file (avoids orphaning when the title changes);
  // a new note derives its filename from the title, disambiguated against
  // existing notes so identical titles produce context/<slug>-2.md, not a clobber.
  const targetFile = useMemo(
    () =>
      itemSlug
        ? `context/${itemSlug}.md`
        : `context/${uniqueSlug(slugify(title || 'note'), takenSlugs)}.md`,
    [itemSlug, title, takenSlugs],
  )

  const canSave = title.trim().length > 0 && !saving && !loading

  const handleSave = async () => {
    if (!canSave) return
    setSaving(true)
    setNotice(null)
    try {
      await writeProjectFile(slug, targetFile, body)
      await upsertContextItem(slug, {
        file: targetFile,
        title: title.trim(),
        kind: 'note',
        addedAt: originalAddedAt ?? new Date().toISOString().slice(0, 10),
      })
      backToList()
    } catch (err) {
      setNotice({
        variant: 'error',
        title: 'Save failed',
        message: `${err instanceof Error ? err.message : String(err)} — writes require “npm run dev”.`,
      })
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-[1200px] px-10 py-8 space-y-5">
      <Breadcrumbs
        items={[
          { label: 'Projects', onClick: () => navigate('/projects') },
          { label: project.name, onClick: () => navigate(`/projects/${slug}`) },
          { label: 'Context', onClick: backToList },
          { label: isEditing ? 'Edit note' : 'New note', active: true },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="accu-text-display-sm font-bold" style={{ color: 'var(--accu-black)' }}>
          {isEditing ? 'Edit note' : 'New note'}
        </h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={backToList} disabled={saving}>Cancel</Button>
          <Button onClick={() => void handleSave()} disabled={!canSave}>
            {saving ? 'Saving…' : 'Save note'}
          </Button>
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

      {loading ? (
        <Card>
          <Card.Body>
            <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>Loading note…</p>
          </Card.Body>
        </Card>
      ) : (
        <>
          <div className="max-w-[760px]">
            <TextInput label="Title" value={title} onChange={(e) => setTitle(e.currentTarget.value)} />
            <p className="mt-1 accu-text-body-sm" style={{ color: 'var(--accu-gray-4)' }}>
              Saves to <span className="font-mono">{targetFile}</span>
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <Card.Body className="py-4 space-y-2">
                <p className="accu-text-body-sm font-bold" style={{ color: 'var(--accu-gray-6)' }}>Markdown</p>
                <TextInput
                  multiline
                  rows={20}
                  placeholder="Write project context in Markdown…"
                  value={body}
                  onChange={(e) => setBody(e.currentTarget.value)}
                />
              </Card.Body>
            </Card>
            <Card>
              <Card.Body className="py-4 space-y-2">
                <p className="accu-text-body-sm font-bold" style={{ color: 'var(--accu-gray-6)' }}>Preview</p>
                <article className="max-w-none">
                  {body.trim() ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={MD_COMPONENTS}>
                      {body}
                    </ReactMarkdown>
                  ) : (
                    <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-4)' }}>
                      Nothing to preview yet.
                    </p>
                  )}
                </article>
              </Card.Body>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
