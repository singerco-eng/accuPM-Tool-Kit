#!/usr/bin/env node
/**
 * export-evals.mjs — flatten the POC research dataset (docs/POC-CHARTER.md):
 *   1. every projects/<slug>/checkpoints/evals.json → one row per eval entry
 *   2. every projects/<slug>/project.json presentations[] entry → one deck row
 *      (intent, audience, status, layout histogram from the .deck.json,
 *      feedback notes) — the slide-types-by-intent dataset.
 *
 * Zero deps. Usage:
 *   node tools/export-evals.mjs [out.csv]
 *
 * Default outputs at <repo-root>: evals-export.csv/.json + decks-export.csv/.json.
 * All fields are defensive-parsed; malformed files are reported and skipped,
 * never fatal.
 */
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const csvPath = path.resolve(process.cwd(), process.argv[2] || path.join(repoRoot, 'evals-export.csv'))
const jsonPath = csvPath.replace(/\.csv$/i, '') + '.json'

const METRIC_KEYS = [
  'sqlAttempts',
  'sqlCorrections',
  'deckRevisions',
  'connectorFetches',
  'connectorCacheHits',
  'questionsAsked',
  'guideInvocations',
]
const PM_KEYS = ['useful', 'confidence', 'rework', 'timeSavedEstimate', 'notes']

const COLUMNS = [
  'projectSlug',
  'date',
  'session',
  'stages',
  ...METRIC_KEYS,
  ...PM_KEYS.map((k) => `pm.${k}`),
  'notes',
]

const isRecord = (v) => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v) => (typeof v === 'string' ? v : '')
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : '')

/** Flatten one evals.json entry (schema v1, all fields defensive) to a row object. */
function flattenEntry(projectSlug, entry) {
  const e = isRecord(entry) ? entry : {}
  const metrics = isRecord(e.metrics) ? e.metrics : {}
  const pm = isRecord(e.pm) ? e.pm : {}
  const stages = Array.isArray(e.stage) ? e.stage.filter((s) => typeof s === 'string') : []
  const row = {
    projectSlug,
    date: str(e.date),
    session: str(e.session),
    stages: stages.join('|'),
    notes: str(e.notes),
  }
  for (const k of METRIC_KEYS) row[k] = num(metrics[k])
  row['pm.useful'] = num(pm.useful)
  row['pm.confidence'] = num(pm.confidence)
  row['pm.rework'] = str(pm.rework)
  row['pm.timeSavedEstimate'] = str(pm.timeSavedEstimate)
  row['pm.notes'] = str(pm.notes)
  return row
}

function csvCell(v) {
  const s = String(v ?? '')
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
}

// --- scan ------------------------------------------------------------------
const projectsDir = path.join(repoRoot, 'projects')
const rows = []
const perProject = new Map()

const slugs = readdirSync(projectsDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort()

for (const slug of slugs) {
  const file = path.join(projectsDir, slug, 'checkpoints', 'evals.json')
  if (!existsSync(file)) continue
  let parsed
  try {
    parsed = JSON.parse(readFileSync(file, 'utf8'))
  } catch (err) {
    console.error(`skipping ${slug}: evals.json is not valid JSON (${err.message})`)
    continue
  }
  if (!Array.isArray(parsed)) {
    console.error(`skipping ${slug}: evals.json is not an array`)
    continue
  }
  for (const entry of parsed) rows.push(flattenEntry(slug, entry))
  perProject.set(slug, parsed.length)
}

// --- decks table (slide-types-by-intent dataset) -----------------------------
const DECK_COLUMNS = [
  'projectSlug',
  'deckSlug',
  'name',
  'intent',
  'audience',
  'status',
  'updatedAt',
  'slideCount',
  'layoutHistogram',
  'feedbackCount',
  'feedbackNotes',
]

const deckRows = []
for (const slug of slugs) {
  const manifestPath = path.join(projectsDir, slug, 'project.json')
  if (!existsSync(manifestPath)) continue
  let manifest
  try {
    manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  } catch (err) {
    console.error(`skipping ${slug} decks: project.json is not valid JSON (${err.message})`)
    continue
  }
  const presentations = Array.isArray(manifest?.presentations) ? manifest.presentations : []
  for (const p of presentations) {
    if (!isRecord(p) || typeof p.file !== 'string') continue
    const deckSlug = str(p.slug) || (p.file.split('/').pop() ?? '').replace(/\.deck\.json$/i, '')
    // Layout histogram from the slides file: 'layout:count' pairs, sorted desc.
    let slides = []
    const deckPath = path.join(projectsDir, slug, p.file)
    if (existsSync(deckPath)) {
      try {
        const parsedDeck = JSON.parse(readFileSync(deckPath, 'utf8'))
        if (Array.isArray(parsedDeck)) slides = parsedDeck
      } catch (err) {
        console.error(`  ${slug}/${deckSlug}: unreadable deck file (${err.message})`)
      }
    }
    const counts = new Map()
    for (const s of slides) {
      const layout = isRecord(s) ? str(s.layout) : ''
      if (layout) counts.set(layout, (counts.get(layout) ?? 0) + 1)
    }
    const histogram = [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([layout, n]) => `${layout}:${n}`)
      .join('|')
    const feedback = Array.isArray(p.feedback)
      ? p.feedback.filter((f) => isRecord(f) && typeof f.note === 'string')
      : []
    deckRows.push({
      projectSlug: slug,
      deckSlug,
      name: str(p.name),
      intent: str(p.intent),
      audience: str(p.audience),
      status: str(p.status),
      updatedAt: str(p.updatedAt),
      slideCount: slides.length,
      layoutHistogram: histogram,
      feedbackCount: feedback.length,
      feedbackNotes: feedback.map((f) => `${str(f.date)}: ${f.note}`).join(' | '),
    })
  }
}

// --- write -----------------------------------------------------------------
const decksCsvPath = path.join(path.dirname(csvPath), 'decks-export.csv')
const decksJsonPath = path.join(path.dirname(csvPath), 'decks-export.json')

const csv = [COLUMNS.join(',')]
  .concat(rows.map((r) => COLUMNS.map((c) => csvCell(r[c])).join(',')))
  .join('\n') + '\n'
writeFileSync(csvPath, csv, 'utf8')
writeFileSync(jsonPath, JSON.stringify(rows, null, 2) + '\n', 'utf8')

const decksCsv = [DECK_COLUMNS.join(',')]
  .concat(deckRows.map((r) => DECK_COLUMNS.map((c) => csvCell(r[c])).join(',')))
  .join('\n') + '\n'
writeFileSync(decksCsvPath, decksCsv, 'utf8')
writeFileSync(decksJsonPath, JSON.stringify(deckRows, null, 2) + '\n', 'utf8')

// --- report ----------------------------------------------------------------
console.log(`${rows.length} eval ${rows.length === 1 ? 'entry' : 'entries'} exported`)
console.log(`  csv:  ${csvPath}`)
console.log(`  json: ${jsonPath}`)
if (perProject.size === 0) {
  console.log('no evals.json files found under projects/*/checkpoints/ — exported headers only')
} else {
  for (const [slug, n] of perProject) console.log(`  ${slug}: ${n}`)
}
console.log(`${deckRows.length} deck ${deckRows.length === 1 ? 'row' : 'rows'} exported`)
console.log(`  csv:  ${decksCsvPath}`)
console.log(`  json: ${decksJsonPath}`)
