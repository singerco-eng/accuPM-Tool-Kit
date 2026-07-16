import { Card } from '../components/Card'

/** Placeholder for project sections that ship in a later phase. */
export default function ComingSoonPage({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-[1400px] px-10 py-8">
      <h1 className="accu-text-display-sm font-bold mb-6" style={{ color: 'var(--accu-black)' }}>
        {title}
      </h1>
      <Card>
        <Card.Body>
          <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>
            {title} for this project are coming in a later phase.
          </p>
        </Card.Body>
      </Card>
    </div>
  )
}
