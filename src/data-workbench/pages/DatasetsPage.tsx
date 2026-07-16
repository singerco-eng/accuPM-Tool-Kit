import { useState } from 'react'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import { Announcement } from '../../components/Announcement'
import { Button } from '../../components/Button'
import { Modal } from '../../components/Modal'
import { Table, type TableColumn } from '../../components/Table'
import { Tag } from '../../components/Tag'
import { TextInput } from '../../components/TextInput'
import { useWorkbench } from '../WorkbenchContext'
import { DatasetDropzone } from '../components/DatasetDropzone'
import { ResultsGrid } from '../components/ResultsGrid'
import { SyncProjectButton } from '../components/SyncProjectButton'
import type { QueryResult, WbDataset } from '../lib/types'

function formatBytes(bytes: number | null): string {
  if (bytes === null || bytes === undefined) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function DatasetsPage() {
  const { datasets, deleteDataset, renameDataset, runQuery, opfsAvailable } = useWorkbench()
  // The schema_catalog and other 'reference' datasets are browsed on the Schema
  // Browser page — keep them out of the analysis datasets list.
  const analysisDatasets = datasets.filter((d) => d.source !== 'reference')
  const [notice, setNotice] = useState<{ variant: 'success' | 'error'; title: string; message?: string } | null>(null)
  const [preview, setPreview] = useState<{ dataset: WbDataset; result: QueryResult | null; error?: string } | null>(null)
  const [renaming, setRenaming] = useState<WbDataset | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [deleting, setDeleting] = useState<WbDataset | null>(null)
  const [busy, setBusy] = useState(false)

  const openPreview = async (dataset: WbDataset) => {
    setPreview({ dataset, result: null })
    try {
      const result = await runQuery(`SELECT * FROM "${dataset.table_name}" LIMIT 20`)
      setPreview({ dataset, result })
    } catch (err) {
      setPreview({ dataset, result: null, error: err instanceof Error ? err.message : String(err) })
    }
  }

  const columns: TableColumn<WbDataset>[] = [
    {
      key: 'table_name',
      header: 'Table',
      render: (value: string, row) => (
        <span className="font-medium" style={{ color: row.missingLocally ? 'var(--accu-gray-4)' : 'var(--accu-gray-6)' }}>
          {value}
          {row.missingLocally && (
            <span className="ml-2 accu-text-body-sm" style={{ color: 'var(--accu-primary-orange)' }}>
              file not on this machine — drop it again
            </span>
          )}
        </span>
      ),
    },
    { key: 'original_filename', header: 'Source file' },
    {
      key: 'row_count',
      header: 'Rows',
      render: (value: number | null) => (value === null ? '—' : value.toLocaleString()),
    },
    {
      key: 'columns',
      header: 'Columns',
      render: (value: WbDataset['columns']) => String(value?.length ?? 0),
    },
    {
      key: 'byte_size',
      header: 'Size',
      render: (value: number | null) => formatBytes(value),
    },
    { key: 'source', header: 'Source' },
  ]

  return (
    <div className="flex flex-col gap-6">
      {!opfsAvailable && (
        <Announcement
          variant="warning"
          title="This browser can't store files locally"
          message="Datasets will work for this session only and must be dropped again after a reload."
        />
      )}

      {notice && (
        <Announcement
          variant={notice.variant}
          title={notice.title}
          message={notice.message}
          onDismiss={() => setNotice(null)}
        />
      )}

      <div className="flex flex-col gap-3">
        <DatasetDropzone
          onComplete={({ ok, failed }) => {
            if (failed.length > 0) {
              setNotice({
                variant: 'error',
                title: `${failed.length} file(s) failed to import`,
                message: failed.map((f) => `${f.name}: ${f.error}`).join(' · '),
              })
            } else if (ok.length > 0) {
              setNotice({ variant: 'success', title: `Imported ${ok.length} dataset(s): ${ok.join(', ')}` })
            }
          }}
        />
        <div className="flex items-center justify-between gap-4">
          <p className="accu-text-body-sm" style={{ color: 'var(--accu-gray-5)' }}>
            Datasets come from a project&apos;s on-disk CSVs (via Sync project) or files dropped above.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <SyncProjectButton
              onNotice={(variant, title, message) => setNotice({ variant, title, message })}
            />
          </div>
        </div>
      </div>

      {analysisDatasets.length === 0 ? (
        <p className="accu-text-body-md py-8 text-center" style={{ color: 'var(--accu-gray-5)' }}>
          No datasets yet — drop a CSV above to get started.
        </p>
      ) : (
        <Table
          columns={columns}
          data={analysisDatasets}
          bordered
          rowActionsWidth="132px"
          renderRowActions={(row: WbDataset) => (
            <div className="flex items-center gap-1">
              <Button
                variant="text"
                size="sm"
                iconOnly
                iconLeft={<Eye size={15} />}
                title="Preview"
                disabled={row.missingLocally}
                onClick={() => void openPreview(row)}
              />
              <Button
                variant="text"
                size="sm"
                iconOnly
                iconLeft={<Pencil size={15} />}
                title="Rename table"
                onClick={() => {
                  setRenaming(row)
                  setRenameValue(row.table_name)
                }}
              />
              <Button
                variant="text"
                size="sm"
                iconOnly
                iconLeft={<Trash2 size={15} />}
                title="Delete dataset"
                onClick={() => setDeleting(row)}
              />
            </div>
          )}
        />
      )}

      {/* Preview modal */}
      <Modal
        open={preview !== null}
        onClose={() => setPreview(null)}
        title={preview ? `${preview.dataset.table_name} — first 20 rows` : ''}
        size="xl"
      >
        {preview?.error && <Announcement variant="error" title="Preview failed" message={preview.error} />}
        {preview && !preview.result && !preview.error && (
          <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-5)' }}>Loading…</p>
        )}
        {preview?.result && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              {preview.dataset.columns.map((col) => (
                <Tag key={col.name} variant="gray">
                  {col.name} <span className="text-white/70">{col.type}</span>
                </Tag>
              ))}
            </div>
            <ResultsGrid result={preview.result} />
          </div>
        )}
      </Modal>

      {/* Rename modal */}
      <Modal
        open={renaming !== null}
        onClose={() => setRenaming(null)}
        title="Rename table"
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRenaming(null)}>Cancel</Button>
            <Button
              disabled={busy || !renameValue.trim()}
              onClick={async () => {
                if (!renaming) return
                setBusy(true)
                try {
                  await renameDataset(renaming, renameValue)
                  setRenaming(null)
                } catch (err) {
                  setNotice({ variant: 'error', title: 'Rename failed', message: err instanceof Error ? err.message : String(err) })
                } finally {
                  setBusy(false)
                }
              }}
            >
              Rename
            </Button>
          </div>
        }
      >
        <TextInput
          label="Table name"
          value={renameValue}
          onChange={(e) => setRenameValue(e.target.value)}
        />
      </Modal>

      {/* Delete confirm modal */}
      <Modal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Delete dataset?"
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button
              variant="danger"
              disabled={busy}
              onClick={async () => {
                if (!deleting) return
                setBusy(true)
                try {
                  await deleteDataset(deleting)
                  setDeleting(null)
                } catch (err) {
                  setNotice({ variant: 'error', title: 'Delete failed', message: err instanceof Error ? err.message : String(err) })
                } finally {
                  setBusy(false)
                }
              }}
            >
              Delete
            </Button>
          </div>
        }
      >
        <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>
          This removes <strong>{deleting?.table_name}</strong> from the project (the CSV stays on
          disk, unregistered). Anything built on it (charts, saved queries) will stop working until
          the dataset is added again.
        </p>
      </Modal>
    </div>
  )
}
