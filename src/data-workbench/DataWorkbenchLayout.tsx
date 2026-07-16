import { useEffect, useState } from 'react'
import { BarChart3, Bookmark, Columns3, Database, SlidersHorizontal, Terminal } from 'lucide-react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Announcement } from '../components/Announcement'
import { DetailsNavigation } from '../components/DetailsNavigation'
import { ProgressBar } from '../components/ProgressBar'
import { cn } from '../lib/utils'
import { useWorkbench } from './WorkbenchContext'
import { useWorkbenchBasePath } from './DataWorkbenchRoutes'

// PM-default tabs — always visible. Queries is PM-facing but read-only: the
// story of each saved query (purpose + revisions), not a management surface.
const PM_TABS = [
  { id: 'datasets', label: 'Datasets', icon: <Database size={16} /> },
  { id: 'queries', label: 'Queries', icon: <Bookmark size={16} /> },
  { id: 'charts', label: 'Charts', icon: <BarChart3 size={16} /> },
]

// Technical surfaces — hidden until the Advanced toggle is on.
const ADVANCED_TABS = [
  { id: 'schema', label: 'Schema', icon: <Columns3 size={16} /> },
  { id: 'sql', label: 'SQL', icon: <Terminal size={16} /> },
]

const ALL_TABS = [...PM_TABS, ...ADVANCED_TABS]

const ADVANCED_STORAGE_KEY = 'accupm.data.advanced'

/**
 * Outlet context handed to every workbench page. Pages that gate an affordance
 * on the Advanced toggle (e.g. the Queries tab's "Open in SQL editor") read it
 * via `useOutletContext<DataWorkbenchOutletContext>()` so they re-render live
 * when the toggle flips.
 */
export interface DataWorkbenchOutletContext {
  advanced: boolean
}

function readStoredAdvanced(): boolean {
  try {
    return localStorage.getItem(ADVANCED_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

export default function DataWorkbenchLayout() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { status, error, hydrateProgress, activeProjectId } = useWorkbench()
  const [advanced, setAdvanced] = useState(readStoredAdvanced)

  const setAdvancedPersist = (on: boolean) => {
    setAdvanced(on)
    try {
      localStorage.setItem(ADVANCED_STORAGE_KEY, String(on))
    } catch {
      // Storage unavailable — the toggle still works for this session.
    }
  }

  // Derive the active tab relative to the workbench mount base so it survives
  // being nested under a deeper prefix (e.g. /projects/:slug/data/*).
  const basePath = useWorkbenchBasePath()
  const relative = pathname.startsWith(basePath)
    ? pathname.slice(basePath.length).replace(/^\/+/, '')
    : ''
  const activeSeg = relative.split('/')[0] || 'datasets'
  const activeTab = ALL_TABS.some((t) => t.id === activeSeg) ? activeSeg : 'datasets'
  const onAdvancedTab = ADVANCED_TABS.some((t) => t.id === activeTab)

  // Deep links into a technical tab must never leave the active tab hidden —
  // auto-enable the toggle when the current route is one of them.
  useEffect(() => {
    if (onAdvancedTab && !advanced) {
      setAdvanced(true)
      try {
        localStorage.setItem(ADVANCED_STORAGE_KEY, 'true')
      } catch {
        // Storage unavailable — session-only.
      }
    }
  }, [onAdvancedTab, advanced])

  const visibleTabs = advanced || onAdvancedTab ? ALL_TABS : PM_TABS
  const projectScoped = activeProjectId !== null

  return (
    <div className="mx-auto max-w-[1400px] px-10 py-8">
      <div className="flex items-center justify-between mb-4">
        <h1 className="accu-text-display-sm font-bold" style={{ color: 'var(--accu-blue-dark)' }}>
          {projectScoped ? 'Data' : 'Data Workbench'}
        </h1>
        <span className="accu-text-body-sm" style={{ color: 'var(--accu-gray-5)' }}>
          {projectScoped ? 'Your data stays on this machine' : 'DuckDB in-browser · datasets stay on this machine'}
        </span>
      </div>

      <div className="mb-6 flex items-stretch">
        <DetailsNavigation
          items={visibleTabs}
          activeId={activeTab}
          // Navigate to an absolute path anchored on the layout base. A bare
          // relative `navigate(id)` resolves against the *current* URL, so from
          // /data/datasets it would push /data/datasets/sql — a non-matching path
          // that falls through to the routes' catch-all and loops.
          onChange={(id) => navigate(`${basePath}/${id}`)}
          className="flex-1"
        />
        <button
          type="button"
          aria-pressed={advanced}
          title={advanced ? 'Hide the technical tabs (Schema, SQL)' : 'Show the technical tabs (Schema, SQL)'}
          onClick={() => setAdvancedPersist(!advanced)}
          className={cn(
            'inline-flex h-[50px] shrink-0 items-center gap-2 border-b border-[var(--accu-gray-2)] bg-[var(--accu-white)] px-4',
            'accu-text-body-lg transition-colors focus-visible:outline-none focus-visible:shadow-[var(--accu-focus-ring)]',
            advanced
              ? 'text-[var(--accu-primary-blue)] font-medium'
              : 'text-[var(--accu-gray-5)] hover:bg-[var(--accu-gray-0)] hover:text-[var(--accu-primary-blue)]',
          )}
        >
          <SlidersHorizontal size={16} />
          <span className="whitespace-nowrap">Advanced</span>
        </button>
      </div>

      {status === 'booting' && (
        <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-5)' }}>Loading your data…</p>
      )}

      {status === 'hydrating' && (
        <div className="flex flex-col gap-2 max-w-[480px]">
          <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>
            Loading datasets from local storage…
            {hydrateProgress.currentFile ? ` (${hydrateProgress.currentFile})` : ''}
          </p>
          <ProgressBar
            value={hydrateProgress.total === 0 ? 0 : Math.round((hydrateProgress.done / hydrateProgress.total) * 100)}
          />
        </div>
      )}

      {status === 'error' && (
        <Announcement
          variant="error"
          title="Data workbench failed to start"
          message={`${error ?? 'Unknown error'} — is the dev server running with the /project-files middleware? (npm run dev)`}
        />
      )}

      {status === 'ready' && (
        <Outlet context={{ advanced: advanced || onAdvancedTab } satisfies DataWorkbenchOutletContext} />
      )}
    </div>
  )
}
