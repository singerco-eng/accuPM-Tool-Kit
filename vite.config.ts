import {
  createReadStream,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, normalize, sep } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * Dev-only, GET-only: serve the committed repo-root context/ dir at
 * /context-files/* (e.g. the source-DB schema catalog at
 * /context-files/acculynx/table-schema.csv). Read-only by construction — no
 * write branch exists. Loopback bind is enforced server-wide (see `server.host`).
 */
function contextFilesDevServer(): Plugin {
  const root = join(__dirname, 'context')
  const contentTypeFor = (path: string): string => {
    const p = path.toLowerCase()
    if (p.endsWith('.json')) return 'application/json; charset=utf-8'
    if (p.endsWith('.csv')) return 'text/csv; charset=utf-8'
    return 'text/plain; charset=utf-8'
  }
  /** Strict containment: filePath must BE root or sit strictly under root/. */
  const isContained = (filePath: string): boolean =>
    filePath === root || filePath.startsWith(root + sep)
  return {
    name: 'context-files-dev-server',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/context-files', (req, res, next) => {
        const method = (req.method ?? 'GET').toUpperCase()
        if (method !== 'GET' && method !== 'HEAD') {
          res.statusCode = 405
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(JSON.stringify({ error: `method ${method} not allowed` }))
          return
        }
        const rel = decodeURIComponent((req.url ?? '/').split('?')[0])
        const filePath = normalize(join(root, rel))
        if (!isContained(filePath) || !existsSync(filePath) || !statSync(filePath).isFile()) {
          next()
          return
        }
        res.setHeader('Content-Type', contentTypeFor(filePath))
        res.setHeader('Content-Length', statSync(filePath).size)
        createReadStream(filePath).pipe(res)
      })
    },
  }
}

/**
 * Dev-only: serve the repo-root projects/ dir at /project-files/<slug>/* so the
 * Claude-local loop's disk layout (project.json, CSVs, pulls, research, decks)
 * is readable by the browser. This is the disk->OPFS "Sync project" read source.
 *
 * NOTE: the SPA client-routes /projects/*, so this MUST use the distinct
 * /project-files path — never /projects — to avoid shadowing the React route.
 */
