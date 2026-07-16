#!/usr/bin/env node
/**
 * checkin-nudge.mjs — Stop-hook nudge (NOT a gate).
 *
 * If a project under projects/ has uncommitted changes newer than its
 * checkpoints/session-checkpoint.md (or the checkpoint is missing), emit one
 * {"decision":"block"} JSON asking for a /checkin — at most once per project
 * per day (marker files under os.tmpdir()/accupm-checkin-nudge/). Every other
 * path is silent exit 0. ACCUPM_CHECKIN_NUDGE=off disables it entirely.
 * Wrapped in try/catch: this script must never crash or block the hook.
 */
import { execFileSync } from 'node:child_process'
import { statSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import os from 'node:os'

try {
  if ((process.env.ACCUPM_CHECKIN_NUDGE || '').toLowerCase() === 'off') process.exit(0)

  // Hook cwd is not guaranteed — resolve the repo root from this file's location.
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

  const out = execFileSync('git', ['status', '--porcelain', '--', 'projects/'], {
    cwd: repoRoot,
    encoding: 'utf8',
    timeout: 5000,
    windowsHide: true,
  })

  // slug -> max mtime (ms) of its changed files
  const touched = new Map()
  for (const line of out.split('\n')) {
    if (!line.trim()) continue
    let p = line.slice(3)
    const arrow = p.indexOf(' -> ') // rename: keep the new path
    if (arrow !== -1) p = p.slice(arrow + 4)
    p = p.replace(/^"|"$/g, '') // git quotes paths with special chars
    const m = /^projects\/([^/]+)\//.exec(p)
    if (!m) continue
    const slug = m[1]
    if (slug === '_db-export') continue
    let mtime = 0
    try {
      mtime = statSync(path.join(repoRoot, p)).mtimeMs
    } catch {
      /* deleted file — counts as touched with mtime 0 */
    }
    touched.set(slug, Math.max(touched.get(slug) || 0, mtime))
  }

  const today = new Date().toISOString().slice(0, 10)
  const markerDir = path.join(os.tmpdir(), 'accupm-checkin-nudge')

  for (const [slug, maxMtime] of touched) {
    const checkpoint = path.join(repoRoot, 'projects', slug, 'checkpoints', 'session-checkpoint.md')
    let cpMtime = -1 // missing checkpoint always loses the comparison
    try {
      cpMtime = statSync(checkpoint).mtimeMs
    } catch {
      /* missing */
    }
    if (cpMtime >= maxMtime) continue // checkpoint is current for this project

    const marker = path.join(markerDir, `${slug}-${today}`)
    if (existsSync(marker)) continue // already nudged today

    mkdirSync(markerDir, { recursive: true })
    writeFileSync(marker, '')
    process.stdout.write(
      JSON.stringify({
        decision: 'block',
        reason:
          `projects/${slug} changed but checkpoints/session-checkpoint.md wasn't updated — ` +
          `run /checkin (or update the checkpoint) before stopping. ` +
          `This nudge fires once per project per day.`,
      }),
    )
    process.exit(0) // one nudge per stop
  }
} catch {
  /* never crash the hook */
}
process.exit(0)
