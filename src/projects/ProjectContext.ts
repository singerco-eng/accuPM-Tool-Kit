import { useOutletContext } from 'react-router-dom'
import type { WbProject } from '../data-workbench/lib/types'

export interface ProjectOutletContext {
  project: WbProject
  refreshProject: () => Promise<void>
}

/** Read the resolved project provided by ProjectShell via <Outlet context>. */
export function useProjectContext(): ProjectOutletContext {
  return useOutletContext<ProjectOutletContext>()
}
