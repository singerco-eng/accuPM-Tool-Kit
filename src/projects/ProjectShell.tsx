import { useMemo } from 'react'
import { BarChart3, BookText, ClipboardCheck, FileText, LayoutDashboard, Presentation } from 'lucide-react'
import { Outlet, useLocation, useNavigate, useParams, useResolvedPath } from 'react-router-dom'
import { MigrationTopNav, type MigrationNavItem } from '../components/MigrationTopNav'
import AccuLynxLogo from '../assets/acculynx-logo-reversed.svg'
import { Announcement } from '../components/Announcement'
import { Button } from '../components/Button'
import { useProjects } from '../data-workbench/hooks/useProjects'
import type { ProjectOutletContext } from './ProjectContext'

const NAV_ITEMS: MigrationNavItem[] = [
  { key: 'overview', label: 'Overview', icon: <LayoutDashboard size={18} /> },
  { key: 'data', label: 'Data', icon: <BarChart3 size={18} /> },
  { key: 'documents', label: 'Documents', icon: <FileText size={18} /> },
  { key: 'context', label: 'Context', icon: <BookText size={18} /> },
  { key: 'checkins', label: 'Check-ins', icon: <ClipboardCheck size={18} /> },
  { key: 'presentations', label: 'Presentations', icon: <Presentation size={18} /> },
]

const KIND_LABEL: Record<string, string> = {
  customer: 'Customer project',
  feature: 'Feature project',
  mixed: 'Mixed project',
  scratch: 'Scratch',
}

export default function ProjectShell() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { projectSlug = '' } = useParams()
  const { projects, loading, error, getBySlug, refresh } = useProjects()

  const project = getBySlug(projectSlug)

  // Active nav item = first path segment under this shell's base.
  const base = useResolvedPath('.')
  const relative = pathname.slice(base.pathname.length).replace(/^\/+/, '')
  const firstSeg = relative.split('/')[0] || 'overview'
  const activeNavItem = NAV_ITEMS.some((n) => n.key === firstSeg) ? firstSeg : 'overview'

  const outletContext = useMemo<ProjectOutletContext | null>(
    () => (project ? { project, refreshProject: refresh } : null),
    [project, refresh],
  )

  const logo = <img src={AccuLynxLogo} alt="AccuLynx" className="h-5 w-auto" />

  if (loading && projects.length === 0) {
    return (
      <div className="mx-auto max-w-[1400px] px-10 py-8">
        <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>Loading project…</p>
      </div>
    )
  }

  if (!project) {
    return (
      <div className="mx-auto max-w-[960px] px-10 py-10 space-y-4">
        <Announcement
          variant="error"
          title="Project not found"
          message={
            error
              ? `Could not load projects: ${error}`
              : `No project matches “${projectSlug}”. It may have been renamed or archived.`
          }
        />
        <Button variant="outline" onClick={() => navigate('/projects')}>Back to Projects</Button>
      </div>
    )
  }

  const handleNav = (key: string) => {
    const suffix = key === 'overview' ? '' : `/${key}`
    navigate(`/projects/${project.slug}${suffix}`)
  }

  return (
    <div className="min-h-screen" style={{ background: 'var(--accu-gray-bg)' }}>
      <MigrationTopNav
        logo={logo}
        hideBrandingRow
        title={project.name}
        locationSummary={KIND_LABEL[project.kind] ?? project.kind}
        navItems={NAV_ITEMS}
        activeNavItem={activeNavItem}
        onNavItemClick={handleNav}
        onTitleClick={() => navigate('/projects')}
      />
      <Outlet context={outletContext ?? undefined} />
    </div>
  )
}
