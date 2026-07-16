import { useCallback, useEffect, useState } from 'react'
import { readRegistry } from '../../lib/projectStore'
import type { WbCustomerLocation } from '../lib/types'

/**
 * Loads customer locations from projects/registry.json (read-only in v1). Pass a
 * `customerId` — this is the customer SLUG — to scope to one
 * customer, or `null`/omit to load every location (used by the Customers
 * directory to count locations per customer). Returns rows ordered
 * flagged-last, then by name.
 *
 * Locations have no slug of their own (name is the human key), so the synthetic
 * `id` is `<customer_slug>:<name>` and `customer_id` carries the customer slug.
 */
export function useCustomerLocations(customerId?: string | null) {
  const [locations, setLocations] = useState<WbCustomerLocation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const registry = await readRegistry()
      const rows = registry.customerLocations
        .filter((l) => !customerId || l.customer_slug === customerId)
        .map<WbCustomerLocation>((l) => ({
          id: `${l.customer_slug}:${l.name}`,
          customer_id: l.customer_slug,
          name: l.name,
          in_scope: l.in_scope,
          profiled: l.profiled,
          flagged: l.flagged,
          note: l.note,
          created_at: '',
          updated_at: '',
        }))
        .sort((a, b) => Number(a.flagged) - Number(b.flagged) || a.name.localeCompare(b.name))
      setLocations(rows)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
    setLoading(false)
  }, [customerId])

  useEffect(() => {
    void refresh()
  }, [refresh])

  return { locations, loading, error, refresh }
}
