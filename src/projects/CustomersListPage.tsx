import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Table } from '../components/Table'
import { type TableColumn } from '../components/Table/Table.types'
import { useCustomerLocations } from '../data-workbench/hooks/useCustomerLocations'
import { useCustomers } from '../data-workbench/hooks/useCustomers'
import { useProjects } from '../data-workbench/hooks/useProjects'
import type { WbCustomer } from '../data-workbench/lib/types'
import { ProjectsFacetNav } from './ProjectsFacetNav'

interface CustomerRow extends WbCustomer {
  locationCount: number
  projectCount: number
}

export default function CustomersListPage() {
  const navigate = useNavigate()
  const { customers, loading, error, refresh } = useCustomers()
  const { projects } = useProjects()
  const { locations } = useCustomerLocations(null)

  const rows = useMemo<CustomerRow[]>(() => {
    const locByCustomer = new Map<string, number>()
    for (const l of locations) locByCustomer.set(l.customer_id, (locByCustomer.get(l.customer_id) ?? 0) + 1)
    const projByCustomer = new Map<string, number>()
    for (const p of projects) {
      if (p.customer_id && p.status === 'active') {
        projByCustomer.set(p.customer_id, (projByCustomer.get(p.customer_id) ?? 0) + 1)
      }
    }
    return customers
      .filter((c) => c.status === 'active')
      .map((c) => ({
        ...c,
        locationCount: locByCustomer.get(c.id) ?? 0,
        projectCount: projByCustomer.get(c.id) ?? 0,
      }))
  }, [customers, locations, projects])

  const columns = useMemo<TableColumn<CustomerRow>[]>(
    () => [
      { key: 'name', header: 'Name', width: '38%' },
      {
        key: 'acculynx_account_number',
        header: 'Account #',
        width: '22%',
        render: (value) => (
          <span style={{ color: 'var(--accu-gray-5)' }}>{typeof value === 'string' && value ? value : '—'}</span>
        ),
      },
      { key: 'locationCount', header: 'Locations', width: '20%' },
      { key: 'projectCount', header: 'Projects', width: '20%' },
    ],
    [],
  )

  const stateMessage = useMemo(() => {
    if (loading && customers.length === 0) return 'Loading customers…'
    if (error) return `Could not load customers: ${error}`
    if (rows.length === 0) return 'No customers yet.'
    return null
  }, [customers.length, error, loading, rows.length])

  return (
    <div className="mx-auto max-w-[1100px] px-10 py-10 space-y-6">
      <div>
        <h1 className="accu-text-display-sm font-bold" style={{ color: 'var(--accu-black)' }}>Customers</h1>
        <p className="mt-1 accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>
          AccuLynx billing accounts. Pick one to roll up its locations, datasets, and projects.
        </p>
      </div>

      <ProjectsFacetNav active="customers" />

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

      {rows.length > 0 ? (
        <Table columns={columns} data={rows} onRowClick={(c) => navigate(`/projects/customers/${c.slug}`)} />
      ) : null}
    </div>
  )
}