function projectFilesDevServer(): Plugin {
  const root = join(__dirname, 'projects')
  const contentTypeFor = (path: string): string => {
    const p = path.toLowerCase()
    if (p.endsWith('.json')) return 'application/json; charset=utf-8'
    if (p.endsWith('.csv')) return 'text/csv; charset=utf-8'
    // Uploaded context attachments are opened via this GET path — serve real MIME
    // types so a PDF/image renders instead of showing raw bytes.
    if (p.endsWith('.pdf')) return 'application/pdf'
    if (p.endsWith('.png')) return 'image/png'
    if (p.endsWith('.jpg') || p.endsWith('.jpeg')) return 'image/jpeg'
    if (p.endsWith('.gif')) return 'image/gif'
    if (p.endsWith('.webp')) return 'image/webp'
    if (p.endsWith('.svg')) return 'image/svg+xml'
    // .md, .sql, .txt, and anything else fall back to plain text
    return 'text/plain; charset=utf-8'
  }

  // Extensions a write is allowed to target inside <slug>/context/.
  const WRITE_EXT_ALLOWLIST = new Set([
    '.md', '.txt', '.json', '.csv',
    '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.pdf',
  ])

  /** Strict containment: filePath must BE root or sit strictly under root/. */
  const isContained = (filePath: string): boolean =>
    filePath === root || filePath.startsWith(root + sep)

  const extOf = (p: string): string => {
    const base = p.split(/[\\/]/).pop() ?? p
    const dot = base.lastIndexOf('.')
    return dot >= 0 ? base.slice(dot).toLowerCase() : ''
  }

  // Project directory names (and therefore URL slugs) are lowercase kebab only.
  // Enforced on every write so a scaffold PUT cannot mint a weird directory.
  const SLUG_RE = /^[a-z0-9-]+$/
  // Deck files are `<deck-slug>.deck.json`, flat under <slug>/presentations/.
  const DECK_FILE_RE = /^[a-z0-9-]+\.deck\.json$/

  type WritableKind =
    | 'context'
    | 'manifest'
    | 'deck'
    | 'queries'
    | 'charts'
    | 'checkpoint'
    | 'analysis-output'

  /**
   * Decide whether a mutation (write/delete) may target `rel` (the decoded,
   * leading-slash path after /project-files). Returns the resolved absolute path
   * plus a discriminator, or a rejection with an HTTP status + reason.
   *
   * Writable surface (nothing else):
   *   (a) <slug>/context/**  with an extension in WRITE_EXT_ALLOWLIST
   *   (b) <slug>/project.json  (exactly — the disk contract; scaffolds a NEW
   *       project dir on first PUT, slug format + JSON-body slug both verified;
   *       the app no longer scaffolds — agents write project.json directly)
   *   (c) <slug>/presentations/<deck-slug>.deck.json  (deck slides, JSON array)
   *   (d) <slug>/queries.json   (analysis queries, JSON array)
   *   (e) <slug>/charts.json    (chart configs, JSON array)
   *   (f) <slug>/checkpoints/*.md          (session-handoff files)
   *   (g) <slug>/analysis-outputs/*.csv    (derived datasets)
   *
   * projects/registry.json is READ-ONLY by construction (a 1-segment path never
   * resolves writable).
   */
  const resolveWritable = (
    rel: string,
  ):
    | { ok: true; filePath: string; kind: WritableKind; slug: string }
    | { ok: false; status: number; reason: string } => {
    const filePath = normalize(join(root, rel))
    if (!isContained(filePath)) {
      return { ok: false, status: 403, reason: 'path escapes projects/' }
    }
    // Derive segments from the NORMALIZED path (relative to root), so any `..`
    // has already been collapsed — a raw-URL split would let `context/../CLAUDE.md`
    // slip past the context/ restriction and clobber a sibling file.
    const segments = filePath.slice(root.length).split(sep).filter(Boolean)
    if (segments.length < 2) {
      return { ok: false, status: 400, reason: 'expected /<slug>/<path>' }
    }
    const [slug, second, third] = segments
    if (!SLUG_RE.test(slug)) {
      return { ok: false, status: 400, reason: `invalid project slug "${slug}" (want [a-z0-9-]+)` }
    }
    if (segments.length === 2) {
      // (b) project.json — <slug>/project.json only, no nesting.
      if (second === 'project.json') return { ok: true, filePath, kind: 'manifest', slug }
      // (d)/(e) per-project queries/charts stores.
      if (second === 'queries.json') return { ok: true, filePath, kind: 'queries', slug }
      if (second === 'charts.json') return { ok: true, filePath, kind: 'charts', slug }
    }
    // (a) <slug>/context/** with an allowlisted extension.
    if (second === 'context' && segments.length >= 3) {
      if (!WRITE_EXT_ALLOWLIST.has(extOf(filePath))) {
        return { ok: false, status: 400, reason: `extension ${extOf(filePath)} not allowed` }
      }
      return { ok: true, filePath, kind: 'context', slug }
    }
    if (segments.length === 3) {
      // (c) <slug>/presentations/<deck-slug>.deck.json — flat, strict filename.
      if (second === 'presentations') {
        if (!DECK_FILE_RE.test(third)) {
          return { ok: false, status: 400, reason: `deck file must match <deck-slug>.deck.json, got "${third}"` }
        }
        return { ok: true, filePath, kind: 'deck', slug }
      }
      // (f) <slug>/checkpoints/*.md
      if (second === 'checkpoints') {
        if (extOf(filePath) !== '.md') {
          return { ok: false, status: 400, reason: 'checkpoints/ only accepts .md files' }
        }
        return { ok: true, filePath, kind: 'checkpoint', slug }
      }
      // (g) <slug>/analysis-outputs/*.csv
      if (second === 'analysis-outputs') {
        if (extOf(filePath) !== '.csv') {
          return { ok: false, status: 400, reason: 'analysis-outputs/ only accepts .csv files' }
        }
        return { ok: true, filePath, kind: 'analysis-output', slug }
      }
    }
    return {
      ok: false,
      status: 403,
      reason:
        'writable: <slug>/project.json, <slug>/queries.json, <slug>/charts.json, <slug>/context/**, <slug>/presentations/*.deck.json, <slug>/checkpoints/*.md, <slug>/analysis-outputs/*.csv',
    }
  }

  // Loopback hostnames the dev server legitimately answers on. A mutation whose
  // Origin resolves to anything else is cross-origin and must be rejected.
  const DEV_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]'])

  /**
   * CSRF / cross-origin guard for any disk-mutating request (PUT/POST/DELETE).
   *
   * The write surface is read as trusted orientation by the local Claude agent
   * (which holds MCP connectors + disk write), so a drive-by page must never be
   * able to plant files here. Two independent barriers, both required:
   *
   *   1. A custom `X-Requested-With` header the SPA always sets. Cross-origin
   *      "simple" requests (e.g. a `text/plain` POST, which is NOT preflighted)
   *      cannot add custom headers; adding one forces a CORS preflight that this
   *      server never green-lights, so the browser blocks the real request.
   *   2. When an `Origin` (or `Referer`) is present it must resolve to a loopback
   *      dev host — a page on evil.com cannot forge these browser-set headers.
   */
  const originHostname = (value: string | undefined): string | null => {
    if (!value) return null
    try {
      return new URL(value).hostname
    } catch {
      return null
    }
  }

  const checkMutationTrust = (
    req: import('node:http').IncomingMessage,
  ): { ok: true } | { ok: false; reason: string } => {
    // (1) SPA-only custom header — defeats simple-request CSRF.
    if (req.headers['x-requested-with'] !== 'XMLHttpRequest') {
      return { ok: false, reason: 'missing or invalid X-Requested-With header' }
    }
    // (2) Origin/Referer, when the browser supplies one, must be loopback.
    const origin = req.headers.origin
    if (typeof origin === 'string' && origin !== '' && origin !== 'null') {
      const host = originHostname(origin)
      if (host === null || !DEV_HOSTS.has(host)) {
        return { ok: false, reason: `cross-origin request from ${origin}` }
      }
    } else {
      const referer = req.headers.referer
      if (typeof referer === 'string' && referer !== '') {
        const host = originHostname(referer)
        if (host !== null && !DEV_HOSTS.has(host)) {
          return { ok: false, reason: `cross-origin request from ${referer}` }
        }
      }
    }
    return { ok: true }
  }

  // Cap the buffered write body so a runaway request can't exhaust dev-server
  // memory. Comfortably above any real note/attachment; uploads over this 413.
  const MAX_WRITE_BYTES = 25 * 1024 * 1024
  const readBody = (req: import('node:http').IncomingMessage): Promise<Buffer> =>
    new Promise((resolve, reject) => {
      const chunks: Buffer[] = []
      let total = 0
      req.on('data', (c: Buffer) => {
        total += c.length
        if (total > MAX_WRITE_BYTES) {
          reject(new Error('PAYLOAD_TOO_LARGE'))
          req.destroy()
          return
        }
        chunks.push(c)
      })
      req.on('end', () => resolve(Buffer.concat(chunks)))
      req.on('error', reject)
    })

  const sendJson = (
    res: import('node:http').ServerResponse,
    status: number,
    payload: unknown,
  ): void => {
    res.statusCode = status
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify(payload))
  }

  return {
    name: 'project-files-dev-server',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/project-files', (req, res) => {
        const method = (req.method ?? 'GET').toUpperCase()
        const rel = decodeURIComponent((req.url ?? '/').split('?')[0])

        // --- READ (GET /index.json): enumerate every project on disk as
        // [{ slug, manifest }] — slug is the directory name, manifest the parsed
        // projects/<dir>/project.json. Skips _db-export and dirs without a
        // (parseable) project.json. This replaces the old wb_projects read.
        if ((method === 'GET' || method === 'HEAD') && rel === '/index.json') {
          const entries: { slug: string; manifest: unknown }[] = []
          try {
            for (const name of readdirSync(root).sort()) {
              if (name === '_db-export') continue
              const dir = join(root, name)
              if (!statSync(dir).isDirectory()) continue
              const manifestPath = join(dir, 'project.json')
              if (!existsSync(manifestPath)) continue
              try {
                entries.push({
                  slug: name,
                  manifest: JSON.parse(readFileSync(manifestPath, 'utf-8')) as unknown,
                })
              } catch {
                // Unparseable project.json — skip the project rather than 500 the index.
              }
            }
          } catch (err) {
            sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) })
            return
          }
          res.setHeader('Cache-Control', 'no-store')
          sendJson(res, 200, entries)
          return
        }

        // --- READ (GET): strict-contained streaming of an existing file.
        // /project-files/* is EXCLUSIVELY this middleware's namespace, so a miss
        // is answered with a real 404 — never next() — otherwise Vite's SPA
        // fallback serves index.html with a 200 and a missing queries.json (the
        // "missing file means empty store" convention) reads as HTML soup.
        // Uncontained (traversal) paths get the same 404, keeping Vite's own
        // project-root static serving out of this namespace entirely.
        if (method === 'GET' || method === 'HEAD') {
          const filePath = normalize(join(root, rel))
          if (!isContained(filePath) || !existsSync(filePath) || !statSync(filePath).isFile()) {
            sendJson(res, 404, { error: `no project file at ${rel}` })
            return
          }
          res.setHeader('Content-Type', contentTypeFor(filePath))
          res.setHeader('Content-Length', statSync(filePath).size)
          createReadStream(filePath).pipe(res)
          return
        }

        // Every remaining method mutates disk. Enforce the CSRF/same-origin guard
        // BEFORE resolving a path or touching the filesystem.
        const trust = checkMutationTrust(req)
        if (!trust.ok) {
          sendJson(res, 403, { error: trust.reason })
          return
        }

        // --- DELETE: remove a context file if it exists. project.json (the
        // disk↔DB contract) is never deletable — only context/** items are.
        if (method === 'DELETE') {
          const resolved = resolveWritable(rel)
          if (!resolved.ok) {
            sendJson(res, resolved.status, { error: resolved.reason })
            return
          }
          if (resolved.kind !== 'context') {
            // Deck delete = remove the manifest entry only (the file stays as a
            // safe orphan); project.json / queries.json / charts.json are never
            // deletable — only context/** items are.
            sendJson(res, 403, { error: 'only <slug>/context/** files can be deleted' })
            return
          }
          try {
            if (existsSync(resolved.filePath)) unlinkSync(resolved.filePath)
            sendJson(res, 200, { ok: true, deleted: rel })
          } catch (err) {
            sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) })
          }
          return
        }

        // --- WRITE (PUT/POST): buffer body → validate → mkdir -p → writeFile.
        if (method === 'PUT' || method === 'POST') {
          const resolved = resolveWritable(rel)
          if (!resolved.ok) {
            sendJson(res, resolved.status, { error: resolved.reason })
            return
          }
          readBody(req)
            .then((body) => {
              // project.json is the disk↔DB contract: never corrupt it. It must be
              // valid JSON whose slug matches the URL slug BEFORE we touch disk.
              if (resolved.kind === 'manifest') {
                let parsed: unknown
                try {
                  parsed = JSON.parse(body.toString('utf-8'))
                } catch {
                  sendJson(res, 400, { error: 'project.json body is not valid JSON' })
                  return
                }
                const parsedSlug =
                  parsed && typeof parsed === 'object'
                    ? (parsed as Record<string, unknown>).slug
                    : undefined
                if (parsedSlug !== resolved.slug) {
                  sendJson(res, 400, {
                    error: `project.json slug "${String(parsedSlug)}" != url slug "${resolved.slug}"`,
                  })
                  return
                }
              }
              // Deck / queries / charts stores are JSON-array contracts: reject a
              // body that isn't a parseable JSON array BEFORE touching disk.
              if (
                resolved.kind === 'deck' ||
                resolved.kind === 'queries' ||
                resolved.kind === 'charts'
              ) {
                let parsed: unknown
                try {
                  parsed = JSON.parse(body.toString('utf-8'))
                } catch {
                  sendJson(res, 400, { error: `${resolved.kind} body is not valid JSON` })
                  return
                }
                if (!Array.isArray(parsed)) {
                  sendJson(res, 400, { error: `${resolved.kind} body must be a JSON array` })
                  return
                }
              }
              mkdirSync(dirname(resolved.filePath), { recursive: true })
              writeFileSync(resolved.filePath, body)
              sendJson(res, 200, { ok: true, written: rel, bytes: body.length })
            })
            .catch((err: unknown) => {
              const msg = err instanceof Error ? err.message : String(err)
              if (msg === 'PAYLOAD_TOO_LARGE') {
                sendJson(res, 413, { error: 'request body exceeds 25MB' })
              } else {
                sendJson(res, 500, { error: msg })
              }
            })
          return
        }

        // Any other method on the write surface is unsupported.
        sendJson(res, 405, { error: `method ${method} not allowed` })
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), contextFilesDevServer(), projectFilesDevServer()],
  // Bind the dev server to loopback only. The /project-files write endpoint is
  // dev-local by design; refusing non-loopback interfaces keeps the disk-mutating
  // surface off the LAN entirely.
  server: {
    host: '127.0.0.1',
  },
  optimizeDeps: {
    exclude: ['@duckdb/duckdb-wasm'],
  },
})
