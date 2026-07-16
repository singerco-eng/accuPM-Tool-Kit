import { useNavigate } from 'react-router-dom'
import { FolderKanban, Presentation, ArrowRight } from 'lucide-react'
import { Card } from '../components/Card'

const areas = [
  {
    title: 'Projects',
    description: 'Customer- and feature-oriented workspaces. Each project organizes its data workbench, documents, and presentations.',
    to: '/projects',
    icon: FolderKanban,
  },
  {
    title: 'Slide layouts',
    description: 'Live gallery of every presentation slide layout, rendered with sample props.',
    to: '/projects/gallery',
    icon: Presentation,
  },
]

export default function HubHomePage() {
  const navigate = useNavigate()

  return (
    <main className="mx-auto max-w-[960px] px-10 py-14">
      <div className="mb-10">
        <h1 className="accu-text-display-md font-bold mb-2" style={{ color: 'var(--accu-blue-dark)' }}>
          AccuLynx PM Toolkit
        </h1>
        <p className="accu-text-body-lg" style={{ color: 'var(--accu-gray-6)' }}>
          A local-first workbench for product managers — data analysis, documents, and presentations in one place.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {areas.map((area) => {
          const Icon = area.icon
          return (
            <Card
              key={area.to}
              interactive
              padding="lg"
              onClick={() => navigate(area.to)}
              role="link"
              aria-label={area.title}
            >
              <div className="flex items-start gap-4">
                <div
                  className="flex items-center justify-center shrink-0 rounded-lg"
                  style={{ width: '44px', height: '44px', background: 'var(--accu-light-blue)', color: 'var(--accu-primary-blue)' }}
                >
                  <Icon size={22} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h2 className="accu-text-body-lg font-bold" style={{ color: 'var(--accu-black)' }}>
                      {area.title}
                    </h2>
                    <ArrowRight size={16} style={{ color: 'var(--accu-primary-blue)' }} />
                  </div>
                  <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>
                    {area.description}
                  </p>
                </div>
              </div>
            </Card>
          )
        })}
      </div>
    </main>
  )
}
