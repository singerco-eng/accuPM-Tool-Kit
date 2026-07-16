import { lazy } from 'react'
import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import ProjectsListPage from './ProjectsListPage'
import CustomersListPage from './CustomersListPage'
import CustomerShell from './CustomerShell'
import FeaturesListPage from './FeaturesListPage'
import FeatureShell from './FeatureShell'
import ProjectShell from './ProjectShell'
import ProjectOverviewPage from './ProjectOverviewPage'
import ProjectDataArea from './ProjectDataArea'
import DocsListPage from './DocsListPage'
import DocViewerPage from './DocViewerPage'
import ContextListPage from './ContextListPage'
import ContextEditorPage from './ContextEditorPage'
import CheckinsPage from './CheckinsPage'
import PresentationsListPage from './PresentationsListPage'
import PresentationBuilderPage from './PresentationBuilderPage'

// Lazy: the gallery live-renders every slide layout; keep it out of the main projects chunk.
const PresentationTemplateGalleryPage = lazy(() => import('../presentations/PresentationTemplateGalleryPage'))

/** Unknown project subpaths (e.g. the retired /settings) go back to Overview.
 *  Inside a splat route `Navigate to="."` resolves to the current URL (no-op), so
 *  build the absolute path from the slug param. */
function ProjectCatchAll() {
  const { projectSlug = '' } = useParams()
  return <Navigate to={`/projects/${projectSlug}`} replace />
}

/**
 * The /projects area. `:projectSlug` is the stable slug (not the uuid) — the URL
 * key per §7.2 of the plan; ProjectShell resolves it to the project row and hands
 * the uuid to the workbench provider.
 */
export default function ProjectsRoutes() {
  return (
    <Routes>
      <Route index element={<ProjectsListPage />} />
      <Route path="customers" element={<CustomersListPage />} />
      <Route path="customers/:customerSlug" element={<CustomerShell />} />
      <Route path="features" element={<FeaturesListPage />} />
      <Route path="features/:featureSlug" element={<FeatureShell />} />
      {/* Before :projectSlug so "gallery" isn't swallowed as a project slug. */}
      <Route path="gallery" element={<PresentationTemplateGalleryPage />} />
      <Route path=":projectSlug" element={<ProjectShell />}>
        <Route index element={<ProjectOverviewPage />} />
        <Route path="data/*" element={<ProjectDataArea />} />
        <Route path="documents" element={<DocsListPage />} />
        <Route path="documents/:docSlug" element={<DocViewerPage />} />
        <Route path="context" element={<ContextListPage />} />
        <Route path="context/new" element={<ContextEditorPage />} />
        <Route path="context/:itemSlug/edit" element={<ContextEditorPage />} />
        <Route path="checkins" element={<CheckinsPage />} />
        <Route path="presentations" element={<PresentationsListPage />} />
        <Route path="presentations/:deckSlug/edit" element={<PresentationBuilderPage />} />
        <Route path="*" element={<ProjectCatchAll />} />
      </Route>
      <Route path="*" element={<Navigate to="/projects" replace />} />
    </Routes>
  )
}
