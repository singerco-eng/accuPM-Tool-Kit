import { useCallback, useEffect, useMemo, useState } from 'react'
import { listProjects, type ProjectIndexEntry } from '../../lib/projectStore'
import type { ProjectManifest } from '../lib/projectManifest'
import type { WbProject } from '../lib/types'

/** Stable disk key for the default catch-all project (projects/scratch/). */
export const SCRATCH_PROJECT_SLUG = 'scratch'

/**
 * Flatten a disk manifest into the row shape the app has always consumed.
 * `id` IS the slug, and customer_id/feature_id carry SLUGS.
 */
function rowFromManifest(manifest: ProjectManifest): WbProject {
  return {
    id: manifest.slug,
    slug: manifest.slug,
    name: manifest.name,
    kind: manifest.kind,
    customer_id: manifest.customer?.slug ?? null,
    feature_id: manifest.feature?.slug ?? null,
    folder_path: `projects/${manifest.slug}`,
    narrative: manifest.narrative ?? null,
    status: manifest.status === 'archived' ? 'archived' : 'active',
    sort: manifest.sort ?? 0,
    created_at: manifest.createdAt ?? '',
    updated_at: manifest.updatedAt ?? '',
  }
}

/**
 * Projects hook, disk-native (Owner Decision D1): reads GET
 * /project-files/index.json via projectStore.listProjects(). Read-only —
 * project entities are agent-curated on disk; the app never creates,
 * updates, or archives them. No database anywhere.
 */
export function useProjects() {
  const [entries, setEntries] = useState<ProjectIndexEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const next = await listProjects()
      setEntries(next)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const projects = useMemo<WbProject[]>(
    () =>
      entries
        .map((e) => rowFromManifest(e.manifest))
        .sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name)),
    [entries],
  )

  /** Validated manifest per slug — shells use this for dataset/doc/pull rollups. */
  const manifestBySlug = useMemo(
    () => new Map(entries.map((e) => [e.slug, e.manifest])),
    [entries],
  )

  /** Resolve a project by its stable slug from the loaded list (e.g. 'scratch'). */
  const getBySlug = useCallback(
    (slug: string): WbProject | null => projects.find((p) => p.slug === slug) ?? null,
    [projects],
  )

  const scratch = useMemo(
    () => projects.find((p) => p.slug === SCRATCH_PROJECT_SLUG) ?? null,
    [projects],
  )

  return {
    projects,
    manifestBySlug,
    loading,
    error,
    refresh,
    getBySlug,
    scratch,
  }
}
