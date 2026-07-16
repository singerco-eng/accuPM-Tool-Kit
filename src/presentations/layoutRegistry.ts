import type { SlideLayout } from '../data-workbench/lib/types'
import type { FieldSpec } from './fieldSchema'

export interface LayoutMeta {
  key: SlideLayout
  name: string
  description: string
  /** Grouping for the gallery. */
  group: 'Brand' | 'Data'
  /**
   * Project slug this layout is bespoke to. Absent = canon (reusable everywhere).
   * Scoping is a menu/gallery concern only — renderSlide stays permissive, so a
   * scoped layout still renders in any deck that already uses it.
   */
  scope?: string
  /** Valid props for this layout, used to render a live gallery sample. */
  sampleProps: Record<string, unknown>
  /**
   * The declarative editor schema — the SINGLE SOURCE OF TRUTH for editability.
   * SchemaForm renders any layout from this, so a layout is editable the moment
   * its LAYOUT_META entry exists. Field keys MUST match the props renderSlide reads.
   */
  fields: FieldSpec[]
  /**
   * Optional extra prop variants to ALSO showcase in the gallery (same layout,
   * different props) — e.g. the green transition. Display-only; each renders as its
   * own gallery card. Not add-slide options (the layout key is unchanged).
   */
  variants?: { label: string; description?: string; sampleProps: Record<string, unknown> }[]
}

/** demo-standard and demo-bullets share one title + markdown-body schema. */
const CONTENT_FIELDS: FieldSpec[] = [
  { key: 'title', label: 'Title', kind: 'text', required: true },
  {
    key: 'body',
    label: 'Body (markdown)',
    kind: 'textarea',
    rows: 6,
    placeholder: 'Paragraphs, **bold**, and - bullet lists (→ arrows, ■ sub-points)',
  },
]

/**
 * The slide-layout catalog. Templates are code — this array describes each
 * layout (name, description) and carries realistic sample props (drawn from the
 * StoneGrove engagement) so the gallery renders each layout live. Every layout
 * is inline-prop only — no live-chart binding.
 */
