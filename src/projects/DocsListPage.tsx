import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card } from '../components/Card'
import { Table } from '../components/Table'
import { type TableColumn } from '../components/Table/Table.types'
import { readProjectJson } from '../data-workbench/lib/projectFiles'
import { docSlugFromFile, type ManifestDoc } from '../data-workbench/lib/projectManifest'
import { useProjectContext } from './ProjectContext'

const KIND_ORDER = ['brief', 'story', 'findings', 'plan', 'snapshot', 'note']

const KIND_LABEL: Record<string, string> = {
  brief: 'Briefs',
  story: 'Stories',
  findings: 'Findings',
  plan: 'Plans',
  snapshot: 'Snapshots',
  note: 'Notes',
}

/** Section heading for a doc kind — mapped label for the known kinds, else the raw kind. */
function kindLabel(kind: string): string {
  return KIND_LABEL[kind] ?? kind.charAt(0).toUpperCase() + kind.slice(1)
}

/** Display title for a manifest doc — explicit title, else the filename. */
export function docTitle(doc: ManifestDoc): string {
  return doc.title ?? doc.file.split('/').pop() ?? doc.file
}

/** Defensively read the docs[] array from a raw project.json object. */
export function readDocsArray(manifest: Record<string, unknown>): ManifestDoc[] {
  const raw = manifest.docs
  if (!Array.isArray(raw)) return []
  return raw
    .filter((d): d is Record<string, unknown> => Boolean(d) && typeof d === 'object')
    .filter((d) => typeof d.file === 'string' && typeof d.kind === 'string')
    .map((d) => ({
      file: d.file as string,
      title: typeof d.title === 'string' ? d.title : undefined,
      kind: d.kind as string,
    }))
}

export default function DocsListPage() {
  const navigate = useNavigate()
  const { project } = useProjectContext()
  const slug = project.slug

  const [docs, setDocs] = useState<ManifestDoc[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const manifest = await readProjectJson(slug)
      setDocs(readDocsArray(manifest))
    } catch {
      // project.json missing / unreadable (e.g. the Scratch project) — empty list, no crash.
      setDocs([])
    } finally {
      setLoading(false)
    }
  }, [slug])

  useEffect(() => {
    void load()
  }, [load])

  const grouped = useMemo(() => {
    const kinds = [...new Set(docs.map((d) => d.kind))]
    const rank = (k: string) => {
      const i = KIND_ORDER.indexOf(k)
      return i === -1 ? KIND_ORDER.length : i
    }
    kinds.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
    return kinds.map((kind) => ({ kind, rows: docs.filter((d) => d.kind === kind) }))
  }, [docs])

  const openDoc = (doc: ManifestDoc) =>
    navigate(`/projects/${slug}/documents/${docSlugFromFile(doc.file)}`)

  const columns = useMemo<TableColumn<ManifestDoc>[]>(
    () => [
      {
        key: 'title',
        header: 'Document',
        width: '52%',
        render: (_value, row) => (
          <span className="font-medium" style={{ color: 'var(--accu-black)' }}>{docTitle(row)}</span>
        ),
      },
      {
        key: 'file',
        header: 'File',
        width: '48%',
        render: (value) => (
          <span className="font-mono accu-text-body-sm" style={{ color: 'var(--accu-gray-5)' }}>
            {String(value ?? '')}
          </span>
        ),
      },
    ],
    [],
  )

  return (
    <div className="mx-auto max-w-[1100px] px-10 py-8 space-y-6">
      <div>
        <h1 className="accu-text-display-sm font-bold" style={{ color: 'var(--accu-black)' }}>Documents</h1>
        <p className="mt-1 accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>
          Markdown briefs, stories, and findings read live from <span className="font-mono">project.json</span>{' '}
          docs. Disk is the source of truth.
        </p>
      </div>

      {loading && docs.length === 0 ? (
        <Card>
          <Card.Body>
            <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>Loading documents…</p>
          </Card.Body>
        </Card>
      ) : docs.length === 0 ? (
        <Card>
          <Card.Body className="py-10 text-center">
            <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>
              No documents yet for this project.
            </p>
            <p className="mt-1 accu-text-body-sm" style={{ color: 'var(--accu-gray-5)' }}>
              Add markdown files under <span className="font-mono">projects/{slug}/</span> and list them in{' '}
              <span className="font-mono">project.json</span> <span className="font-mono">docs[]</span>.
            </p>
          </Card.Body>
        </Card>
      ) : (
        <div className="space-y-8">
          {grouped.map((group) => (
            <section key={group.kind} className="space-y-3">
              <h2 className="accu-text-body-lg font-bold" style={{ color: 'var(--accu-black)' }}>
                {kindLabel(group.kind)}
              </h2>
              <Table columns={columns} data={group.rows} bordered onRowClick={openDoc} />
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
