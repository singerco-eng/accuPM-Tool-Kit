import { useState } from 'react'
import { FileUploader } from '../../components/FileUploader'
import { ProgressBar } from '../../components/ProgressBar'
import { useWorkbench, type IngestProgress } from '../WorkbenchContext'

export interface DatasetDropzoneProps {
  onComplete?: (result: { ok: string[]; failed: { name: string; error: string }[] }) => void
}

export function DatasetDropzone({ onComplete }: DatasetDropzoneProps) {
  const { ingestFiles } = useWorkbench()
  const [progress, setProgress] = useState<IngestProgress | null>(null)

  const handleFiles = async (files: File[]) => {
    const csvs = files.filter((f) => /\.csv$/i.test(f.name))
    if (csvs.length === 0) return
    setProgress({ done: 0, total: csvs.length })
    try {
      const result = await ingestFiles(csvs, 'upload', setProgress)
      onComplete?.(result)
    } finally {
      setProgress(null)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <FileUploader
        accept=".csv"
        multiple
        onFilesSelected={(files) => void handleFiles(files)}
        label="Drop CSV files here, or click to browse"
      />
      {progress && progress.total > 0 && (
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <ProgressBar value={Math.round((progress.done / progress.total) * 100)} />
          </div>
          <span className="accu-text-body-sm shrink-0" style={{ color: 'var(--accu-gray-6)' }}>
            {progress.done}/{progress.total}
            {progress.currentFile ? ` — ${progress.currentFile}` : ''}
          </span>
        </div>
      )}
    </div>
  )
}
