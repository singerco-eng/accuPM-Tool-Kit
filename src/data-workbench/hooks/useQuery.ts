import { useCallback, useState } from 'react'
import { useWorkbench } from '../WorkbenchContext'
import type { QueryResult } from '../lib/types'

export function useQuery() {
  const { runQuery } = useWorkbench()
  const [result, setResult] = useState<QueryResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [running, setRunning] = useState(false)

  const execute = useCallback(
    async (sql: string): Promise<QueryResult | null> => {
      const trimmed = sql.trim()
      if (!trimmed) return null
      setRunning(true)
      setError(null)
      try {
        const res = await runQuery(trimmed)
        setResult(res)
        return res
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err))
        setResult(null)
        return null
      } finally {
        setRunning(false)
      }
    },
    [runQuery],
  )

  return { result, error, running, execute }
}
