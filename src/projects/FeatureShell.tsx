import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Announcement } from '../components/Announcement'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { DetailsNavigation } from '../components/DetailsNavigation'
import { Table } from '../components/Table'
import { Tag } from '../components/Tag'
import { type TableColumn } from '../components/Table/Table.types'
import { useFeatures } from '../data-workbench/hooks/useFeatures'
import { useProjects } from '../data-workbench/hooks/useProjects'
import { readRegistry } from '../lib/projectStore'
import { docSlugFromFile, type ProjectManifest } from '../data-workbench/lib/projectManifest'
import type { WbFeature, WbProject } from '../data-workbench/lib/types'

type FeatureTab = 'overview' | 'datasets' | 'projects' | 'findings'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'datasets', label: 'Datasets' },
  { id: 'projects', label: 'Projects using' },
  { id: 'findings', label: 'Findings' },
]

const SCOPE_LABEL: Record<string, string> = {
  platform: 'Platform',
  'customer-derived': 'Customer-derived',
}

/** One manifest reference pull attributed to its project (rollup row). */
interface PullRow {
  ordinal: string
  humanName: string
  sourceTable?: string
  dialect: string
  runnable: boolean
  project_name: string
}

export default function FeatureShell() {
  const navigate = useNavigate()
  const { featureSlug = '' } = useParams()
  const { features, loading, error, getBySlug } = useFeatures()
  const { projects, manifestBySlug } = useProjects()

  const feature = getBySlug(featureSlug)
  const [tab, setTab] = useState<FeatureTab>('overview')

  // Projects bound via the registry pivot (customer-derived candidates tagged
  // onto a project) — projects/registry.json projectFeatures[], slug-keyed.
  const [pivotProjectSlugs, setPivotProjectSlugs] = useState<string[]>([])

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      if (!featureSlug) return
      try {
        const registry = await readRegistry()
        if (cancelled) return
        setPivotProjectSlugs(
          registry.projectFeatures
            .filter((pf) => pf.feature_slug === featureSlug)
            .map((pf) => pf.project_slug),
        )
      } catch {
        if (!cancelled) setPivotProjectSlugs([])
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [featureSlug])

  const featureProjects = useMemo(() => {
    const pivot = new Set(pivotProjectSlugs)
    return projects.filter(
      (p) =>
        p.status === 'active' &&
        (p.feature_id === featureSlug ||
          pivot.has(p.slug) ||
          (manifestBySlug.get(p.slug)?.features ?? []).includes(featureSlug)),
    )
  }, [projects, featureSlug, pivotProjectSlugs, manifestBySlug])

  // Reference pulls come straight from the manifests of the feature's projects.
  const pulls = useMemo<PullRow[]>(
    () =>
      featureProjects
        .flatMap((p) =>
          (manifestBySlug.get(p.slug)?.pulls ?? []).map((pull) => ({
            ordinal: pull.ordinal,
            humanName: pull.humanName,
            sourceTable: pull.sourceTable,
            dialect: pull.dialect,
            runnable: pull.runnable,
            project_name: p.name,
          })),
        )
        .sort((a, b) => a.ordinal.localeCompare(b.ordinal, undefined, { numeric: true })),
    [featureProjects, manifestBySlug],
  )

  // Dataset rollup from the same manifests (wb_feature_datasets is dead).
  const datasets = useMemo<DatasetRow[]>(
    () =>
      featureProjects
        .flatMap((p) =>
          (manifestBySlug.get(p.slug)?.datasets ?? []).map((d) => ({
            display_name: d.displayName,
            table_name: d.tableName,
            project_name: p.name,
          })),
        )
        .sort((a, b) => a.table_name.localeCompare(b.table_name)),
    [featureProjects, manifestBySlug],
  )

  const referenceOnly = datasets.length === 0 && pulls.some((p) => !p.runnable)

  if (loading && features.length === 0) {
    return (
      <div className="mx-auto max-w-[1100px] px-10 py-10">
        <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>Loading feature…</p>
      </div>
    )
  }

  if (!feature) {
    return (
      <div className="mx-auto max-w-[960px] px-10 py-10 space-y-4">
        <Announcement
          variant="error"
          title="Feature not found"
          message={error ? `Could not load features: ${error}` : `No feature matches “${featureSlug}”.`}
        />
        <Button variant="outline" onClick={() => navigate('/projects/features')}>Back to Features</Button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[1100px] px-10 py-10 space-y-6">
      <div>
        <button
          type="button"
          className="accu-text-body-sm text-[var(--accu-primary-blue)] hover:underline"
          onClick={() => navigate('/projects/features')}
        >
          ← Features
        </button>
        <div className="mt-2 flex items-center gap-3">
          <h1 className="accu-text-display-sm font-bold" style={{ color: 'var(--accu-black)' }}>{feature.name}</h1>
          <Tag variant={feature.scope === 'platform' ? 'darkBlue' : 'gray'}>
            {SCOPE_LABEL[feature.scope] ?? feature.scope}
          </Tag>
        </div>
      </div>

      <DetailsNavigation items={TABS} activeId={tab} onChange={(id) => setTab(id as FeatureTab)} />

      {tab === 'overview' ? (
        <OverviewPanel feature={feature} projects={featureProjects} pulls={pulls} referenceOnly={referenceOnly} />
      ) : null}
      {tab === 'datasets' ? <DatasetsPanel datasets={datasets} referenceOnly={referenceOnly} /> : null}
      {tab === 'projects' ? <ProjectsPanel projects={featureProjects} /> : null}
      {tab === 'findings' ? (
        <FindingsPanel projects={featureProjects} manifestBySlug={manifestBySlug} />
      ) : null}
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
  feature,
  projects,
  pulls,
  referenceOnly,
}: {
  feature: WbFeature
  projects: WbProject[]
  pulls: PullRow[]
  referenceOnly: boolean
}) {
  return (
    <div className="space-y-6">
      <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>
        {feature.description ||
          `${SCOPE_LABEL[feature.scope] ?? feature.scope} feature${feature.released_on ? ` · released ${feature.released_on}` : ''}.`}
      </p>

      <div className="grid grid-cols-2 gap-4">
        <StatCard label="Projects using" value={projects.length} />
        <StatCard label="Reference pulls" value={pulls.length} />
      </div>

      {referenceOnly ? (
        <Announcement
          variant="info"
          title="Reference-only — no data extracts yet"
          message="The SQL pulls below are browsable for provenance but not runnable. Datasets, charts, and data-backed docs arrive once the CSV extracts are obtained from the live SQL Server."
        />
      ) : null}

      {pulls.length > 0 ? (
        <div className="space-y-2">
          <h2 className="accu-text-body-lg font-bold" style={{ color: 'var(--accu-black)' }}>Reference SQL pulls</h2>
          <ReferencePullsTable pulls={pulls} />
        </div>
      ) : null}
    </div>
  )
}

function ReferencePullsTable({ pulls }: { pulls: PullRow[] }) {
  const columns = useMemo<TableColumn<PullRow>[]>(
    () => [
      {
        key: 'ordinal',
        header: '#',
        width: '8%',
        render: (value) => <span style={{ color: 'var(--accu-gray-5)' }}>{value ? String(value) : '—'}</span>,
      },
      {
        key: 'humanName',
        header: 'Pull',
        width: '44%',
        render: (_value, row) => <span style={{ color: 'var(--accu-black)' }}>{row.humanName}</span>,
      },
      {
        key: 'sourceTable',
        header: 'Source table',
        width: '30%',
        render: (value) => (
          <span className="font-mono" style={{ color: 'var(--accu-gray-5)' }}>
            {typeof value === 'string' && value ? value : '—'}
          </span>
        ),
      },
      {
        key: 'dialect',
        header: 'Dialect',
        width: '18%',
        render: (value) => <Tag variant="gray">{typeof value === 'string' ? value : 'duckdb'}</Tag>,
      },
    ],
    [],
  )
  return <Table columns={columns} data={pulls} />
}

/** One manifest dataset attributed to its project (rollup row). */
interface DatasetRow {
  display_name: string
  table_name: string
  project_name: string
}

function DatasetsPanel({ datasets, referenceOnly }: { datasets: DatasetRow[]; referenceOnly: boolean }) {
  const columns = useMemo<TableColumn<DatasetRow>[]>(
    () => [
      {
        key: 'display_name',
        header: 'Dataset',
        width: '46%',
        render: (_value, row) => <span style={{ color: 'var(--accu-black)' }}>{row.display_name || row.table_name}</span>,
      },
      {
        key: 'table_name',
        header: 'Table',
        width: '32%',
        render: (value) => <span className="font-mono" style={{ color: 'var(--accu-gray-5)' }}>{String(value ?? '')}</span>,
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

  if (datasets.length === 0) {
    return referenceOnly ? (
      <Announcement
        variant="info"
        title="Reference-only — no data extracts yet"
        message="This feature ships reference-only in v1: its SQL pulls are browsable on the Overview tab, but no dataset extracts exist until the CSVs are obtained from the live SQL Server."
      />
    ) : (
      <EmptyCard message="No datasets attached to this feature yet." />
    )
  }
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
        key: 'open',
        header: '',
        width: '25%',
        render: () => <span className="text-[var(--accu-primary-blue)]">Open →</span>,
      },
    ],
    [],
  )
  if (projects.length === 0) return <EmptyCard message="No active projects use this feature yet." />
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

function FindingsPanel({
  projects,
  manifestBySlug,
}: {
  projects: WbProject[]
  manifestBySlug: Map<string, ProjectManifest>
}) {
  const navigate = useNavigate()

  // Manifest docs carry no feature tag — the findings list is the doc rollup of
  // the projects bound to this feature (wb_docs is dead).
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

  if (docs.length === 0) return <EmptyCard message="No findings docs across this feature's projects yet." />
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
