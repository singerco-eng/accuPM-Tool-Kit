import { Link, NavLink, useLocation } from 'react-router-dom'
import AccuLynxLogo from '../assets/acculynx-logo-reversed.svg'

const areas = [
  { label: 'Projects', to: '/projects' },
  { label: 'Slide layouts', to: '/projects/gallery' },
]

export default function HubTopNav() {
  const { pathname } = useLocation()
  const onGallery = pathname.startsWith('/projects/gallery')

  return (
    <header className="flex h-[45px] w-full items-center bg-[var(--accu-blue-dark)] sticky top-0 z-40">
      <Link to="/" className="flex items-center gap-3 px-4 h-full shrink-0 hover:bg-white/10 transition-colors">
        <img src={AccuLynxLogo} alt="AccuLynx" className="h-5 w-auto" />
        <span className="text-white accu-text-body-sm font-bold">PM Toolkit</span>
      </Link>

      <nav className="flex items-center h-full">
        {areas.map((area) => (
          <NavLink
            key={area.to}
            to={area.to}
            className={({ isActive }) => {
              // The gallery lives under /projects, so keep the two tabs mutually exclusive.
              const active = area.to === '/projects' ? isActive && !onGallery : isActive
              return `flex items-center h-full px-4 text-white accu-text-body-sm transition-colors ${
                active ? 'bg-white/15 font-bold' : 'font-normal hover:bg-white/10'
              }`
            }}
          >
            {area.label}
          </NavLink>
        ))}
      </nav>
    </header>
  )
}
