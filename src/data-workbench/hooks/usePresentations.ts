import { useCallback, useEffect, useState } from 'react'
import {
  listProjects,
  readDeck,
  updateManifest,
  writeDeck,
} from '../../lib/projectStore'
import {
  loadProjectManifest,
  type ManifestDeckFeedback,
  type ManifestPresentation,
} from '../lib/projectManifest'
import type { PresentationStatus, Slide } from '../lib/types'

export interface UsePresentationsFilter {
  /** Project slug (disk world: slug IS the key). */
  projectSlug?: string | null
  /**
   * Legacy alias kept for old call sites — interpreted as the project SLUG
   * (uuid keys died with Owner Decision D1). Prefer `projectSlug`.
   */
  projectId?: string | null
}

/**
 * One deck as listed from disk: metadata from project.json `presentations[]`
 * plus the slides loaded from its `.deck.json`. Field names keep the old
 * WbPresentation row shape (id/slug/title/deck/status/updated_at) so existing
 * consumers (e.g. ProjectOverviewPage) keep working — `id` is now the deck slug.
 */
export interface PresentationEntry {
  /** Deck slug — doubles as the stable key (uuid ids died). */
  id: string
  /** Owning project slug. */
  project_id: string
  title: string
  slug: string
  /** Manifest-relative path of the slides file, e.g. 'presentations/x.deck.json'. */
  file: string
  /** Ordered slides loaded from disk (missing file → []). */
  deck: Slide[]
  status: PresentationStatus
  /** ISO timestamp of the last builder save ('' when the manifest has none). */
  updated_at: string
  /** Free-text deck intent captured at creation (agent-led; never an enum). */
  intent?: string
  /** Free-text audience, e.g. 'execs'. */
  audience?: string
  /** Append-only "how did it land" review notes. */
  feedback: ManifestDeckFeedback[]
}

export interface SavePresentationFields {
  /** Deck slug: existing slug = update; new slug = create (upsert-by-slug). */
  slug: string
  title: string
  deck?: Slide[]
  status?: PresentationStatus
}

/** Filename stem of a deck file: 'presentations/exec-brief.deck.json' → 'exec-brief'. */
function deckSlugFromFile(file: string): string {
  const base = file.split('/').pop() ?? file
  return base.replace(/\.deck\.json$/i, '')
}

function entrySlug(p: ManifestPresentation): string {
  return p.slug ?? deckSlugFromFile(p.file)
}

async function loadEntries(projectSlug: string): Promise<PresentationEntry[]> {
  const manifest = await loadProjectManifest(projectSlug)
  return buildEntries(projectSlug, manifest.presentations)
}

async function buildEntries(
  projectSlug: string,
  presentations: ManifestPresentation[],
): Promise<PresentationEntry[]> {
  return Promise.all(
    presentations.map(async (p): Promise<PresentationEntry> => {
      const slug = entrySlug(p)
      const slides = await readDeck(projectSlug, p.file) // missing file → []
      return {
        id: slug,
        project_id: projectSlug,
        title: p.name ?? slug,
        slug,
        file: p.file,
        deck: slides,
        status: p.status === 'ready' ? 'ready' : 'draft',
        updated_at: p.updatedAt ?? '',
        intent: p.intent,
        audience: p.audience,
        feedback: p.feedback ?? [],
      }
    }),
  )
}

/** The raw (unvalidated) presentations[] of a manifest object, defensively. */
function rawPresentations(manifest: Record<string, unknown>): Record<string, unknown>[] {
  const raw = manifest.presentations
  return Array.isArray(raw)
    ? raw.filter((p): p is Record<string, unknown> => Boolean(p) && typeof p === 'object')
    : []
}

function rawEntrySlug(p: Record<string, unknown>): string {
  if (typeof p.slug === 'string' && p.slug) return p.slug
  return typeof p.file === 'string' ? deckSlugFromFile(p.file) : ''
}

/**
 * Lists a project's decks from disk — metadata from project.json
 * `presentations[]`, slides from `presentations/<slug>.deck.json` — and exposes
 * save/delete. Decks are bidirectionally disk-native: save PUTs the slides file
 * and splices the manifest entry (name/status/updatedAt); delete removes ONLY
 * the manifest entry (the file stays behind as a safe orphan). Pass no slug to
 * list every deck across all projects (unscoped).
 */
