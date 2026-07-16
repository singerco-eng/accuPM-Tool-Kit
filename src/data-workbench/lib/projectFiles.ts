/**
 * Client lib for the guarded, DEV-ONLY write path on the `/project-files`
 * middleware (see `projectFilesDevServer` in `vite.config.ts`).
 *
 * Disk is the source of truth: the app writes to DISK FIRST (app → disk), keeping
 * the one-way, disk-authoritative sync model (Owner Decision #5). There is NO
 * database mirror — the Context UI reads straight from disk via
 * `/project-files` (live-read). These helpers only exist under `npm run dev`; the
 * production (Vercel) build serves `/project-files` as static read-only files, so
 * writes will 404 there. That is intended ("local-first by design").
 *
 * Writable surface (enforced server-side, mirrored in docs here):
 *   - `<slug>/context/**` with an allowlisted extension
 *     (.md .txt .json .csv .png .jpg .jpeg .gif .webp .svg .pdf)
 *   - `<slug>/project.json` (exactly — the disk↔DB contract; slug is verified)
 */

import {
  PROJECT_FILES_BASE,
  projectFileUrl,
  type ManifestContextItem,
} from './projectManifest'

/**
 * Custom header the dev write endpoint requires on every mutating request. Its
 * mere presence forces a CORS preflight for any cross-origin caller (a drive-by
 * page cannot set a custom header on a non-preflighted "simple" request), so this
 * is the CSRF barrier that keeps arbitrary sites from writing under `projects/`.
 * Must match the check in `projectFilesDevServer` (vite.config.ts).
 */
const MUTATION_HEADERS: Record<string, string> = { 'X-Requested-With': 'XMLHttpRequest' }

/** Thrown when a guarded write/delete/read fails (non-2xx or transport error). */
export class ProjectFileWriteError extends Error {
  readonly status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ProjectFileWriteError'
    this.status = status
  }
}

async function errorFrom(res: Response, verb: string, url: string): Promise<ProjectFileWriteError> {
  let detail = `HTTP ${res.status}`
  try {
    const body = (await res.json()) as { error?: unknown }
    if (body && typeof body.error === 'string') detail = body.error
  } catch {
    /* non-JSON body — keep the status-only detail */
  }
  return new ProjectFileWriteError(`${verb} ${url} failed: ${detail}`, res.status)
}

/**
 * PUT a file into a project's on-disk tree via the guarded dev endpoint.
 * `relPath` is relative to `projects/<slug>/` (e.g. `context/goals.md` or
 * `context/attachments/org-chart.pdf`). `body` may be text (notes/JSON) or a
 * Blob/File (binary uploads) — written verbatim.
 */
export async function writeProjectFile(
  slug: string,
  relPath: string,
  body: string | Blob,
): Promise<void> {
  const url = projectFileUrl(slug, relPath)
  let res: Response
  try {
    res = await fetch(url, { method: 'PUT', body, headers: MUTATION_HEADERS })
  } catch (cause) {
    throw new ProjectFileWriteError(`PUT ${url} failed: ${String(cause)}`)
  }
  if (!res.ok) throw await errorFrom(res, 'PUT', url)
}

/** DELETE a file from a project's on-disk tree via the guarded dev endpoint. */
export async function deleteProjectFile(slug: string, relPath: string): Promise<void> {
  const url = projectFileUrl(slug, relPath)
  let res: Response
  try {
    res = await fetch(url, { method: 'DELETE', headers: MUTATION_HEADERS })
  } catch (cause) {
    throw new ProjectFileWriteError(`DELETE ${url} failed: ${String(cause)}`)
  }
  if (!res.ok) throw await errorFrom(res, 'DELETE', url)
}

/**
 * GET the raw `project.json` for a slug, cache-busted so a just-written copy is
 * re-read fresh (the middleware ignores the query string). Returns the parsed
 * JSON as an object; throws if missing or unparseable. Kept as raw `unknown` (not
 * a validated `ProjectManifest`) so the context helpers can splice one section
 * and write the WHOLE object back untouched — never dropping keys a stricter
 * parser would omit.
 */
export async function readProjectJson(slug: string): Promise<Record<string, unknown>> {
  const url = `${projectFileUrl(slug, 'project.json')}?t=${Date.now()}`
  let res: Response
  try {
    res = await fetch(url, { cache: 'no-store' })
  } catch (cause) {
    throw new ProjectFileWriteError(`GET ${url} failed: ${String(cause)}`)
  }
  if (!res.ok) throw await errorFrom(res, 'GET', url)
  const json = (await res.json()) as unknown
  if (!json || typeof json !== 'object' || Array.isArray(json)) {
    throw new ProjectFileWriteError(`GET ${url}: project.json root is not an object`)
  }
  return json as Record<string, unknown>
}

/**
 * GET any JSON file inside a project's on-disk tree (cache-busted). Returns the
 * parsed value, or `null` when the file does not exist (HTTP 404) — the
 * missing-file-means-empty convention the queries/charts stores rely on.
 * Throws on any other failure (network, non-404 status, unparseable JSON).
 */
export async function readProjectJsonFile(slug: string, relPath: string): Promise<unknown> {
  const url = `${projectFileUrl(slug, relPath)}?t=${Date.now()}`
  let res: Response
  try {
    res = await fetch(url, { cache: 'no-store' })
  } catch (cause) {
    throw new ProjectFileWriteError(`GET ${url} failed: ${String(cause)}`)
  }
  if (res.status === 404) return null
  if (!res.ok) throw await errorFrom(res, 'GET', url)
  try {
    return (await res.json()) as unknown
  } catch (cause) {
    throw new ProjectFileWriteError(`GET ${url}: body is not valid JSON: ${String(cause)}`)
  }
}

/** Read the current `context[]` array from a project.json object (defensive). */
function readContextArray(manifest: Record<string, unknown>): ManifestContextItem[] {
  const raw = manifest.context
  return Array.isArray(raw) ? (raw as ManifestContextItem[]) : []
}

/**
 * Register (add or replace-by-`file`) a context item in `project.json` `context[]`,
 * then write the updated manifest back to disk. Read → splice → write-through.
 * Does NOT write the item's own file — call `writeProjectFile` for that first
 * (write the note/attachment, THEN register it here).
 */
export async function upsertContextItem(
  slug: string,
  item: ManifestContextItem,
): Promise<void> {
  const manifest = await readProjectJson(slug)
  const context = readContextArray(manifest)
  const next = context.filter((c) => c.file !== item.file)
  next.push(item)
  manifest.context = next
  await writeProjectFile(slug, 'project.json', JSON.stringify(manifest, null, 2) + '\n')
}

/**
 * Remove the context item whose `file` matches from `project.json` `context[]`,
 * then write the updated manifest back. Does NOT delete the underlying file —
 * call `deleteProjectFile` for that separately if desired.
 */
export async function removeContextItem(slug: string, file: string): Promise<void> {
  const manifest = await readProjectJson(slug)
  const context = readContextArray(manifest)
  manifest.context = context.filter((c) => c.file !== file)
  await writeProjectFile(slug, 'project.json', JSON.stringify(manifest, null, 2) + '\n')
}

/** Re-exported for callers building context paths against the same base. */
export { PROJECT_FILES_BASE, projectFileUrl }
