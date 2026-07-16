import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import HubShell from './hub/HubShell'
import HubHomePage from './hub/HubHomePage'

const ProjectsRoutes = lazy(() => import('./projects/ProjectsRoutes'))
const PresentationViewerPage = lazy(() => import('./projects/PresentationViewerPage'))

/** Standalone /data/* folded into the Scratch project; preserve the subpath. */
function DataToScratchRedirect() {
  const { pathname } = useLocation()
  const subpath = pathname.replace(/^\/data/, '')
  return <Navigate to={`/projects/scratch/data${subpath}`} replace />
}

function App() {
  return (
    <Routes>
      {/* Full-screen present mode escapes the hub chrome */}
      <Route
        path="/present/:projectSlug/:deckSlug"
        element={(
          <Suspense fallback={<div style={{ background: '#0b0e14', width: '100vw', height: '100vh' }} />}>
            <PresentationViewerPage />
          </Suspense>
        )}
      />

      <Route element={<HubShell />}>
        <Route index element={<HubHomePage />} />

        <Route
          path="projects/*"
          element={(
            <Suspense fallback={<div className="p-10 accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>Loading projects…</div>}>
              <ProjectsRoutes />
            </Suspense>
          )}
        />

        {/* Legacy standalone workbench now lives inside the Scratch project. */}
        <Route path="data/*" element={<DataToScratchRedirect />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default App
