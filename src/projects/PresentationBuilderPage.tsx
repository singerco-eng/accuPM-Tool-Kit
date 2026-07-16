import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ChevronDown, ChevronUp, Play, Plus, Save, Trash2 } from 'lucide-react'
import { Announcement } from '../components/Announcement'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { SelectMenu } from '../components/SelectMenu'
import { TextInput } from '../components/TextInput'
import { usePresentations, type PresentationEntry } from '../data-workbench/hooks/usePresentations'
import type { PresentationStatus, Slide, SlideLayout } from '../data-workbench/lib/types'
import { renderSlide, SlideStage } from '../presentations'
import { useProjectContext } from './ProjectContext'
import { layoutName, layoutOptionsForProject, newSlide, slideSummary } from './presentationDeck'
import { SlidePropsForm } from './SlidePropsForm'

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft' },
  { value: 'ready', label: 'Ready' },
]

export default function PresentationBuilderPage() {
  const navigate = useNavigate()
  const { project } = useProjectContext()
  const { deckSlug = '' } = useParams()
  const { presentations, loading, error, savePresentation } = usePresentations({ projectSlug: project.slug })

  const deck = useMemo<PresentationEntry | undefined>(
    () => presentations.find((p) => p.slug === deckSlug),
    [presentations, deckSlug],
  )

  const [title, setTitle] = useState('')
  const [status, setStatus] = useState<PresentationStatus>('draft')
  const [slides, setSlides] = useState<Slide[]>([])
  const [activeIndex, setActiveIndex] = useState(0)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [addLayout, setAddLayout] = useState<SlideLayout | ''>('')

  // Canon layouts + this project's own bespoke layouts; other projects' scoped
  // layouts never appear as add options (existing slides still render).
  const layoutOptions = useMemo(() => layoutOptionsForProject(project.slug), [project.slug])

  // Seed local editing state once per loaded deck.
  const seededId = useRef<string | null>(null)
  useEffect(() => {
    if (!deck || seededId.current === deck.id) return
    seededId.current = deck.id
    setTitle(deck.title)
    setStatus(deck.status)
    setSlides(Array.isArray(deck.deck) ? deck.deck : [])
    setActiveIndex(0)
    setDirty(false)
  }, [deck])

  const activeSlide = slides[activeIndex]

  const mutate = (next: Slide[], nextActive = activeIndex) => {
    setSlides(next)
    setActiveIndex(Math.max(0, Math.min(nextActive, next.length - 1)))
    setDirty(true)
  }

  const updateActiveProps = (props: Record<string, unknown>) => {
    if (!activeSlide) return
    mutate(slides.map((s, i) => (i === activeIndex ? { ...s, props } : s)))
  }

  const addSlide = (layout: SlideLayout) => {
    const next = [...slides, newSlide(layout)]
    mutate(next, next.length - 1)
  }

  const removeSlide = (index: number) => {
    mutate(slides.filter((_, i) => i !== index), index > 0 ? index - 1 : 0)
  }

  const moveSlide = (index: number, dir: -1 | 1) => {
    const target = index + dir
    if (target < 0 || target >= slides.length) return
    const next = [...slides]
    ;[next[index], next[target]] = [next[target], next[index]]
    mutate(next, target)
  }

  const persist = async (): Promise<boolean> => {
    if (!deck) return false
    setSaving(true)
    setSaveError(null)
    try {
      // Upsert-by-slug: the deck file is PUT whole, then the manifest entry
      // (name/status/updatedAt) is spliced into project.json.
      await savePresentation({
        title: title.trim() || deck.title,
        slug: deck.slug,
        deck: slides,
        status,
      })
      setDirty(false)
      return true
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : String(err))
      return false
    } finally {
      setSaving(false)
    }
  }

  const present = async () => {
    if (dirty) {
      const ok = await persist()
      if (!ok) return
    }
    navigate(`/present/${project.slug}/${deckSlug}`)
  }

  const backToList = () => navigate(`/projects/${project.slug}/presentations`)

  if (loading && !deck) {
    return (
      <div className="mx-auto max-w-[1400px] px-10 py-8">
        <p className="accu-text-body-md" style={{ color: 'var(--accu-gray-6)' }}>Loading presentation…</p>
      </div>
    )
  }

  if (!deck) {
    return (
      <div className="mx-auto max-w-[960px] px-10 py-10 space-y-4">
        <Announcement
          variant="error"
          title="Presentation not found"
          message={error ?? `No deck matches “${deckSlug}” in this project.`}
        />
        <Button variant="outline" iconLeft={<ArrowLeft size={16} />} onClick={backToList}>
          Back to presentations
        </Button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[1500px] px-8 py-6 space-y-5">
      {/* Header bar */}
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="text" size="sm" iconLeft={<ArrowLeft size={16} />} onClick={backToList}>
          Presentations
        </Button>
        <div className="min-w-[240px] flex-1">
          <TextInput
            value={title}
            onChange={(e) => {
              setTitle(e.currentTarget.value)
              setDirty(true)
            }}
            placeholder="Presentation title"
          />
        </div>
        <div className="w-[140px]">
          <SelectMenu
            options={STATUS_OPTIONS}
            value={status}
            onChange={(v) => {
              setStatus(v as PresentationStatus)
              setDirty(true)
            }}
          />
        </div>
        <Button variant="outline" iconLeft={<Play size={16} />} onClick={() => void present()} disabled={saving}>
          Present
        </Button>
        <Button iconLeft={<Save size={16} />} onClick={() => void persist()} disabled={saving || !dirty}>
          {saving ? 'Saving…' : dirty ? 'Save' : 'Saved'}
        </Button>
      </div>

      {saveError ? <Announcement variant="error" title="Save failed" message={saveError} onDismiss={() => setSaveError(null)} /> : null}

      <div className="flex items-start gap-6">
        {/* Slide list */}
        <aside className="w-[280px] shrink-0 space-y-3">
          <div className="space-y-2">
            {slides.map((slide, i) => (
              <Card
                key={slide.id}
                variant="default"
                selected={i === activeIndex}
                interactive
                onClick={() => setActiveIndex(i)}
                className="px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full accu-text-body-sm font-bold"
                    style={{ background: 'var(--accu-gray-1)', color: 'var(--accu-gray-6)' }}
                  >
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate accu-text-body-md font-bold" style={{ color: 'var(--accu-black)' }}>
                      {slideSummary(slide)}
                    </p>
                    <p className="truncate accu-text-body-sm" style={{ color: 'var(--accu-gray-5)' }}>
                      {layoutName(slide.layout)}
                    </p>
                  </div>
                  <div className="flex flex-col">
                    <button
                      type="button"
                      aria-label="Move up"
                      className="text-[var(--accu-gray-4)] hover:text-[var(--accu-primary-blue)] disabled:opacity-30"
                      disabled={i === 0}
                      onClick={(e) => {
                        e.stopPropagation()
                        moveSlide(i, -1)
                      }}
                    >
                      <ChevronUp size={16} />
                    </button>
                    <button
                      type="button"
                      aria-label="Move down"
                      className="text-[var(--accu-gray-4)] hover:text-[var(--accu-primary-blue)] disabled:opacity-30"
                      disabled={i === slides.length - 1}
                      onClick={(e) => {
                        e.stopPropagation()
                        moveSlide(i, 1)
                      }}
                    >
                      <ChevronDown size={16} />
                    </button>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete slide"
                    className="text-[var(--accu-gray-4)] hover:text-[var(--accu-red)]"
                    onClick={(e) => {
                      e.stopPropagation()
                      removeSlide(i)
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </Card>
            ))}
            {slides.length === 0 ? (
              <p className="accu-text-body-sm" style={{ color: 'var(--accu-gray-5)' }}>
                No slides yet. Add one below.
              </p>
            ) : null}
          </div>

          <div className="flex items-end gap-2">
            <div className="flex-1">
              <SelectMenu
                label="Add slide"
                placeholder="Pick a layout"
                options={layoutOptions}
                value={addLayout}
                onChange={(v) => setAddLayout(v as SlideLayout)}
              />
            </div>
            <Button
              size="sm"
              iconLeft={<Plus size={14} />}
              disabled={!addLayout}
              onClick={() => {
                if (addLayout) addSlide(addLayout)
                setAddLayout('')
              }}
            >
              Add
            </Button>
          </div>
        </aside>

        {/* Preview + editor */}
        <main className="min-w-0 flex-1 space-y-5">
          {activeSlide ? (
            <>
              <div className="flex justify-center">
                <SlideStage width={640}>{renderSlide(activeSlide)}</SlideStage>
              </div>
              <Card padding="lg">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="accu-text-body-lg font-bold" style={{ color: 'var(--accu-black)' }}>
                    {layoutName(activeSlide.layout)} · Slide {activeIndex + 1}
                  </h2>
                </div>
                <SlidePropsForm slide={activeSlide} onChange={updateActiveProps} />
              </Card>
            </>
          ) : (
            <Card padding="lg">
              <p className="accu-text-body-md py-16 text-center" style={{ color: 'var(--accu-gray-5)' }}>
                Add a slide to start building this presentation.
              </p>
            </Card>
          )}
        </main>
      </div>
    </div>
  )
}
