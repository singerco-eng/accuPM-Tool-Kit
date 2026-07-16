import { useState } from 'react'
import { ChevronDown, ChevronRight, Table2 } from 'lucide-react'
import type { WbDataset } from '../lib/types'

export interface SchemaSidebarProps {
  datasets: WbDataset[]
  onInsert?: (text: string) => void
}

export function SchemaSidebar({ datasets, onInsert }: SchemaSidebarProps) {
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const usable = datasets.filter((d) => !d.missingLocally)

  if (usable.length === 0) {
    return (
      <p className="accu-text-body-sm px-1" style={{ color: 'var(--accu-gray-5)' }}>
        No datasets loaded. Add CSVs on the Datasets tab.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-1">
      {usable.map((dataset) => {
        const isOpen = open[dataset.table_name] ?? false
        return (
          <div key={dataset.id}>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setOpen((prev) => ({ ...prev, [dataset.table_name]: !isOpen }))}
                className="flex items-center justify-center w-5 h-5 rounded hover:bg-[var(--accu-gray-1)] cursor-pointer"
                aria-label={isOpen ? 'Collapse columns' : 'Expand columns'}
                style={{ color: 'var(--accu-gray-5)' }}
              >
                {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>
              <button
                type="button"
                onClick={() => onInsert?.(`"${dataset.table_name}"`)}
                className="flex items-center gap-1.5 accu-text-body-sm font-medium rounded px-1.5 py-1 hover:bg-[var(--accu-light-blue)] cursor-pointer text-left min-w-0"
                style={{ color: 'var(--accu-black)' }}
                title={`${dataset.original_filename} — click to insert table name`}
              >
                <Table2 size={13} className="shrink-0" style={{ color: 'var(--accu-primary-blue)' }} />
                <span className="truncate">{dataset.table_name}</span>
              </button>
            </div>
            {isOpen && (
              <div className="ml-7 flex flex-col">
                {dataset.columns.map((col) => (
                  <button
                    key={col.name}
                    type="button"
                    onClick={() => onInsert?.(`"${col.name}"`)}
                    className="flex items-baseline gap-2 accu-text-body-sm rounded px-1.5 py-0.5 hover:bg-[var(--accu-light-blue)] cursor-pointer text-left min-w-0"
                    title="Click to insert column name"
                  >
                    <span className="truncate" style={{ color: 'var(--accu-gray-6)' }}>{col.name}</span>
                    <span className="shrink-0" style={{ color: 'var(--accu-gray-4)', fontSize: '10px' }}>{col.type}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
