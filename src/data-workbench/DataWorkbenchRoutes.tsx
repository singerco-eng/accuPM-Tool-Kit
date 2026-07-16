import { Navigate, Route, Routes, useLocation, useResolvedPath } from 'react-router-dom'
import { WorkbenchProvider } from './WorkbenchContext'
import DataWorkbenchLayout from './DataWorkbenchLayout'
import DatasetsPage from './pages/DatasetsPage'
import SchemaBrowserPage from './pages/SchemaBrowserPage'
import SqlEditorPage from './pages/SqlEditorPage'
import QueriesPage from './pages/QueriesPage'
import ChartsPage from './pages/ChartsPage'
import ChartBuilderPage from './pages/ChartBuilderPage'

/**
 * Absolute base path of the workbench subtree (e.g. `/projects/:slug/data`),
 * resolved robustly at any nesting depth.
 *
 * `useResolvedPath('.')` is unusable here: because the workbench uses a
 * *descendant* `<Routes>`, `'.'` resolves to the full current location
 * (including the active sub-path), so building paths from it just appends to
 * wherever you already are. `useResolvedPath('..')`, by contrast, is
 * route-relative and stably points at the parent of the mount (e.g.
 * `/projects/:slug`) no matter how deep or malformed the current sub-path is.
 * The mount segment is then the first path segment after that parent.
 */
export function useWorkbenchBasePath(): string {
  const { pathname } = useLocation()
  const parent = useResolvedPath('..').pathname.replace(/\/+$/, '')
  const rest = pathname.startsWith(parent) ? pathname.slice(parent.length).replace(/^\/+/, '') : ''
  const mountSeg = rest.split('/')[0] || 'data'
  return `${parent}/${mountSeg}`
}

/**
 * The workbench route subtree (layout + pages) WITHOUT a provider. Mount this
 * inside a `WorkbenchProvider` so it can be nested under any prefix — the raw
 * `/data/*` alias or a project's `/projects/:slug/data/*`. `DataWorkbenchLayout`
 * derives its active tab from the same base, so the tabs stay correct at any
 * nesting depth.
 */
export function WorkbenchRoutes() {
  // Redirect targets must be ABSOLUTE. A bare relative `to="datasets"` resolves
  // against the unmatched `*` splat and keeps appending "datasets" every render,
  // looping until React's update-depth guard trips ("Maximum update depth
  // exceeded").
  const datasetsPath = `${useWorkbenchBasePath()}/datasets`
  return (
    <Routes>
      <Route element={<DataWorkbenchLayout />}>
        <Route index element={<Navigate to={datasetsPath} replace />} />
        <Route path="datasets" element={<DatasetsPage />} />
        <Route path="schema" element={<SchemaBrowserPage />} />
        <Route path="sql" element={<SqlEditorPage />} />
        <Route path="sql/:queryId" element={<SqlEditorPage />} />
        <Route path="queries" element={<QueriesPage />} />
        <Route path="charts" element={<ChartsPage />} />
        <Route path="charts/new" element={<ChartBuilderPage />} />
        <Route path="charts/:chartId" element={<ChartBuilderPage />} />
        <Route path="*" element={<Navigate to={datasetsPath} replace />} />
      </Route>
    </Routes>
  )
}

/**
 * Self-contained workbench mount. Supplies its own `WorkbenchProvider`; pass a
 * `projectId` to scope the dataset/query/chart lists to a project (null = the
 * legacy global/unscoped behavior).
 */
export default function DataWorkbenchRoutes({
  projectId = null,
  projectSlug = null,
}: {
  projectId?: string | null
  projectSlug?: string | null
}) {
  return (
    <WorkbenchProvider projectId={projectId} projectSlug={projectSlug}>
      <WorkbenchRoutes />
    </WorkbenchProvider>
  )
}
