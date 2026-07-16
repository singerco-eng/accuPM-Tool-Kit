#!/usr/bin/env node
/**
 * load-uservoice.mjs — ingest a manual UserVoice suggestions export into the
 * projects/uservoice/ source project (the "snapshot connector" pattern,
 * context/AGENT-CONTRACT.md).
 *
 * Usage:
 *   node tools/load-uservoice.mjs <path-to-export.csv>
 *
 * Scrub policy (owner-locked 2026-07-16): all email-address columns and
 * Account Revenue are dropped before anything is written into the repo —
 * names + account names carry identity; revenue comes from the source DB
 * (vwPCAMRRBillingSummary), never from UserVoice. Email addresses typed
 * inside free text (idea/feedback descriptions) are masked to
 * "[email removed]" — no email address survives into the repo.
 *
 * Outputs (overwrite on refresh):
 *   projects/uservoice/connectors/uservoice/<date>-suggestions.csv  (scrubbed, full grain)
 *   projects/uservoice/analysis-outputs/uv-ideas.csv                (one row per idea)
 *   projects/uservoice/analysis-outputs/uv-feedback.csv             (one row per feedback record)
 *
 * After a refresh: register the new snapshot in project.json connectors[]
 * (bump fetchedAt, mark the previous snapshot's entry trust.stale) and run
 * "Sync project" in the app to re-ingest the uv__ tables.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import Papa from 'papaparse'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const projectDir = path.join(repoRoot, 'projects', 'uservoice')

const input = process.argv[2]
if (!input) {
  console.error('usage: node tools/load-uservoice.mjs <path-to-uservoice-export.csv>')
  process.exit(1)
}

// Snapshot date from the export filename (e.g. 2026-07-16_194922-suggestions.csv), else today is unknowable — require it.
const dateMatch = path.basename(input).match(/(\d{4}-\d{2}-\d{2})/)
if (!dateMatch) {
  console.error('export filename must contain a YYYY-MM-DD date (UserVoice exports do by default)')
  process.exit(1)
}
const snapshotDate = dateMatch[1]

const SCRUB_COLUMNS = [
  'Idea Creator Email Address',
  'User Email Address',
  'Public Status Creator Email Address',
  'Feedback Captured By Email Address',
  'Account Revenue',
]

const IDEA_COLUMNS = [
  'Idea ID',
  'Idea Title',
  'Idea Description',
  'Portal URL',
  'Votes',
  'Voters Count',
  'Voting Accounts Count',
  'Comments Count',
  'Requests Count',
  'Labels',
  'Public Status Name',
  'Last Updated Timestamp',
  'Forum Name',
  'Category Name',
  'Parent ID',
]

const FEEDBACK_COLUMNS = [
  'Feedback ID',
  'Idea ID',
  'Idea Title',
  'Feedback Description',
  'User Name',
  'Account Name',
  'Account Type',
  'Feedback Captured By',
  'Feedback Captured Team',
  'Created Timestamp',
]

// --- parse (BOM-stripped; papaparse handles quoted multiline descriptions) ---
const raw = readFileSync(input, 'utf8').replace(/^﻿/, '')
const parsed = Papa.parse(raw, { header: true, skipEmptyLines: true })
if (parsed.errors.length > 0) {
  // Row-level errors are tolerable (report); a config-level error is not.
  const fatal = parsed.errors.filter((e) => e.row === undefined)
  for (const e of parsed.errors.slice(0, 5)) console.error(`parse warning: ${e.message} (row ${e.row})`)
  if (fatal.length > 0) process.exit(1)
}
const rows = parsed.data
const inputColumns = parsed.meta.fields ?? []
const keptColumns = inputColumns.filter((c) => !SCRUB_COLUMNS.includes(c))

const missing = [...IDEA_COLUMNS, ...FEEDBACK_COLUMNS].filter((c) => !inputColumns.includes(c))
if (missing.length > 0) {
  console.error(`export is missing expected columns: ${missing.join(', ')} — is this a suggestions export?`)
  process.exit(1)
}

// --- derive ------------------------------------------------------------------
// Mask emails typed inside free text — the export's descriptions contain them.
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g
let maskedCount = 0
const mask = (v) => {
  if (typeof v !== 'string' || !v.includes('@')) return v ?? ''
  return v.replace(EMAIL_RE, () => {
    maskedCount += 1
    return '[email removed]'
  })
}
const pick = (row, columns) => Object.fromEntries(columns.map((c) => [c, mask(row[c])]))

const ideasById = new Map()
for (const row of rows) {
  const id = row['Idea ID']
  if (id && !ideasById.has(id)) ideasById.set(id, pick(row, IDEA_COLUMNS))
}
const feedback = rows.filter((r) => r['Feedback ID']).map((r) => pick(r, FEEDBACK_COLUMNS))

// --- write -------------------------------------------------------------------
const connectorsDir = path.join(projectDir, 'connectors', 'uservoice')
const outputsDir = path.join(projectDir, 'analysis-outputs')
mkdirSync(connectorsDir, { recursive: true })
mkdirSync(outputsDir, { recursive: true })

const scrubbedPath = path.join(connectorsDir, `${snapshotDate}-suggestions.csv`)
writeFileSync(scrubbedPath, Papa.unparse(rows.map((r) => pick(r, keptColumns)), { columns: keptColumns }) + '\n', 'utf8')
const ideasPath = path.join(outputsDir, 'uv-ideas.csv')
writeFileSync(ideasPath, Papa.unparse([...ideasById.values()], { columns: IDEA_COLUMNS }) + '\n', 'utf8')
const feedbackPath = path.join(outputsDir, 'uv-feedback.csv')
writeFileSync(feedbackPath, Papa.unparse(feedback, { columns: FEEDBACK_COLUMNS }) + '\n', 'utf8')

console.log(`snapshot ${snapshotDate}: ${rows.length} input rows · ${maskedCount} in-text emails masked`)
console.log(`  scrubbed  -> ${scrubbedPath} (${keptColumns.length}/${inputColumns.length} columns kept)`)
console.log(`  uv__ideas -> ${ideasPath} (${ideasById.size} ideas)`)
console.log(`  uv__feedback -> ${feedbackPath} (${feedback.length} feedback records)`)