export function usePresentations({ projectSlug, projectId }: UsePresentationsFilter = {}) {
  const slug = projectSlug ?? projectId ?? null
  const [presentations, setPresentations] = useState<PresentationEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      let entries: PresentationEntry[]
      if (slug != null) {
        entries = await loadEntries(slug)
      } else {
        const projects = await listProjects()
        const perProject = await Promise.all(
          projects.map((p) => buildEntries(p.slug, p.manifest.presentations)),
        )
        entries = perProject.flat()
      }
      // Newest first, matching the old `order by updated_at desc` list.
      entries.sort((a, b) => b.updated_at.localeCompare(a.updated_at))
      setPresentations(entries)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
    setLoading(false)
  }, [slug])

  useEffect(() => {
    void refresh()
  }, [refresh])

  /** Re-read one deck's slides fresh from disk (by deck slug). Missing → []. */
  const loadDeck = useCallback(
    async (deckSlug: string): Promise<Slide[]> => {
      if (slug == null) throw new Error('loadDeck requires a project-scoped hook')
      const manifest = await loadProjectManifest(slug)
      const entry = manifest.presentations.find((p) => entrySlug(p) === deckSlug)
      if (!entry) return []
      return readDeck(slug, entry.file)
    },
    [slug],
  )

  const savePresentation = useCallback(
    async (fields: SavePresentationFields): Promise<PresentationEntry> => {
      if (slug == null) throw new Error('savePresentation requires a project-scoped hook')
      const now = new Date().toISOString()

      // Resolve the slides file: the existing manifest entry's, else the
      // canonical presentations/<deck-slug>.deck.json for a new deck.
      const manifest = await loadProjectManifest(slug)
      const existing = manifest.presentations.find((p) => entrySlug(p) === fields.slug)
      const file = existing?.file ?? `presentations/${fields.slug}.deck.json`

      // 1. Slides file first (a manifest entry may briefly precede its file,
      //    never the reverse). New decks always get a file, even an empty one.
      if (fields.deck !== undefined || !existing) {
        await writeDeck(slug, file, fields.deck ?? [])
      }

      // 2. Splice the metadata into project.json presentations[] (raw
      //    read-splice-write: unknown keys on the entry are preserved).
      await updateManifest(slug, (raw) => {
        const list = rawPresentations(raw)
        const idx = list.findIndex((p) => rawEntrySlug(p) === fields.slug)
        if (idx >= 0) {
          const entry = list[idx]
          entry.slug = fields.slug
          entry.name = fields.title
          if (fields.status !== undefined) entry.status = fields.status
          entry.updatedAt = now
        } else {
          list.push({
            slug: fields.slug,
            name: fields.title,
            file,
            status: fields.status ?? 'draft',
            updatedAt: now,
          })
        }
        raw.presentations = list
      })

      await refresh()
      const slides = fields.deck ?? (existing ? await readDeck(slug, file) : [])
      return {
        id: fields.slug,
        project_id: slug,
        title: fields.title,
        slug: fields.slug,
        file,
        deck: slides,
        status: fields.status ?? (existing?.status === 'ready' ? 'ready' : 'draft'),
        updated_at: now,
        intent: existing?.intent,
        audience: existing?.audience,
        feedback: existing?.feedback ?? [],
      }
    },
    [slug, refresh],
  )

  /**
   * Delete = remove the manifest entry ONLY. The .deck.json stays on disk as an
   * orphan (safe: nothing lists it without a manifest entry). `deckSlug` is the
   * deck slug (which is also the entry `id`).
   */
  const deletePresentation = useCallback(
    async (deckSlug: string) => {
      if (slug == null) throw new Error('deletePresentation requires a project-scoped hook')
      await updateManifest(slug, (raw) => {
        raw.presentations = rawPresentations(raw).filter((p) => rawEntrySlug(p) !== deckSlug)
      })
      await refresh()
    },
    [slug, refresh],
  )

  return { presentations, loading, error, refresh, loadDeck, savePresentation, deletePresentation }
}
