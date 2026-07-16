import { useCallback, useEffect, useState } from 'react'
import { readRegistry, type RegistryFeature } from '../../lib/projectStore'
import type { WbFeature } from '../lib/types'

/**
 * Features hook, disk-native: reads projects/registry.json (READ-ONLY in v1 —
 * Owner Decision D4 keeps Features minimal). To add or edit a feature, edit
 * projects/registry.json on disk; the old in-app create/update mutations had no
 * callers and were removed at the disk-store cutover.
 *
 * Row shape stays WbFeature with `id` = slug (slugs are the universal key).
 */
function rowFromRegistry(f: RegistryFeature): WbFeature {
  return {
    id: f.slug,
    slug: f.slug,
    name: f.name,
    description: f.description,
    scope: f.scope === 'customer-derived' ? 'customer-derived' : 'platform',
    released_on: f.released_on,
    created_at: '',
    updated_at: '',
  }
}

export function useFeatures() {
  const [features, setFeatures] = useState<WbFeature[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const registry = await readRegistry()
      setFeatures(
        registry.features.map(rowFromRegistry).sort((a, b) => a.name.localeCompare(b.name)),
      )
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const getBySlug = useCallback(
    (slug: string): WbFeature | null => features.find((f) => f.slug === slug) ?? null,
    [features],
  )

  return {
    features,
    loading,
    error,
    refresh,
    getBySlug,
  }
}
