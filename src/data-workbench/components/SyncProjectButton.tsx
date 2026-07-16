import { useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Button } from '../../components/Button'
import { ProgressBar } from '../../components/ProgressBar'
import { useWorkbench } from '../WorkbenchContext'

export interface SyncProjectButtonProps {
  onNotice: (variant: 'success' | 'error', title: string, message?: string) => void
}

/**
 * Dev-only "Sync project" action: ingests the active project's on-disk datasets
 * (projects/<slug>/) into DuckDB + OPFS via the dev middleware. Hidden in
 * production builds and when the workbench is mounted unscoped (no project slug).
 */
export function SyncProjectButton({ onNotice }: SyncProjectButtonProps) {
  const { activeProjectSlug, syncProject } = useWorkbench()
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)

  if (!import.meta.env.DEV) return null
  if (!activeProjectSlug) return null

  const handleSync = async () => {
    setProgress({ done: 0, total: 0 })
    try {
      const outcome = await syncProject(activeProjectSlug, (p) =>
        setProgress({ done: p.done, total: p.total }),
      )
      const synced = outcome.syncedTables.length
      if (outcome.failed.length > 0) {
        onNotice(
          'error',
          `Synced ${synced}, ${outcome.failed.length} failed`,
          outcome.failed.slice(0, 5).map((f) => `${f.file}: ${f.error}`).join(' · '),
        )
      } else {
        onNotice(
          'success',
          synced === 0 ? 'No datasets declared for this project' : `Synced ${synced} dataset(s) from disk`,
          outcome.createdViews.length > 0 ? `Views: ${outcome.createdViews.join(', ')}` : undefined,
        )
      }
    } catch (err) {
      onNotice('error', 'Sync failed', err instanceof Error ? err.message : String(err))
    } finally {
      setProgress(null)
    }
  }

  if (progress) {
    return (
      <div className="flex items-center gap-3 min-w-[220px]">
        <div className="flex-1">
          <ProgressBar value={progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0} />
        </div>
        <span className="accu-text-body-sm shrink-0" style={{ color: 'var(--accu-gray-6)' }}>
          {progress.done}/{progress.total}
        </span>
      </div>
    )
  }

  return (
    <Button variant="outline" size="sm" iconLeft={<RefreshCw size={15} />} onClick={() => void handleSync()}>
      Sync project
    </Button>
  )
}
