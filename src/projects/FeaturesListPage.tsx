import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card } from '../components/Card'
import { Table } from '../components/Table'
import { Tag } from '../components/Tag'
import { type TableColumn } from '../components/Table/Table.types'
import { useFeatures } from '../data-workbench/hooks/useFeatures'
import { useProjects } from '../data-workbench/hooks/useProjects'
import { readRegistry, type RegistryProjectFeature } from '../lib/projectStore'
import type { WbFeature } from '../data-workbench/lib/types'
import { ProjectsFacetNav } from './ProjectsFacetNav'

const SCOPE_LABEL: Record<string, string> = {
  platform: 'Platform',
  'customer-derived': 'Customer-derived',
}

interface FeatureRow extends WbFeature {
  projectCount: number
}

export default function FeaturesListPage() {
  const navigate = useNavigate()
  const { features, loading, error } = useFeatures()
  const { projects, manifestBySlug } = useProjects()
  const [pivots, setPivots] = useState<RegistryProjectFeature[]>([])

  // Registry pivot links (projects/registry.json projectFeatures[], slug-keyed).
  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const registry = await readRegistry()
        if (cancelled) return
        setPivots(registry.projectFeatures)
      } catch {
        if (!cancelled) setPivots([])
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  const rows = useMemo<FeatureRow[]>(() => {
    // Every id IS a slug (features, projects, pivot links).
    const activeProjectSlugs = new Set(
      projects.filter((p) => p.status === 'active').map((p) => p.slug),
    )
    const byFeature = new Map<string, Set<string>>()
    const add = (featureSlug: string, projectSlug: string) => {
      if (!activeProjectSlugs.has(projectSlug)) return
      const set = byFeature.get(featureSlug) ?? new Set<string>()
      set.add(projectSlug)
      byFeature.set(featureSlug, set)
    }
    for (const p of projects) {
      if (p.feature_id) add(p.feature_id, p.slug)
      for (const f of manifestBySlug.get(p.slug)?.features ?? []) add(f, p.slug)
    }
    for (const pv of pivots) add(pv.feature_slug, pv.project_slug)
    return features.map((f) => ({ ...f, projectCount: byFeature.get(f.slug)?.size ?? 0 }))
  }, [features, projects, manifestBySlug, pivots])

  const columns = useMemo<TableColumn<FeatureRow>[]>(
    () => [
      { key: 'name', header: 'Name', width: '44%' },
      {
        key: 'scope',
        header: 'Scope',
        width: '30%',
        render: (value) => {
          const scope = typeof value === 'string' ? value : 'platform'
          return <Tag variant={scope === 'platform' ? 'darkBlue' : 'gray'}>{SCOPE_LABEL[scope] ?? scope}</Tag>
        },
      },
      { key: 'projectCount', header: 'Projects using', width: '26%' },
    ],
    [],
  )

  const stateMessage = useMemo(() => {
    if (loading && features.length === 0) return 'Loading features…'
    if (error) return `Could not load features: ${error}`
    if (features.length === 0) return 'No features yet.'
    return null
  }, [error, features.length, loading])

  return (
    <div className="mx-auto max-w-[1100px] px-10 py-10 space-y-6">
      <div>
        <h1 className="accu-text-display-sm font-bold" style={{ color: 'var(--accu-black)' }}>Features</h1>
        <p className="mt-1 accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>
          Platform features and customer-derived candidates. Pick one to see its pulls, datasets, and projects.
        </p>
      </div>

      <ProjectsFacetNav active="features" />

      {stateMessage ? (
        <Card>
          <Card.Body>
            <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>{stateMessage}</p>
          </Card.Body>
        </Card>
      ) : null}

      {features.length > 0 ? (
        <Table columns={columns} data={rows} onRowClick={(f) => navigate(`/projects/features/${f.slug}`)} />
      ) : null}
    </div>
  )
}
