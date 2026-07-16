import * as duckdb from '@duckdb/duckdb-wasm'
import duckdbMvpWasm from '@duckdb/duckdb-wasm/dist/duckdb-mvp.wasm?url'
import duckdbMvpWorker from '@duckdb/duckdb-wasm/dist/duckdb-browser-mvp.worker.js?url'
import duckdbEhWasm from '@duckdb/duckdb-wasm/dist/duckdb-eh.wasm?url'
import duckdbEhWorker from '@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js?url'

// Self-hosted bundles (offline-first). mvp/eh only — the threaded coi bundle
// would require COOP/COEP headers.
const BUNDLES: duckdb.DuckDBBundles = {
  mvp: {
    mainModule: duckdbMvpWasm,
    mainWorker: duckdbMvpWorker,
  },
  eh: {
    mainModule: duckdbEhWasm,
    mainWorker: duckdbEhWorker,
  },
}

// Module-level singleton promise — survives React StrictMode double-mount.
let dbPromise: Promise<duckdb.AsyncDuckDB> | null = null

export function getDuckDB(): Promise<duckdb.AsyncDuckDB> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const bundle = await duckdb.selectBundle(BUNDLES)
      const worker = new Worker(bundle.mainWorker!)
      const logger = new duckdb.ConsoleLogger(duckdb.LogLevel.WARNING)
      const db = new duckdb.AsyncDuckDB(logger, worker)
      await db.instantiate(bundle.mainModule, bundle.pthreadWorker)
      return db
    })()
  }
  return dbPromise
}

/** Run fn with a short-lived connection; always closes it. */
export async function withConnection<T>(
  fn: (conn: duckdb.AsyncDuckDBConnection) => Promise<T>,
): Promise<T> {
  const db = await getDuckDB()
  const conn = await db.connect()
  try {
    return await fn(conn)
  } finally {
    await conn.close()
  }
}

export { duckdb }
