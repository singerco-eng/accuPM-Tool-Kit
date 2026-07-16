import DataWorkbenchRoutes from '../data-workbench/DataWorkbenchRoutes'
import { useProjectContext } from './ProjectContext'

/**
 * Mounts the workbench subtree scoped to the active project. The project's uuid
 * (resolved from the URL slug by ProjectShell) is passed to WorkbenchProvider so
 * the dataset/query/chart lists filter to this project.
 */
export default function ProjectDataArea() {
  const { project } = useProjectContext()
  return <DataWorkbenchRoutes projectId={project.id} projectSlug={project.slug} />
}
