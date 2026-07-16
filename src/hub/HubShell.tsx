import { Outlet } from 'react-router-dom'
import HubTopNav from './HubTopNav'

export default function HubShell() {
  return (
    <div className="min-h-screen" style={{ background: 'var(--accu-gray-bg)' }}>
      <HubTopNav />
      <Outlet />
    </div>
  )
}