export const LAYOUT_META: LayoutMeta[] = [
  {
    key: 'demo-title',
    name: 'AccuLynx Title',
    description: 'Brand demo title slide — the dark-blue AccuLynx banner with a centered title + date.',
    group: 'Brand',
    sampleProps: { title: 'StoneGrove Production Review', date: 'Q2 2026' },
    fields: [
      { key: 'title', label: 'Title', kind: 'text', required: true },
      { key: 'date', label: 'Date', kind: 'text', placeholder: 'e.g. Q2 2026' },
    ],
  },
  {
    key: 'demo-transition',
    name: 'AccuLynx Transition',
    description:
      'Brand section-break — a full-bleed color with the fox watermark and a section title. Pick the color with the "variant" prop: navy (default) or green (the "Next Steps" look).',
    group: 'Brand',
    sampleProps: { label: 'Section 2', title: 'Collections & Cash Cycle', variant: 'navy' },
    fields: [
      { key: 'label', label: 'Label', kind: 'text', placeholder: 'e.g. Section 2' },
      { key: 'title', label: 'Section title', kind: 'textarea', required: true, rows: 2, placeholder: 'Section title' },
      {
        key: 'variant',
        label: 'Color',
        kind: 'select',
        options: [
          { value: 'navy', label: 'Navy (default)' },
          { value: 'green', label: 'Green' },
        ],
      },
    ],
    variants: [
      {
        label: 'Green',
        description:
          'The green section-break — set variant: "green". Navy eyebrow, white title, dark fox watermark. Good for a "Next Steps" or closing section.',
        sampleProps: { label: 'Section 5', title: 'Next Steps', variant: 'green' },
      },
    ],
  },
  {
    key: 'demo-standard',
    name: 'AccuLynx Content',
    description:
      'Brand content slide — light navy title, a markdown body (prose and/or orange → arrow bullets, ■ sub-points), and the logo footer. The agent’s markdown drives the style; see context/presentation/STYLE-GUIDE.md.',
    group: 'Brand',
    sampleProps: {
      title: 'What the data supports',
      body:
        'Collections stayed within a **0.3–1.0** band across profiled branches — directional, not audited.\n\n- Volume concentrates in a handful of branches.\n- Cash lands well after job completion.',
    },
    fields: CONTENT_FIELDS,
  },
  {
    key: 'demo-bullets',
    name: 'AccuLynx Bulleted List',
    description:
      'Bullet-forward content slide — the brand → / ■ bullet styling, pre-filled as a full list. Use when the slide is primarily points; keep one consistent style (plain arrows, or bold lead-ins with ■ sub-points). Shares the content renderer; see context/presentation/STYLE-GUIDE.md.',
    group: 'Brand',
    sampleProps: {
      title: 'What we recommend',
      body:
        '- **Re-run collections lifetime-matched:** rebuild on the 13a ledger before quoting any hard ratio.\n- **Gate scheduling on completion capture:**\n  - ~97.5% of orders are single-sourced today\n  - Backfill the branches that under-report\n- **Segment by operating model:** never one cross-company ranking.\n- **Publish per-branch scorecards:** with their trust caveats attached.',
    },
    fields: CONTENT_FIELDS,
  },
  {
    key: 'data-ramp',
    name: 'Volume Ramp',
    description:
      'Bespoke data slide — brand columns over a soft trend area, with a highlighted "story" column and an optional striped projected/partial column. Inline data props (no chartId).',
    group: 'Data',
    sampleProps: {
      title: 'Monthly outcome volume is accelerating',
      caption: 'Outcomes applied per month since the March release.',
      bars: [
        { label: 'Mar', value: 56, display: '56' },
        { label: 'Apr', value: 3284, display: '3,284' },
        { label: 'May', value: 3267, display: '3,267' },
        { label: 'Jun', value: 6105, display: '6,105', highlight: true, note: '+384 first-time cos' },
        { label: 'Jul', value: 8300, display: '~8,300', projected: true },
      ],
      caveat: 'July is a partial month — pacing ~278/day (projected), not a closed total.',
    },
    fields: [
      { key: 'title', label: 'Title', kind: 'text', required: true },
      { key: 'caption', label: 'Caption', kind: 'text' },
      { key: 'caveat', label: 'Caveat', kind: 'text' },
      {
        key: 'bars',
        label: 'Bars',
        kind: 'list',
        itemLabel: 'Bar',
        item: [
          { key: 'label', label: 'Label', kind: 'text', required: true },
          { key: 'value', label: 'Value', kind: 'number', required: true, hint: 'Drives bar height' },
          { key: 'display', label: 'Shown as', kind: 'text' },
          { key: 'note', label: 'Note', kind: 'text' },
          { key: 'highlight', label: 'Highlight', kind: 'toggle' },
          { key: 'projected', label: 'Projected', kind: 'toggle' },
        ],
      },
    ],
  },
  {
    key: 'data-funnel',
    name: 'Adoption Funnel',
    description:
      'Bespoke data slide — centered tapering funnel bars with step-conversion called out between stages. Widths √-scaled for legibility; counts exact. Inline data props (no chartId).',
    group: 'Data',
    sampleProps: {
      title: 'A wide top, a thin bottom',
      caption: 'From companies creating calendar events to habitual outcome users.',
      stages: [
        { label: 'Created calendar events', value: 8432, display: '8,432', sublabel: 'companies since March' },
        { label: 'Tried an outcome', value: 880, display: '880', sublabel: '37% of the calendar-adoption target' },
        { label: 'Currently active', value: 594, display: '594', sublabel: '25% of target' },
        { label: 'Habitual (10+ days)', value: 96, display: '96', sublabel: '~4% of target', highlight: true },
      ],
    },
    fields: [
      { key: 'title', label: 'Title', kind: 'text', required: true },
      { key: 'caption', label: 'Caption', kind: 'text' },
      {
        key: 'stages',
        label: 'Stages',
        kind: 'list',
        itemLabel: 'Stage',
        item: [
          { key: 'label', label: 'Label', kind: 'text', required: true },
          { key: 'value', label: 'Value', kind: 'number', required: true, hint: 'Drives bar width' },
          { key: 'display', label: 'Shown as', kind: 'text' },
          { key: 'sublabel', label: 'Sublabel', kind: 'text' },
          { key: 'highlight', label: 'Highlight', kind: 'toggle' },
        ],
      },
    ],
  },
  {
    key: 'data-value-skew',
    name: 'Share Split',
    description:
      'Bespoke data slide — a few full-width 100% bars, each with one highlighted segment, stacked so two shares of the same group (e.g. engaged customers as a share of accounts vs of revenue) compare at a glance. One highlight color, plain-English takeaway. Inline data props (no chartId).',
    group: 'Data',
    sampleProps: {
      title: 'Your biggest customers are the adopters',
      caption: 'Active adopters (habitual + light) as a share of accounts vs of revenue.',
      highlightLabel: 'Active adopters',
      restLabel: 'Everyone else',
      rows: [
        { label: 'Accounts', pct: 10.4, pctDisplay: '10%', valueDisplay: '514 of 4,958 accounts' },
        { label: 'Revenue (MRR)', pct: 31.5, pctDisplay: '32%', valueDisplay: '$3.3M of $10.4M' },
      ],
      takeaway: 'A sliver of accounts — nearly a third of the revenue.',
      footnote: 'Deduped by parent account; universe = 4,958 billing-active accounts, $10.41M MRR.',
    },
    fields: [
      { key: 'title', label: 'Title', kind: 'text', required: true },
      { key: 'caption', label: 'Caption', kind: 'text' },
      { key: 'highlightLabel', label: 'Highlight label', kind: 'text', required: true },
      { key: 'restLabel', label: 'Rest label', kind: 'text', placeholder: 'Everyone else' },
      {
        key: 'rows',
        label: 'Rows',
        kind: 'list',
        itemLabel: 'Row',
        item: [
          { key: 'label', label: 'Label', kind: 'text', required: true },
          { key: 'pct', label: 'Highlighted %', kind: 'number', required: true, min: 0, max: 100 },
          { key: 'pctDisplay', label: 'Shown as', kind: 'text' },
          { key: 'valueDisplay', label: 'Value display', kind: 'text' },
        ],
      },
      { key: 'takeaway', label: 'Takeaway', kind: 'textarea', rows: 2 },
      { key: 'footnote', label: 'Footnote', kind: 'text' },
    ],
  },
  {
    key: 'data-table',
    name: 'Data Table',
    description: 'A presentation-scaled table of inline rows — headers plus string cells.',
    group: 'Data',
    sampleProps: {
      title: 'Top branches by volume',
      headers: ['Branch', 'Orders', 'Collection ratio'],
      rows: [
        ['Guns N’ Hoses', '1,436', '0.82'],
        ['Moss Roofing', '910', '0.74'],
        ['Integrity', '655', '0.69'],
      ],
    },
    fields: [
      { key: 'title', label: 'Title', kind: 'text' },
      { key: 'headers', label: 'Headers', kind: 'stringList', itemLabel: 'Header' },
      { key: 'rows', label: 'Rows', kind: 'table' },
    ],
  },
  {
    key: 'data-calendar',
    name: 'Buried Calendar',
    description:
      'Bespoke data slide — a rep’s working week drawn as a calendar so clutter is felt: navy sales appointments buried under orange material deliveries and gray labor starts. Events grouped by day column; summary cards below. Inline props.',
    group: 'Data',
    scope: 'material-and-labor-appointment-investigation',
    sampleProps: {
      title: 'One rep’s week, as it actually looks',
      caption: 'The orange and gray were auto-created — the rep booked none of them.',
      dayLabels: ['Mon 15', 'Tue 16', 'Wed 17', 'Thu 18', 'Fri 19'],
      events: [
        { day: 'Mon 15', kind: 'appt', text: '9:00 Roof estimate' },
        { day: 'Mon 15', kind: 'labor', text: 'Crew A — labor start' },
        { day: 'Mon 15', kind: 'material', text: 'ABC Supply delivery' },
        { day: 'Tue 16', kind: 'material', text: 'Beacon delivery' },
        { day: 'Tue 16', kind: 'labor', text: 'Crew B — labor start' },
        { day: 'Wed 17', kind: 'appt', text: '2:00 Inspection' },
        { day: 'Wed 17', kind: 'material', text: 'SRS delivery' },
        { day: 'Thu 18', kind: 'labor', text: 'Crew A — labor start' },
        { day: 'Thu 18', kind: 'material', text: 'ABC Supply delivery' },
        { day: 'Thu 18', kind: 'labor', text: 'Crew C — labor start' },
        { day: 'Fri 19', kind: 'appt', text: '10:00 Contract signing' },
        { day: 'Fri 19', kind: 'material', text: 'Beacon delivery' },
      ],
      stats: [
        { value: '3', label: 'customer meetings the rep booked' },
        { value: '9', label: 'production events dropped on their calendar', bad: true },
        { value: '75%', label: 'of the week is work they don’t own', bad: true },
      ],
      footnote: 'Illustrative of the ~1 in 3 enterprise reps whose calendar is majority production.',
    },
    fields: [
      { key: 'title', label: 'Title', kind: 'text', required: true },
      { key: 'caption', label: 'Caption', kind: 'text' },
      { key: 'dayLabels', label: 'Day columns', kind: 'stringList', itemLabel: 'Day' },
      {
        key: 'events',
        label: 'Events',
        kind: 'list',
        itemLabel: 'Event',
        item: [
          { key: 'day', label: 'Day (matches a column)', kind: 'text', required: true },
          {
            key: 'kind',
            label: 'Type',
            kind: 'select',
            required: true,
            options: [
              { value: 'appt', label: 'Sales appointment' },
              { value: 'material', label: 'Material delivery' },
              { value: 'labor', label: 'Labor start' },
            ],
          },
          { key: 'text', label: 'Text', kind: 'text', required: true },
        ],
      },
      {
        key: 'stats',
        label: 'Summary cards',
        kind: 'list',
        itemLabel: 'Card',
        item: [
          { key: 'value', label: 'Value', kind: 'text', required: true },
          { key: 'label', label: 'Label', kind: 'text', required: true },
          { key: 'bad', label: 'Problem accent', kind: 'toggle' },
        ],
      },
      { key: 'footnote', label: 'Footnote', kind: 'text' },
    ],
  },
  {
    key: 'data-distribution',
    name: 'Distribution',
    description:
      'Bespoke data slide — a histogram of a per-entity ratio across a whole population, colored by severity (green clean → orange majority-affected) so a bimodal shape a single average would hide reads at a glance. Inline props.',
    group: 'Data',
    scope: 'material-and-labor-appointment-investigation',
    sampleProps: {
      title: 'How much of each rep’s calendar is production?',
      caption: 'Every enterprise rep calendar (5,383), by production share · June 2026',
      bars: [
        { label: '0%', value: 2047, display: '2,047', sublabel: 'clean', tone: 'good' },
        { label: '1–25%', value: 881, display: '881', tone: 'neutral' },
        { label: '25–50%', value: 791, display: '791', tone: 'neutral' },
        { label: '50–75%', value: 529, display: '529', tone: 'bad' },
        { label: '75–99%', value: 520, display: '520', tone: 'bad' },
        { label: '100%', value: 615, display: '615', sublabel: 'all production', tone: 'badStrong' },
      ],
      keys: [
        { tone: 'good', text: 'Clean — no production: 2,047 reps (38%)' },
        { tone: 'bad', text: 'Majority production (≥50%): 1,664 reps — 1 in 3' },
        { tone: 'badStrong', text: 'Nothing but production: 615 reps — 1 in 9' },
      ],
      footnote: 'Median rep: 18.7% production · Across all enterprise rep-calendar activity: 24.7%.',
    },
    fields: [
      { key: 'title', label: 'Title', kind: 'text', required: true },
      { key: 'caption', label: 'Caption', kind: 'text' },
      {
        key: 'bars',
        label: 'Bars',
        kind: 'list',
        itemLabel: 'Bar',
        item: [
          { key: 'label', label: 'Bucket label', kind: 'text', required: true },
          { key: 'value', label: 'Count', kind: 'number', required: true, hint: 'Drives bar height' },
          { key: 'display', label: 'Shown as', kind: 'text' },
          { key: 'sublabel', label: 'Sublabel', kind: 'text' },
          {
            key: 'tone',
            label: 'Color',
            kind: 'select',
            options: [
              { value: 'good', label: 'Green (clean)' },
              { value: 'neutral', label: 'Navy' },
              { value: 'bad', label: 'Orange (affected)' },
              { value: 'badStrong', label: 'Gold (worst)' },
            ],
          },
        ],
      },
      {
        key: 'keys',
        label: 'Legend rows',
        kind: 'list',
        itemLabel: 'Legend row',
        item: [
          {
            key: 'tone',
            label: 'Swatch',
            kind: 'select',
            required: true,
            options: [
              { value: 'good', label: 'Green' },
              { value: 'neutral', label: 'Navy' },
              { value: 'bad', label: 'Orange' },
              { value: 'badStrong', label: 'Gold' },
            ],
          },
          { key: 'text', label: 'Text', kind: 'text', required: true },
        ],
      },
      { key: 'footnote', label: 'Footnote', kind: 'text' },
    ],
  },
  {
    key: 'data-flow',
    name: 'Routing Mismatch',
    description:
      'Bespoke data slide — a routing diagram: the people who do the work (muted, left) all funnel via converging arrows into one highlighted node (right). Makes “there is no routing — it always goes to one person” legible. Inline props.',
    group: 'Data',
    scope: 'material-and-labor-appointment-investigation',
    sampleProps: {
      title: 'The people who do the work never get the event',
      caption: 'Where the work happens vs. whose calendar the appointment lands on.',
      sourcesLabel: 'Who does the work',
      sources: [
        { label: 'Install crews', sublabel: 'labor starts' },
        { label: 'Production manager', sublabel: 'schedules the job' },
        { label: 'Material suppliers', sublabel: 'deliveries' },
      ],
      targetLabel: 'Whose calendar it lands on',
      targetName: 'The primary sales rep',
      targetSublabel: '99.9–100% of the time',
      takeaway: 'Just 19 of 51,386 appointments went to anyone else.',
      footnote: 'June 2026, top 100 accounts by MRR.',
    },
    fields: [
      { key: 'title', label: 'Title', kind: 'text', required: true },
      { key: 'caption', label: 'Caption', kind: 'text' },
      { key: 'sourcesLabel', label: 'Sources heading', kind: 'text' },
      {
        key: 'sources',
        label: 'Sources (who does the work)',
        kind: 'list',
        itemLabel: 'Source',
        item: [
          { key: 'label', label: 'Label', kind: 'text', required: true },
          { key: 'sublabel', label: 'Sublabel', kind: 'text' },
        ],
      },
      { key: 'targetLabel', label: 'Target heading', kind: 'text' },
      { key: 'targetName', label: 'Target name', kind: 'text', required: true },
      { key: 'targetSublabel', label: 'Target sublabel', kind: 'text' },
      { key: 'takeaway', label: 'Takeaway', kind: 'textarea', rows: 2 },
      { key: 'footnote', label: 'Footnote', kind: 'text' },
    ],
  },
  {
    key: 'data-booking-block',
    name: 'Blocked Booking',
    description:
      'Bespoke data slide — a booking-widget mock with the rep’s day greyed out by an all-day production event, so the revenue mechanism is visible: a synced material/labor appointment marks the rep Busy and the customer sees no times. Inline props.',
    group: 'Data',
    scope: 'material-and-labor-appointment-investigation',
    sampleProps: {
      title: 'It blocks their real bookings',
      caption: 'A synced production event marks the rep Busy — outside scheduling can’t book them.',
      bookingHeader: 'Book time with Jordan',
      dayLabel: 'Thursday, June 18',
      blocker: 'Material delivery — all day (marked Busy)',
      slots: [
        { time: '9:00 AM', state: 'blocked' },
        { time: '11:00 AM', state: 'blocked' },
        { time: '1:00 PM', state: 'blocked' },
        { time: '3:00 PM', state: 'blocked' },
      ],
      points: [
        'The delivery isn’t an appointment — but it shows as Busy on Google/Outlook.',
        'Calendly, Google Appointments, and AI schedulers skip every Busy slot.',
        'A ready-to-buy customer sees no times and moves on.',
      ],
      takeaway: 'A production delivery quietly takes the rep off the market for the day.',
      footnote: '26% of these appointments sync externally today — a floor that grows with adoption.',
    },
    fields: [
      { key: 'title', label: 'Title', kind: 'text', required: true },
      { key: 'caption', label: 'Caption', kind: 'text' },
      { key: 'bookingHeader', label: 'Booking card header', kind: 'text' },
      { key: 'dayLabel', label: 'Day label', kind: 'text' },
      { key: 'blocker', label: 'All-day blocker banner', kind: 'text' },
      {
        key: 'slots',
        label: 'Time slots',
        kind: 'list',
        itemLabel: 'Slot',
        item: [
          { key: 'time', label: 'Time', kind: 'text', required: true },
          {
            key: 'state',
            label: 'State',
            kind: 'select',
            options: [
              { value: 'open', label: 'Open' },
              { value: 'blocked', label: 'Blocked' },
            ],
          },
        ],
      },
      { key: 'points', label: 'Explanation points', kind: 'stringList', itemLabel: 'Point' },
      { key: 'takeaway', label: 'Takeaway', kind: 'textarea', rows: 2 },
      { key: 'footnote', label: 'Footnote', kind: 'text' },
    ],
  },
  {
    key: 'data-quotes',
    name: 'Voice Wall',
    description:
      'Bespoke content slide — customer verbatims as stylized quote cards (one optionally featured with the orange accent), instead of a plain bullet list. Inline props.',
    group: 'Data',
    scope: 'material-and-labor-appointment-investigation',
    sampleProps: {
      title: 'What customers keep telling us',
      caption: 'The same request, from dozens of companies, since 2016.',
      quotes: [
        { text: 'Labor and Material Orders only appear on the Assigned Company Reps calendar.', source: 'Paramount HS' },
        { text: "This is causing the Company Rep's schedule to appear full.", source: 'Rooftastic' },
        { text: 'The material deliveries syncing to Google block up the calendar.', source: 'Kolar Roofing' },
        {
          text: 'Our sales reps get their calendars cluttered … our AI automations think those time slots are taken.',
          source: 'Desert Sky Roofing',
          featured: true,
        },
      ],
    },
    fields: [
      { key: 'title', label: 'Title', kind: 'text', required: true },
      { key: 'caption', label: 'Caption', kind: 'text' },
      {
        key: 'quotes',
        label: 'Quotes',
        kind: 'list',
        itemLabel: 'Quote',
        item: [
          { key: 'text', label: 'Quote', kind: 'textarea', required: true, rows: 3 },
          { key: 'source', label: 'Attribution', kind: 'text' },
          { key: 'featured', label: 'Featured (accent)', kind: 'toggle' },
        ],
      },
      { key: 'footnote', label: 'Footnote', kind: 'text' },
    ],
  },
  {
    key: 'data-volume',
    name: 'Volume & Scale',
    description:
      'Bespoke data slide — a magnitude statement: a pictograph of orange chips to make a per-unit count felt, plus supporting stat cards (total volume, per-rep level, concentration). Not a chart. Inline props.',
    group: 'Data',
    scope: 'material-and-labor-appointment-investigation',
    sampleProps: {
      title: 'It piles up — everywhere, worst at the top',
      caption: 'Material & labor appointments auto-created on rep calendars · June 2026, top 100 accounts.',
      pictoCount: 11,
      pictoLabel: '~11 production events land on the average rep, every single month.',
      stats: [
        { value: '51,386', label: 'production appointments in one month' },
        { value: '~11', label: 'per rep, per month (flat across account sizes)' },
        { value: '54%', label: 'land in the largest accounts (140+ seats), on 2,791 reps', emphasis: true },
      ],
      footnote: 'Top 100 accounts by MRR; per-rep load is uniform, but volume concentrates in the biggest accounts.',
    },
    fields: [
      { key: 'title', label: 'Title', kind: 'text', required: true },
      { key: 'caption', label: 'Caption', kind: 'text' },
      { key: 'pictoCount', label: 'Pictograph chips', kind: 'number', hint: 'Number of chips to draw (max 48)' },
      { key: 'pictoLabel', label: 'Pictograph label', kind: 'text' },
      {
        key: 'stats',
        label: 'Stat cards',
        kind: 'list',
        itemLabel: 'Stat',
        item: [
          { key: 'value', label: 'Value', kind: 'text', required: true },
          { key: 'label', label: 'Label', kind: 'text', required: true },
          { key: 'emphasis', label: 'Orange accent', kind: 'toggle' },
        ],
      },
      { key: 'takeaway', label: 'Takeaway', kind: 'textarea', rows: 2 },
      { key: 'footnote', label: 'Footnote', kind: 'text' },
    ],
  },
  {
    key: 'data-month-grid',
    name: 'Month Grid',
    description:
      'Bespoke data slide — a month drawn as a real calendar of ~30 squares, most filled, so the volume of auto-created production reads at a glance (a rep’s month overrun with orange). Fill counts are editable; legend + prose beside it (no stat boxes).',
    group: 'Data',
    scope: 'material-and-labor-appointment-investigation',
    sampleProps: {
      title: 'It piles up — everywhere, worst at the top',
      caption: 'One rep at a large account — orange is a day carrying an auto-created material or labor event.',
      firstDayIndex: 1,
      daysInMonth: 30,
      prodDays: 15,
      apptDays: 4,
      takeaway: '51,386 in June — about 11 per rep, and 54% of it in your largest accounts.',
      footnote: 'June 2026, top 100 accounts. Illustrative of a rep at one of the largest accounts.',
    },
    fields: [
      { key: 'title', label: 'Title', kind: 'text', required: true },
      { key: 'caption', label: 'Caption', kind: 'text' },
      { key: 'firstDayIndex', label: 'First weekday (0=Sun…6=Sat)', kind: 'number', min: 0, max: 6 },
      { key: 'daysInMonth', label: 'Days in month', kind: 'number', min: 28, max: 31 },
      { key: 'prodDays', label: 'Production days (orange)', kind: 'number', required: true },
      { key: 'apptDays', label: 'Appointment-only days (navy)', kind: 'number' },
      { key: 'takeaway', label: 'Takeaway', kind: 'textarea', rows: 2 },
      { key: 'footnote', label: 'Footnote', kind: 'text' },
    ],
  },
]

/**
 * The layouts a given project may ADD: canon (no scope) plus that project's own
 * scoped layouts. Menu/gallery filtering only — renderSlide stays permissive, so
 * existing decks keep rendering whatever layouts they already use.
 */
export function layoutsForProject(projectSlug?: string): LayoutMeta[] {
  return LAYOUT_META.filter((m) => m.scope === undefined || m.scope === projectSlug)
}
