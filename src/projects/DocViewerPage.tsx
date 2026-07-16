import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Announcement } from '../components/Announcement'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Tag } from '../components/Tag'
import { readProjectJson } from '../data-workbench/lib/projectFiles'
import {
  docSlugFromFile,
  projectFileUrl,
  type ManifestDoc,
} from '../data-workbench/lib/projectManifest'
import { docTitle, readDocsArray } from './DocsListPage'
import { useProjectContext } from './ProjectContext'

const KIND_LABEL: Record<string, string> = {
  brief: 'Brief',
  story: 'Story',
  findings: 'Findings',
  plan: 'Plan',
  snapshot: 'Snapshot',
  note: 'Note',
}

/** Markdown element → DS-token styling. Prose renders inside a max-width container. */
export const MD_COMPONENTS: Components = {
  h1: ({ children }) => (
    <h1 className="accu-text-display-md font-bold mt-8 mb-4 first:mt-0" style={{ color: 'var(--accu-black)' }}>
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="accu-text-display-sm font-bold mt-7 mb-3" style={{ color: 'var(--accu-black)' }}>
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="accu-text-body-lg font-bold mt-6 mb-2" style={{ color: 'var(--accu-black)' }}>
      {children}
    </h3>
  ),
  h4: ({ children }) => (
    <h4 className="accu-text-body-md font-bold mt-5 mb-2" style={{ color: 'var(--accu-black)' }}>
      {children}
    </h4>
  ),
  p: ({ children }) => (
    <p className="accu-text-body-md my-3 leading-relaxed" style={{ color: 'var(--accu-gray-6)' }}>
      {children}
    </p>
  ),
  ul: ({ children }) => <ul className="my-3 ml-5 list-disc space-y-1.5">{children}</ul>,
  ol: ({ children }) => <ol className="my-3 ml-5 list-decimal space-y-1.5">{children}</ol>,
  li: ({ children }) => (
    <li className="accu-text-body-md leading-relaxed" style={{ color: 'var(--accu-gray-6)' }}>
      {children}
    </li>
  ),
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noreferrer" className="text-[var(--accu-primary-blue)] hover:underline">
      {children}
    </a>
  ),
  strong: ({ children }) => (
    <strong className="font-bold" style={{ color: 'var(--accu-black)' }}>
      {children}
    </strong>
  ),
  blockquote: ({ children }) => (
    <blockquote
      className="my-4 border-l-2 border-[var(--accu-gray-3)] pl-4 accu-text-body-md italic"
      style={{ color: 'var(--accu-gray-5)' }}
    >
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-6 border-t border-[var(--accu-gray-2)]" />,
  pre: ({ children }) => (
    <pre className="my-4 overflow-x-auto rounded bg-[var(--accu-gray-1)] p-3 font-mono accu-text-body-sm">
      {children}
    </pre>
  ),
  code: ({ children }) => (
    <code
      className="rounded bg-[var(--accu-gray-1)] px-1 py-0.5 font-mono"
      style={{ color: 'var(--accu-black)', fontSize: '0.875em' }}
    >
      {children}
    </code>
  ),
  table: ({ children }) => (
    <div className="my-4 overflow-x-auto">
      <table className="w-full border-collapse border border-[var(--accu-gray-2)]">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-[var(--accu-gray-1)]">{children}</thead>,
  th: ({ children }) => (
    <th
      className="border border-[var(--accu-gray-2)] px-3 py-2 text-left accu-text-body-sm font-bold"
      style={{ color: 'var(--accu-black)' }}
    >
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td
      className="border border-[var(--accu-gray-2)] px-3 py-2 align-top accu-text-body-sm"
      style={{ color: 'var(--accu-gray-6)' }}
    >
      {children}
    </td>
  ),
}

export default function DocViewerPage() {
  const navigate = useNavigate()
  const { project } = useProjectContext()
  const { docSlug = '' } = useParams()

  const [doc, setDoc] = useState<ManifestDoc | null>(null)
  const [body, setBody] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Live-read: resolve :docSlug against project.json docs[], then fetch the
  // markdown itself from disk via /project-files (cache-busted, disk wins).
  useEffect(() => {
    let cancelled = false
    void (async () => {
      setLoading(true)
      setError(null)
      setDoc(null)
      setBody('')
      try {
        const manifest = await readProjectJson(project.slug)
        const entry = readDocsArray(manifest).find((d) => docSlugFromFile(d.file) === docSlug) ?? null
        if (cancelled) return
        setDoc(entry)
        if (entry) {
          const res = await fetch(`${projectFileUrl(project.slug, entry.file)}?t=${Date.now()}`, {
            cache: 'no-store',
          })
          if (!res.ok) throw new Error(`HTTP ${res.status} for ${entry.file}`)
          const text = await res.text()
          if (!cancelled) setBody(text)
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [project.slug, docSlug])

  const backToList = () => navigate(`/projects/${project.slug}/documents`)

  if (loading) {
    return (
      <div className="mx-auto max-w-[1000px] px-10 py-8">
        <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>Loading doc…</p>
      </div>
    )
  }

  if (!doc || error) {
    return (
      <div className="mx-auto max-w-[1000px] px-10 py-10 space-y-4">
        <Announcement
          variant="error"
          title="Document not found"
          message={
            error
              ? `Could not load document: ${error}`
              : `No document matches “${docSlug}” in this project's project.json docs[].`
          }
        />
        <Button variant="outline" onClick={backToList}>Back to Documents</Button>
      </div>
    )
  }

  const title = docTitle(doc)

  return (
    <div className="mx-auto max-w-[1000px] px-10 py-8 space-y-5">
      {/* Breadcrumb / back */}
      <Breadcrumbs
        items={[
          { label: 'Projects', onClick: () => navigate('/projects') },
          { label: project.name, onClick: () => navigate(`/projects/${project.slug}`) },
          { label: 'Documents', onClick: backToList },
          { label: title, active: true },
        ]}
      />

      {/* Title row */}
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="accu-text-display-sm font-bold" style={{ color: 'var(--accu-black)' }}>{title}</h1>
        <Tag variant="darkBlue">{KIND_LABEL[doc.kind] ?? doc.kind}</Tag>
      </div>

      <p className="accu-text-body-sm" style={{ color: 'var(--accu-gray-4)' }}>
        Source: <span className="font-mono">projects/{project.slug}/{doc.file}</span> · disk is the source of truth
      </p>

      {/* Prose */}
      <Card>
        <Card.Body className="py-6">
          <article className="max-w-[760px]">
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={MD_COMPONENTS}>
              {body}
            </ReactMarkdown>
          </article>
        </Card.Body>
      </Card>

      <Button variant="outline" onClick={backToList}>Back to Documents</Button>
    </div>
  )
}
