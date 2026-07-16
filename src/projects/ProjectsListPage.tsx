import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Table } from '../components/Table'
import { Tag } from '../components/Tag'
import { type TableColumn } from '../components/Table/Table.types'
import { useCustomers } from '../data-workbench/hooks/useCustomers'
import { useFeatures } from '../data-workbench/hooks/useFeatures'
import { useProjects } from '../data-workbench/hooks/useProjects'
import type { WbProject } from '../data-workbench/lib/types'
import { ProjectsFacetNav } from './ProjectsFacetNav'

const KIND_LABEL: Record<string, string> = {
  customer: 'Customer',
  feature: 'Feature',
  mixed: 'Mixed',
  scratch: 'Scratch',
}

export default function ProjectsListPage() {
  const navigate = useNavigate()
  const { projects, loading, error, refresh } = useProjects()
  const { customers } = useCustomers()
  const { features } = useFeatures()

  const customerName = useMemo(() => new Map(customers.map((c) => [c.id, c.name])), [customers])
  const featureName = useMemo(() => new Map(features.map((f) => [f.id, f.name])), [features])

  // The Scratch project is a workbench catch-all, not a PM deliverable surface —
  // keep it out of the list (it stays reachable by URL).
  const activeProjects = useMemo(
    () => projects.filter((p) => p.status === 'active' && p.kind !== 'scratch'),
    [projects],
  )

  const columns = useMemo<TableColumn<WbProject>[]>(
    () => [
      { key: 'name', header: 'Name', width: '30%' },
      {
        key: 'kind',
        header: 'Kind',
        width: '16%',
        render: (value) => {
          const kind = typeof value === 'string' ? value : 'customer'
          return <Tag variant={kind === 'scratch' ? 'gray' : 'darkBlue'}>{KIND_LABEL[kind] ?? kind}</Tag>
        },
      },
      {
        key: 'customer_id',
        header: 'Customer / Feature',
        width: '30%',
        render: (_value, row) => {
          const parts = [
            row.customer_id ? customerName.get(row.customer_id) : null,
            row.feature_id ? featureName.get(row.feature_id) : null,
          ].filter(Boolean)
          return (
            <span style={{ color: 'var(--accu-gray-5)' }}>
              {parts.length > 0 ? parts.join(' · ') : '—'}
            </span>
          )
        },
      },
      {
        key: 'updated_at',
        header: 'Updated',
        width: '16%',
        render: (value) => {
          if (typeof value !== 'string' || value.length === 0) return ''
          return new Intl.DateTimeFormat('en-US', { month: 'numeric', day: 'numeric', year: 'numeric' }).format(new Date(value))
        },
      },
    ],
    [customerName, featureName],
  )

  const stateMessage = useMemo(() => {
    if (loading && projects.length === 0) return 'Loading projects…'
    if (error) return `Could not load projects: ${error}`
    if (activeProjects.length === 0) return 'No projects yet. Projects are set up by the agent — see the scaffold-project skill.'
    return null
  }, [activeProjects.length, error, loading, projects.length])

  return (
    <div className="mx-auto max-w-[1100px] px-10 py-10 space-y-6">
      <div>
        <h1 className="accu-text-display-sm font-bold" style={{ color: 'var(--accu-black)' }}>Projects</h1>
        <p className="mt-1 accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>
          Pick a project to organize its data, documents, and presentations.
        </p>
      </div>

      <ProjectsFacetNav active="projects" />

      {stateMessage ? (
        <Card>
          <Card.Body>
            <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>{stateMessage}</p>
          </Card.Body>
          {error ? (
            <Card.Footer divider align="right">
              <Button variant="outline" onClick={() => void refresh()}>Retry</Button>
            </Card.Footer>
          ) : null}
        </Card>
      ) : null}

      {activeProjects.length > 0 ? (
        <Table columns={columns} data={activeProjects} onRowClick={(p) => navigate(`/projects/${p.slug}`)} />
      ) : null}
    </div>
  )
}
