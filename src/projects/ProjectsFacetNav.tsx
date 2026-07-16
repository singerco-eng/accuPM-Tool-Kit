import { useNavigate } from 'react-router-dom'
import { DetailsNavigation } from '../components/DetailsNavigation'

export type ProjectsFacet = 'projects' | 'customers' | 'features'

const FACETS = [
  { id: 'projects', label: 'Projects' },
  { id: 'customers', label: 'Customers' },
  { id: 'features', label: 'Features' },
]

const FACET_PATH: Record<ProjectsFacet, string> = {
  projects: '/projects',
  customers: '/projects/customers',
  features: '/projects/features',
}

/** The Projects | Customers | Features facet switcher shown on each directory. */
export function ProjectsFacetNav({ active }: { active: ProjectsFacet }) {
  const navigate = useNavigate()
  return (
    <DetailsNavigation
      items={FACETS}
      activeId={active}
      onChange={(id) => navigate(FACET_PATH[id as ProjectsFacet])}
    />
  )
}
