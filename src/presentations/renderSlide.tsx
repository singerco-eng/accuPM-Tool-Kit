import type { ReactNode } from 'react'
import type { Slide } from '../data-workbench/lib/types'
import {
  AdoptionFunnelSlide,
  BookingBlockSlide,
  CalendarWeekSlide,
  DataTableSlide,
  DemoStandardSlide,
  DemoTitleSlide,
  DemoTransitionSlide,
  DistributionSlide,
  FlowMismatchSlide,
  MissingArtifact,
  MonthGridSlide,
  SlideSurface,
  ValueSkewSlide,
  VoiceQuotesSlide,
  VolumeRampSlide,
  VolumeScaleSlide,
  type BookingSlot,
  type CalendarEvent,
  type CalendarEventKind,
  type CalendarStat,
  type DistributionBar,
  type DistributionKey,
  type DistributionTone,
  type FlowNode,
  type FunnelStage,
  type RampBar,
  type ShareRow,
  type SlotState,
  type VoiceQuote,
  type VolumeStat,
} from './layouts'

// --- defensive coercion --------------------------------------------------------

function str(v: unknown): string | null {
  if (typeof v === 'string') return v
  if (typeof v === 'number' && Number.isFinite(v)) return String(v)
  return null
}
function nonEmpty(v: unknown): string | null {
  const s = str(v)
  return s && s.trim() !== '' ? s : null
}
function strList(v: unknown): string[] {
  return Array.isArray(v) ? v.map(str).filter((s): s is string => s !== null) : []
}
function num(v: unknown): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string') {
    const parsed = Number(v.replace(/[, ]/g, ''))
    if (Number.isFinite(parsed)) return parsed
  }
  return 0
}
function bool(v: unknown): boolean {
  return v === true
}

/** A whole-slide placeholder for a malformed / unrenderable slide — never a throw. */
function malformed(detail: string): ReactNode {
  return (
    <SlideSurface>
      <MissingArtifact title="Slide can’t be shown" detail={detail} />
    </SlideSurface>
  )
}

// --- dispatch ------------------------------------------------------------------

/**
 * Dispatch a slide to its layout component, validating props defensively. A
 * malformed slide (missing/invalid props, unknown layout) renders a visible
 * placeholder and never throws. All layouts are inline-prop only.
 * Deliberately permissive: any registered layout renders in any deck regardless
 * of its LAYOUT_META scope — scoping is a menu/gallery concern only, so old decks never break.
 */
