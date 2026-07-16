import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Announcement } from '../components/Announcement'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { DetailsNavigation } from '../components/DetailsNavigation'
import { Table } from '../components/Table'
import { Tag } from '../components/Tag'
import { type TableColumn } from '../components/Table/Table.types'
import { useCustomerLocations } from '../data-workbench/hooks/useCustomerLocations'
import { useCustomers } from '../data-workbench/hooks/useCustomers'
import { useProjects } from '../data-workbench/hooks/useProjects'
import { docSlugFromFile, type ProjectManifest } from '../data-workbench/lib/projectManifest'
import type { WbCustomerLocation, WbProject } from '../data-workbench/lib/types'

type CustomerTab = 'overview' | 'locations' | 'datasets' | 'projects' | 'docs'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'locations', label: 'Locations' },
  { id: 'datasets', label: 'Datasets' },
  { id: 'projects', label: 'Projects' },
  { id: 'docs', label: 'Docs' },
]

export default function CustomerShell() {
  const navigate = useNavigate()
  const { customerSlug = '' } = useParams()
  const { customers, loading, error, getBySlug } = useCustomers()
  const { projects, manifestBySlug } = useProjects()

  const customer = getBySlug(customerSlug)
  const [tab, setTab] = useState<CustomerTab>('overview')

  const { locations } = useCustomerLocations(customer?.slug ?? null)

  // customer_id carries the customer SLUG (manifest customer.slug).
  const customerProjects = useMemo(
    () => projects.filter((p) => p.customer_id === customer?.slug && p.status === 'active'),
    [projects, customer?.slug],
  )

  if (loading && customers.length === 0) {
    return (
      <div className="mx-auto max-w-[1100px] px-10 py-10">
        <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>Loading customer…</p>
      </div>
    )
  }

  if (!customer) {
    return (
      <div className="mx-auto max-w-[960px] px-10 py-10 space-y-4">
        <Announcement
          variant="error"
          title="Customer not found"
          message={error ? `Could not load customers: ${error}` : `No customer matches “${customerSlug}”.`}
        />
        <Button variant="outline" onClick={() => navigate('/projects/customers')}>Back to Customers</Button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[1100px] px-10 py-10 space-y-6">
      <div>
        <button
          type="button"
          className="accu-text-body-sm text-[var(--accu-primary-blue)] hover:underline"
          onClick={() => navigate('/projects/customers')}
        >
          ← Customers
        </button>
        <div className="mt-2 flex items-center gap-3">
          <h1 className="accu-text-display-sm font-bold" style={{ color: 'var(--accu-black)' }}>{customer.name}</h1>
          {customer.acculynx_account_number ? (
            <Tag variant="darkBlue">#{customer.acculynx_account_number}</Tag>
          ) : null}
          {customer.status === 'archived' ? <Tag variant="gray">Archived</Tag> : null}
        </div>
      </div>

      <DetailsNavigation items={TABS} activeId={tab} onChange={(id) => setTab(id as CustomerTab)} />

      {tab === 'overview' ? (
        <OverviewPanel customer={customer} locations={locations} projects={customerProjects} />
      ) : null}
      {tab === 'locations' ? <LocationsPanel locations={locations} /> : null}
      {tab === 'datasets' ? (
        <DatasetsPanel projects={customerProjects} manifestBySlug={manifestBySlug} />
      ) : null}
      {tab === 'projects' ? <ProjectsPanel projects={customerProjects} /> : null}
      {tab === 'docs' ? <DocsPanel projects={customerProjects} manifestBySlug={manifestBySlug} /> : null}
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <Card padding="lg">
      <div className="accu-text-display-sm font-bold" style={{ color: 'var(--accu-black)' }}>{value}</div>
      <div className="mt-1 accu-text-body-sm" style={{ color: 'var(--accu-gray-6)' }}>{label}</div>
    </Card>
  )
}

function OverviewPanel({
  customer,
  locations,
  projects,
}: {
  customer: { notes: string | null }
  locations: WbCustomerLocation[]
  projects: WbProject[]
}) {
  const inScope = locations.filter((l) => l.in_scope).length
  const profiled = locations.filter((l) => l.profiled).length
  return (
    <div className="space-y-6">
      <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>
        {customer.notes ||
          `${locations.length} location${locations.length === 1 ? '' : 's'} on record — ${inScope} in-scope, ${profiled} profiled — across ${projects.length} active project${projects.length === 1 ? '' : 's'}.`}
      </p>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="Locations" value={locations.length} />
        <StatCard label="In-scope" value={inScope} />
        <StatCard label="Profiled" value={profiled} />
        <StatCard label="Projects" value={projects.length} />
      </div>
    </div>
  )
}

function LocationsPanel({ locations }: { locations: WbCustomerLocation[] }) {
  const columns = useMemo<TableColumn<WbCustomerLocation>[]>(
    () => [
      { key: 'name', header: 'Location', width: '34%' },
      {
        key: 'flags',
        header: 'Scope',
        width: '30%',
        render: (_value, row) => (
          <span className="inline-flex flex-wrap gap-1">
            {row.in_scope ? <Tag variant="darkBlue">In scope</Tag> : null}
            {row.profiled ? <Tag variant="blue">Profiled</Tag> : null}
            {row.flagged ? <Tag variant="gray">Flagged</Tag> : null}
            {!row.in_scope && !row.profiled && !row.flagged ? (
              <span style={{ color: 'var(--accu-gray-4)' }}>—</span>
            ) : null}
          </span>
        ),
      },
      {
        key: 'note',
        header: 'Note',
        width: '36%',
        render: (value) => (
          <span style={{ color: 'var(--accu-gray-5)' }}>{typeof value === 'string' && value ? value : '—'}</span>
        ),
      },
    ],
    [],
  )

  if (locations.length === 0) {
    return <EmptyCard message="No locations recorded for this customer." />
  }
  return <Table columns={columns} data={locations} />
}

/** One manifest dataset attributed to its project (rollup row). */
interface DatasetRow {
  display_name: string
  table_name: string
  project_name: string
}

function DatasetsPanel({
  projects,
  manifestBySlug,
}: {
  projects: WbProject[]
  manifestBySlug: Map<string, ProjectManifest>
}) {
  const datasets = useMemo<DatasetRow[]>(
    () =>
      projects
        .flatMap((p) =>
          (manifestBySlug.get(p.slug)?.datasets ?? []).map((d) => ({
            display_name: d.displayName,
            table_name: d.tableName,
            project_name: p.name,
          })),
        )
        .sort((a, b) => a.table_name.localeCompare(b.table_name)),
    [projects, manifestBySlug],
  )

  const columns = useMemo<TableColumn<DatasetRow>[]>(
    () => [
      {
        key: 'display_name',
        header: 'Dataset',
        width: '46%',
        render: (_value, row) => (
          <span style={{ color: 'var(--accu-black)' }}>{row.display_name || row.table_name}</span>
        ),
      },
      {
        key: 'table_name',
        header: 'Table',
        width: '32%',
        render: (value) => (
          <span className="font-mono" style={{ color: 'var(--accu-gray-5)' }}>{String(value ?? '')}</span>
        ),
      },
      {
        key: 'project_name',
        header: 'Project',
        width: '22%',
        render: (value) => <span style={{ color: 'var(--accu-gray-5)' }}>{String(value ?? '')}</span>,
      },
    ],
    [],
  )

  if (datasets.length === 0) return <EmptyCard message="No datasets attached to this customer's projects yet." />
  return <Table columns={columns} data={datasets} />
}

function ProjectsPanel({ projects }: { projects: WbProject[] }) {
  const navigate = useNavigate()
  const columns = useMemo<TableColumn<WbProject>[]>(
    () => [
      { key: 'name', header: 'Project', width: '50%' },
      {
        key: 'kind',
        header: 'Kind',
        width: '25%',
        render: (value) => <Tag variant="darkBlue">{String(value ?? '')}</Tag>,
      },
      {
        key: 'narrative',
        header: '',
        width: '25%',
        render: () => <span className="text-[var(--accu-primary-blue)]">Open →</span>,
      },
    ],
    [],
  )
  if (projects.length === 0) return <EmptyCard message="No active projects for this customer." />
  return <Table columns={columns} data={projects} onRowClick={(p) => navigate(`/projects/${p.slug}`)} />
}

/** One manifest doc attributed to its project (rollup row, links to the viewer). */
interface DocRow {
  title: string
  kind: string
  project_slug: string
  project_name: string
  doc_slug: string
}

function DocsPanel({
  projects,
  manifestBySlug,
}: {
  projects: WbProject[]
  manifestBySlug: Map<string, ProjectManifest>
}) {
  const navigate = useNavigate()

  const docs = useMemo<DocRow[]>(
    () =>
      projects
        .flatMap((p) =>
          (manifestBySlug.get(p.slug)?.docs ?? []).map((d) => ({
            title: d.title ?? d.file.split('/').pop() ?? d.file,
            kind: d.kind,
            project_slug: p.slug,
            project_name: p.name,
            doc_slug: docSlugFromFile(d.file),
          })),
        )
        .sort((a, b) => a.title.localeCompare(b.title)),
    [projects, manifestBySlug],
  )

  const columns = useMemo<TableColumn<DocRow>[]>(
    () => [
      {
        key: 'title',
        header: 'Document',
        width: '44%',
        render: (_value, row) => <span style={{ color: 'var(--accu-black)' }}>{row.title}</span>,
      },
      {
        key: 'kind',
        header: 'Kind',
        width: '20%',
        render: (value) => <Tag variant="gray">{String(value ?? '')}</Tag>,
      },
      {
        key: 'project_name',
        header: 'Project',
        width: '36%',
        render: (value) => <span style={{ color: 'var(--accu-gray-5)' }}>{String(value ?? '—')}</span>,
      },
    ],
    [],
  )

  if (docs.length === 0) return <EmptyCard message="No docs across this customer's projects yet." />
  return (
    <Table
      columns={columns}
      data={docs}
      onRowClick={(d) => navigate(`/projects/${d.project_slug}/documents/${d.doc_slug}`)}
    />
  )
}

function EmptyCard({ message }: { message: string }) {
  return (
    <Card>
      <Card.Body>
        <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>{message}</p>
      </Card.Body>
    </Card>
  )
}
