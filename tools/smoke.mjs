// Smoke test: boot the dev server, hit the endpoints the app depends on, kill it.
// Zero deps. Run via `npm run smoke`. Exit 0 = all checks passed.

import { spawn, execSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const PORT = 5197
const BASE = `http://127.0.0.1:${PORT}`
const READY_TIMEOUT_MS = 60_000
const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..')

let server = null

function killServer() {
  if (!server || server.exitCode !== null) return
  try {
    if (process.platform === 'win32') {
      // Kill the whole tree: npm shim -> node -> vite (and esbuild children).
      execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: 'ignore' })
    } else {
      server.kill('SIGTERM')
    }
  } catch {
    // Already gone.
  }
}

function fail(msg) {
  console.error(`SMOKE FAIL: ${msg}`)
  killServer()
  process.exit(1)
}

async function waitForReady() {
  const deadline = Date.now() + READY_TIMEOUT_MS
  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      fail(`dev server exited early with code ${server.exitCode} (is port ${PORT} free?)`)
    }
    try {
      const res = await fetch(`${BASE}/`)
      if (res.ok) return
    } catch {
      // Not up yet.
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  fail(`dev server not ready on port ${PORT} within ${READY_TIMEOUT_MS / 1000}s`)
}

async function check(name, path, verify) {
  let res
  try {
    res = await fetch(`${BASE}${path}`)
  } catch (err) {
    fail(`${name}: fetch ${path} threw: ${err.message}`)
  }
  if (res.status !== 200) fail(`${name}: GET ${path} returned ${res.status}, expected 200`)
  const body = await res.text()
  try {
    verify(body)
  } catch (err) {
    fail(`${name}: ${err.message}`)
  }
  console.log(`ok: ${name}`)
}

// One fixed command string (no interpolated args), so shell:true is safe on
// Windows where npm is a .cmd shim that plain spawn cannot exec directly.
server = spawn(`npm run dev -- --port ${PORT} --strictPort`, {
  cwd: repoRoot,
  stdio: 'ignore',
  shell: true,
})
server.on('error', (err) => fail(`failed to spawn dev server: ${err.message}`))

await waitForReady()

await check('app root', '/', (body) => {
  if (!body.includes('id="root"')) throw new Error('response does not contain the app root div')
})

await check('project index', '/project-files/index.json', (body) => {
  const parsed = JSON.parse(body)
  if (!Array.isArray(parsed)) throw new Error('index.json is not a JSON array')
  if (parsed.length < 4) throw new Error(`index.json has ${parsed.length} entries, expected >= 4`)
})

await check(
  'stonegrove deck',
  '/project-files/stonegrove-production/presentations/stonegrove-production-review.deck.json',
  (body) => {
    const parsed = JSON.parse(body)
    if (!Array.isArray(parsed)) throw new Error('deck file is not a JSON array')
  },
)

await check('schema catalog', '/context-files/acculynx/table-schema.csv', () => {})

killServer()
console.log('SMOKE PASS: all checks green')
process.exit(0)