export function renderSlide(slide: Slide): ReactNode {
  try {
    if (!slide || typeof slide !== 'object') return malformed('Slide is not an object.')
    const props = (slide.props ?? {}) as Record<string, unknown>

    switch (slide.layout) {
      case 'data-table': {
        const headers = strList(props.headers)
        const rows: string[][] = Array.isArray(props.rows)
          ? props.rows.map((r) => (Array.isArray(r) ? r.map((c) => str(c) ?? '') : [])).filter((r) => r.length > 0)
          : []
        if (headers.length === 0) return malformed('A data table needs a non-empty "headers" array.')
        return <DataTableSlide title={str(props.title) ?? undefined} headers={headers} rows={rows} />
      }

      case 'demo-title': {
        const title = nonEmpty(props.title)
        if (!title) return malformed('A demo title slide needs a "title".')
        return <DemoTitleSlide title={title} date={str(props.date) ?? undefined} />
      }

      case 'demo-transition': {
        const title = nonEmpty(props.title)
        if (!title) return malformed('A demo transition slide needs a "title".')
        const variant = props.variant === 'green' ? 'green' : 'navy'
        return <DemoTransitionSlide title={title} label={str(props.label) ?? undefined} variant={variant} />
      }

      // 'demo-bullets' is the bullet-forward preset of the content slide — same
      // brand renderer, different default content (see layoutRegistry).
      case 'demo-standard':
      case 'demo-bullets': {
        const title = nonEmpty(props.title)
        if (!title) return malformed('A demo content slide needs a "title".')
        return <DemoStandardSlide title={title} body={str(props.body) ?? undefined} />
      }

      case 'data-ramp': {
        const title = nonEmpty(props.title)
        if (!title) return malformed('A data-ramp slide needs a "title".')
        const raw = Array.isArray(props.bars) ? props.bars : []
        const bars: RampBar[] = raw
          .map((b): RampBar | null => {
            if (!b || typeof b !== 'object') return null
            const rec = b as Record<string, unknown>
            const label = nonEmpty(rec.label)
            if (label == null) return null
            return {
              label,
              value: num(rec.value),
              display: nonEmpty(rec.display) ?? undefined,
              note: nonEmpty(rec.note) ?? undefined,
              projected: bool(rec.projected),
              highlight: bool(rec.highlight),
            }
          })
          .filter((b): b is RampBar => b !== null)
        if (bars.length === 0) return malformed('A data-ramp slide needs at least one { label, value } bar.')
        return (
          <VolumeRampSlide
            title={title}
            bars={bars}
            caption={nonEmpty(props.caption) ?? undefined}
            caveat={nonEmpty(props.caveat) ?? undefined}
          />
        )
      }

      case 'data-funnel': {
        const title = nonEmpty(props.title)
        if (!title) return malformed('A data-funnel slide needs a "title".')
        const raw = Array.isArray(props.stages) ? props.stages : []
        const stages: FunnelStage[] = raw
          .map((s): FunnelStage | null => {
            if (!s || typeof s !== 'object') return null
            const rec = s as Record<string, unknown>
            const label = nonEmpty(rec.label)
            if (label == null) return null
            return {
              label,
              value: num(rec.value),
              display: nonEmpty(rec.display) ?? undefined,
              sublabel: nonEmpty(rec.sublabel) ?? undefined,
              highlight: bool(rec.highlight),
            }
          })
          .filter((s): s is FunnelStage => s !== null)
        if (stages.length === 0) return malformed('A data-funnel slide needs at least one { label, value } stage.')
        return <AdoptionFunnelSlide title={title} stages={stages} caption={nonEmpty(props.caption) ?? undefined} />
      }

      case 'data-value-skew': {
        const title = nonEmpty(props.title)
        if (!title) return malformed('A data-value-skew slide needs a "title".')
        const raw = Array.isArray(props.rows) ? props.rows : []
        const rows: ShareRow[] = raw
          .map((r): ShareRow | null => {
            if (!r || typeof r !== 'object') return null
            const rec = r as Record<string, unknown>
            const label = nonEmpty(rec.label)
            if (label == null) return null
            return {
              label,
              pct: num(rec.pct),
              pctDisplay: nonEmpty(rec.pctDisplay) ?? undefined,
              valueDisplay: nonEmpty(rec.valueDisplay) ?? undefined,
            }
          })
          .filter((r): r is ShareRow => r !== null)
        if (rows.length === 0) return malformed('A data-value-skew slide needs at least one { label, pct } row.')
        return (
          <ValueSkewSlide
            title={title}
            caption={nonEmpty(props.caption) ?? undefined}
            highlightLabel={str(props.highlightLabel) ?? 'Highlighted'}
            restLabel={nonEmpty(props.restLabel) ?? undefined}
            rows={rows}
            takeaway={nonEmpty(props.takeaway) ?? undefined}
            footnote={nonEmpty(props.footnote) ?? undefined}
          />
        )
      }

      case 'data-calendar': {
        const title = nonEmpty(props.title)
        if (!title) return malformed('A data-calendar slide needs a "title".')
        const dayLabels = strList(props.dayLabels)
        if (dayLabels.length === 0) return malformed('A data-calendar slide needs a non-empty "dayLabels" array.')
        const kinds = new Set<CalendarEventKind>(['appt', 'material', 'labor'])
        const events: CalendarEvent[] = (Array.isArray(props.events) ? props.events : [])
          .map((e): CalendarEvent | null => {
            if (!e || typeof e !== 'object') return null
            const rec = e as Record<string, unknown>
            const day = nonEmpty(rec.day)
            const text = nonEmpty(rec.text)
            const kind = str(rec.kind) as CalendarEventKind | null
            if (day == null || text == null || kind == null || !kinds.has(kind)) return null
            return { day, text, kind }
          })
          .filter((e): e is CalendarEvent => e !== null)
        const stats: CalendarStat[] = (Array.isArray(props.stats) ? props.stats : [])
          .map((s): CalendarStat | null => {
            if (!s || typeof s !== 'object') return null
            const rec = s as Record<string, unknown>
            const value = nonEmpty(rec.value)
            const label = nonEmpty(rec.label)
            if (value == null || label == null) return null
            return { value, label, bad: bool(rec.bad) }
          })
          .filter((s): s is CalendarStat => s !== null)
        return (
          <CalendarWeekSlide
            title={title}
            caption={nonEmpty(props.caption) ?? undefined}
            dayLabels={dayLabels}
            events={events}
            stats={stats.length > 0 ? stats : undefined}
            footnote={nonEmpty(props.footnote) ?? undefined}
          />
        )
      }

      case 'data-distribution': {
        const title = nonEmpty(props.title)
        if (!title) return malformed('A data-distribution slide needs a "title".')
        const tones = new Set<DistributionTone>(['good', 'neutral', 'bad', 'badStrong'])
        const bars: DistributionBar[] = (Array.isArray(props.bars) ? props.bars : [])
          .map((b): DistributionBar | null => {
            if (!b || typeof b !== 'object') return null
            const rec = b as Record<string, unknown>
            const label = nonEmpty(rec.label)
            if (label == null) return null
            const tone = str(rec.tone) as DistributionTone | null
            return {
              label,
              value: num(rec.value),
              display: nonEmpty(rec.display) ?? undefined,
              sublabel: nonEmpty(rec.sublabel) ?? undefined,
              tone: tone && tones.has(tone) ? tone : undefined,
            }
          })
          .filter((b): b is DistributionBar => b !== null)
        if (bars.length === 0) return malformed('A data-distribution slide needs at least one { label, value } bar.')
        const keys: DistributionKey[] = (Array.isArray(props.keys) ? props.keys : [])
          .map((k): DistributionKey | null => {
            if (!k || typeof k !== 'object') return null
            const rec = k as Record<string, unknown>
            const text = nonEmpty(rec.text)
            const tone = str(rec.tone) as DistributionTone | null
            if (text == null || tone == null || !tones.has(tone)) return null
            return { text, tone }
          })
          .filter((k): k is DistributionKey => k !== null)
        return (
          <DistributionSlide
            title={title}
            caption={nonEmpty(props.caption) ?? undefined}
            bars={bars}
            keys={keys.length > 0 ? keys : undefined}
            footnote={nonEmpty(props.footnote) ?? undefined}
          />
        )
      }

      case 'data-flow': {
        const title = nonEmpty(props.title)
        if (!title) return malformed('A data-flow slide needs a "title".')
        const sources: FlowNode[] = (Array.isArray(props.sources) ? props.sources : [])
          .map((n): FlowNode | null => {
            if (!n || typeof n !== 'object') return null
            const rec = n as Record<string, unknown>
            const label = nonEmpty(rec.label)
            if (label == null) return null
            return { label, sublabel: nonEmpty(rec.sublabel) ?? undefined }
          })
          .filter((n): n is FlowNode => n !== null)
        if (sources.length === 0) return malformed('A data-flow slide needs at least one { label } source.')
        const targetName = nonEmpty(props.targetName)
        if (targetName == null) return malformed('A data-flow slide needs a "targetName".')
        return (
          <FlowMismatchSlide
            title={title}
            caption={nonEmpty(props.caption) ?? undefined}
            sources={sources}
            sourcesLabel={nonEmpty(props.sourcesLabel) ?? undefined}
            target={{ label: targetName, sublabel: nonEmpty(props.targetSublabel) ?? undefined }}
            targetLabel={nonEmpty(props.targetLabel) ?? undefined}
            takeaway={nonEmpty(props.takeaway) ?? undefined}
            footnote={nonEmpty(props.footnote) ?? undefined}
          />
        )
      }

      case 'data-booking-block': {
        const title = nonEmpty(props.title)
        if (!title) return malformed('A data-booking-block slide needs a "title".')
        const slots: BookingSlot[] = (Array.isArray(props.slots) ? props.slots : [])
          .map((s): BookingSlot | null => {
            if (!s || typeof s !== 'object') return null
            const rec = s as Record<string, unknown>
            const time = nonEmpty(rec.time)
            if (time == null) return null
            const state: SlotState = rec.state === 'blocked' ? 'blocked' : 'open'
            return { time, state }
          })
          .filter((s): s is BookingSlot => s !== null)
        if (slots.length === 0) return malformed('A data-booking-block slide needs at least one { time } slot.')
        const points = strList(props.points)
        return (
          <BookingBlockSlide
            title={title}
            caption={nonEmpty(props.caption) ?? undefined}
            bookingHeader={nonEmpty(props.bookingHeader) ?? undefined}
            dayLabel={nonEmpty(props.dayLabel) ?? undefined}
            blocker={nonEmpty(props.blocker) ?? undefined}
            slots={slots}
            points={points.length > 0 ? points : undefined}
            takeaway={nonEmpty(props.takeaway) ?? undefined}
            footnote={nonEmpty(props.footnote) ?? undefined}
          />
        )
      }

      case 'data-quotes': {
        const title = nonEmpty(props.title)
        if (!title) return malformed('A data-quotes slide needs a "title".')
        const quotes: VoiceQuote[] = (Array.isArray(props.quotes) ? props.quotes : [])
          .map((q): VoiceQuote | null => {
            if (!q || typeof q !== 'object') return null
            const rec = q as Record<string, unknown>
            const text = nonEmpty(rec.text)
            if (text == null) return null
            return { text, source: nonEmpty(rec.source) ?? '', featured: bool(rec.featured) }
          })
          .filter((q): q is VoiceQuote => q !== null)
        if (quotes.length === 0) return malformed('A data-quotes slide needs at least one { text } quote.')
        return (
          <VoiceQuotesSlide
            title={title}
            caption={nonEmpty(props.caption) ?? undefined}
            quotes={quotes}
            footnote={nonEmpty(props.footnote) ?? undefined}
          />
        )
      }

      case 'data-volume': {
        const title = nonEmpty(props.title)
        if (!title) return malformed('A data-volume slide needs a "title".')
        const stats: VolumeStat[] = (Array.isArray(props.stats) ? props.stats : [])
          .map((s): VolumeStat | null => {
            if (!s || typeof s !== 'object') return null
            const rec = s as Record<string, unknown>
            const value = nonEmpty(rec.value)
            const label = nonEmpty(rec.label)
            if (value == null || label == null) return null
            return { value, label, emphasis: bool(rec.emphasis) }
          })
          .filter((s): s is VolumeStat => s !== null)
        return (
          <VolumeScaleSlide
            title={title}
            caption={nonEmpty(props.caption) ?? undefined}
            pictoCount={typeof props.pictoCount === 'number' ? props.pictoCount : num(props.pictoCount)}
            pictoLabel={nonEmpty(props.pictoLabel) ?? undefined}
            stats={stats.length > 0 ? stats : undefined}
            takeaway={nonEmpty(props.takeaway) ?? undefined}
            footnote={nonEmpty(props.footnote) ?? undefined}
          />
        )
      }

      case 'data-month-grid': {
        const title = nonEmpty(props.title)
        if (!title) return malformed('A data-month-grid slide needs a "title".')
        return (
          <MonthGridSlide
            title={title}
            caption={nonEmpty(props.caption) ?? undefined}
            firstDayIndex={props.firstDayIndex == null ? undefined : num(props.firstDayIndex)}
            daysInMonth={props.daysInMonth == null ? undefined : num(props.daysInMonth)}
            prodDays={num(props.prodDays)}
            apptDays={num(props.apptDays)}
            takeaway={nonEmpty(props.takeaway) ?? undefined}
            footnote={nonEmpty(props.footnote) ?? undefined}
          />
        )
      }

      default:
        return malformed(`Unknown layout "${String((slide as Slide).layout)}".`)
    }
  } catch (err) {
    return malformed(err instanceof Error ? err.message : 'Unexpected render error.')
  }
}
