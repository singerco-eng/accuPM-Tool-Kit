import { useCallback, useEffect, useState } from 'react'
import { readRegistry, type RegistryCustomer } from '../../lib/projectStore'
import type { WbCustomer } from '../lib/types'

/**
 * Customers hook, disk-native: reads projects/registry.json (READ-ONLY in v1 —
 * Owner Decision D4 keeps Customers minimal). To add or edit a customer, edit
 * projects/registry.json on disk; the old in-app create/update mutations had no
 * callers and were removed at the disk-store cutover.
 *
 * Row shape stays WbCustomer with `id` = slug (slugs are the universal key).
 */
function rowFromRegistry(c: RegistryCustomer): WbCustomer {
  return {
    id: c.slug,
    slug: c.slug,
    name: c.name,
    acculynx_account_number: c.acculynx_account_number,
    status: c.status === 'archived' ? 'archived' : 'active',
    notes: c.notes,
    created_at: '',
    updated_at: '',
  }
}

export function useCustomers() {
  const [customers, setCustomers] = useState<WbCustomer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const registry = await readRegistry()
      setCustomers(
        registry.customers.map(rowFromRegistry).sort((a, b) => a.name.localeCompare(b.name)),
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
    (slug: string): WbCustomer | null => customers.find((c) => c.slug === slug) ?? null,
    [customers],
  )

  return {
    customers,
    loading,
    error,
    refresh,
    getBySlug,
  }
}
