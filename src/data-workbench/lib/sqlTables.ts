/**
 * Best-effort extraction of the table identifiers a SQL statement references.
 *
 * Used two ways (PLAN §7.4 dependency check):
 *  - at save time, to upsert `wb_query_datasets` links (query ↔ dataset);
 *  - before RUN, to warn "query needs table X which isn't synced" instead of
 *    letting DuckDB throw a bare "table not found".
 *
 * Heuristic, not a parser: it reads the identifier right after FROM / JOIN,
 * skips CTE names declared in a WITH clause, and skips table-valued function
 * calls like `read_csv_auto(...)`. Schema-qualified names and exotic syntax are
 * out of scope — a miss only means the pre-run guard stays silent (RUN still
 * surfaces the real DuckDB error), never a false block of a valid query.
 */

function stripComments(sql: string): string {
  return sql.replace(/--[^\n]*/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ')
}

export function extractReferencedTables(sql: string): string[] {
  const clean = stripComments(sql)

  // CTE names: `WITH foo AS (` or `, bar AS (` — excluded from real tables.
  const cteNames = new Set<string>()
  const cteRe = /(?:\bwith\b|,)\s+("?)([a-zA-Z_][\w$]*)\1\s+as\s*\(/gi
  let m: RegExpExecArray | null
  while ((m = cteRe.exec(clean)) !== null) cteNames.add(m[2].toLowerCase())

  // Table right after FROM / JOIN; `(?!\s*\()` skips table-function calls.
  const tables = new Set<string>()
  const tableRe = /\b(?:from|join)\s+("?)([a-zA-Z_][\w$]*)\1(?!\s*\()/gi
  while ((m = tableRe.exec(clean)) !== null) {
    const name = m[2]
    if (!cteNames.has(name.toLowerCase())) tables.add(name)
  }
  return [...tables]
}
