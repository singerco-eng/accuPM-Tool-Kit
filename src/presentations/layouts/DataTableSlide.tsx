import { SlideSurface } from './primitives'

export interface DataTableSlideProps {
  title?: string
  headers: string[]
  rows: string[][]
}

/** A presentation-scaled data table. Header band + zebra rows, DS tokens. */
export function DataTableSlide({ title, headers, rows }: DataTableSlideProps) {
  return (
    <SlideSurface>
      {title ? (
        <h2 className="accu-text-display-md font-bold mb-8" style={{ color: 'var(--accu-black)' }}>
          {title}
        </h2>
      ) : null}
      <div className="min-h-0 flex-1 overflow-auto rounded-[var(--accu-radius-lg)]" style={{ border: '1px solid var(--accu-gray-2)' }}>
        <table className="w-full border-collapse" style={{ fontFamily: "'Roboto', sans-serif" }}>
          <thead>
            <tr style={{ background: 'var(--accu-gray-1)' }}>
              {headers.map((h, i) => (
                <th
                  key={i}
                  className="text-left font-bold uppercase"
                  style={{
                    color: 'var(--accu-gray-6)',
                    fontSize: 15,
                    letterSpacing: '0.06em',
                    padding: '18px 24px',
                    borderBottom: '2px solid var(--accu-gray-2)',
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r} style={{ background: r % 2 === 1 ? 'var(--accu-gray-0)' : 'var(--accu-white)' }}>
                {row.map((cell, c) => (
                  <td
                    key={c}
                    style={{
                      color: c === 0 ? 'var(--accu-black)' : 'var(--accu-gray-6)',
                      fontWeight: c === 0 ? 700 : 400,
                      fontSize: 20,
                      padding: '16px 24px',
                      borderBottom: '1px solid var(--accu-gray-1)',
                    }}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SlideSurface>
  )
}
