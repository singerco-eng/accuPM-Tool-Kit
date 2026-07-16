# AccuLynx Presentation Style Guide

For the local Claude agent authoring decks in the accu_ds PM Toolkit. A PM points you at a
project's data and asks for a presentation; you assemble a deck from the **templated slide
layouts** (they are code — you never style raw HTML) and write the *content*. This guide is
the brand rulebook: it tells you which layout to reach for and, for context/prose slides, the
range of on-brand styles you can adopt so each slide reads like AccuLynx.

Derived from the AccuLynx brand demo deck and the *Communications PDD* deck. The point is
**choice with consistency** — there is more than one correct look for a content slide; pick the
one that fits the content, staying inside these rules.

---

## 1. What a deck is

A deck is a JSON array of **slides**. Each slide is:

```json
{ "id": "unique-id", "layout": "<layout-key>", "props": { ... } }
```

- `id` — any stable unique string.
- `layout` — one of the keys in §3.
- `props` — the fields that layout accepts (§3). Content-slide bodies are **Markdown strings**.

Decks live either in the app's presentation builder (stored in `wb_presentations`) or on disk
as `projects/<slug>/presentations/<name>.deck.json`, declared in `project.json` `presentations[]`.
You author the **content and structure**; the layouts apply all brand styling.

**Never put hex colors, fonts, or CSS in a slide.** The layouts already carry the brand. Your
job is the words, the structure, and picking the right layout + bullet style.

---

## 2. Brand basics (already baked into every layout)

- **Font:** Roboto everywhere. Titles are **Light (300)**, body is Regular, emphasis is **Bold
  (700)** and reads **navy**.
- **Colors** (DS tokens — for your reference; you don't set them):
  - Navy `--accu-blue-dark` `#24476C` — titles, title bands, bold lead-ins.
  - Orange `--accu-primary-orange` `#F7AC4E` — the → bullet arrow, accents.
  - Gray `--accu-gray-6` — body text; `--accu-gray-4` — muted text, the ■ sub-bullet.
  - Brand **green** (lime, `--accu-green`) — an alternate full-bleed color for transition slides,
    selected with `demo-transition`'s `variant: "green"` (default is `"navy"`). Use it to set a
    section apart or for a "Next Steps" / closing section; keep navy as the deck's default.
- **Logo footer:** content slides carry the color AccuLynx logo bottom-right automatically.

---

## 3. Slide layouts — what to reach for

There are **8 canon layouts** — 4 brand-chrome slides and 4 data slides — plus **project-scoped
bespoke data layouts** (each carries a `scope` of its project slug in `LAYOUT_META`, ships its
renderer and field schema together per the editable-by-construction contract in §4, and is only
offered in that project's add-slide menu — canon layouts are the reusable set). There is no
live-chart binding (no slide takes a `chartId`). Every data slide carries its numbers **inline in
its props**. This table covers the 8 canon layouts; `LAYOUT_META` in
`src/presentations/layoutRegistry.ts` (and each layout's `FieldSpec` keys) is the authoritative
catalog. `?` marks an optional prop.

**Brand chrome**

| Layout key        | Name                  | Use it for                                          | Props |
|-------------------|-----------------------|-----------------------------------------------------|-------|
| `demo-title`      | AccuLynx Title        | The deck opener (navy band + logo + "V").            | `title`, `date?` |
| `demo-transition` | AccuLynx Transition   | A section break between major parts of the deck.     | `label?`, `title`, `variant?` (`"navy"` \| `"green"`) |
| `demo-standard`   | AccuLynx Content      | **The workhorse** — prose + bulleted context slides. | `title`, `body` (Markdown) |
| `demo-bullets`    | AccuLynx Bulleted List | A primarily-bullets slide — same renderer as `demo-standard`, pre-filled as a full list. | `title`, `body` (Markdown) |

**Data slides** (bespoke; all numbers inline — no `chartId`)

| Layout key        | Name           | Use it for                                                  | Props |
|-------------------|----------------|-------------------------------------------------------------|-------|
| `data-ramp`       | Volume Ramp    | A time series of columns with one highlighted "story" bar and an optional projected/partial bar. | `title`, `caption?`, `caveat?`, `bars[]` — each `{ label, value, display?, note?, highlight?, projected? }` |
| `data-funnel`     | Adoption Funnel | A tapering funnel of stages with step-conversion between them. | `title`, `caption?`, `stages[]` — each `{ label, value, display?, sublabel?, highlight? }` |
| `data-value-skew` | Share Split    | A few 100% bars each with one highlighted segment, to compare two shares of the same group. | `title`, `caption?`, `highlightLabel`, `restLabel?`, `rows[]` — each `{ label, pct, pctDisplay?, valueDisplay? }`, `takeaway?`, `footnote?` |
| `data-table`      | Data Table     | A small, presentation-scaled table.                          | `title?`, `headers[]`, `rows[][]` |

**Deck spine:** open with `demo-title`; break sections with `demo-transition`; carry argument on
`demo-standard` / `demo-bullets`; land the numbers on a data slide (`data-ramp`, `data-funnel`,
`data-value-skew`) or a `data-table`. There is no chart-binding step — you put the data straight
into the slide's props.

**Data slides carry their own honesty.** Each has a caption/caveat/footnote/takeaway slot for the
trust note. A number that is directional or partial keeps its caveat (`data-ramp.caveat`,
`data-value-skew.footnote`, etc.) — never launder a soft number into a hard one by dropping it.

---

## 4. Editable by construction (the authoring contract)

Every slide you author must be **editable in the app's slide editor** without anyone touching code.
That is not automatic — it is a contract you keep by construction:

- **All human-facing text lives in a declared prop of a known layout.** Titles, captions, labels,
  bar/stage labels, takeaways, footnotes, table cells — each goes in its own prop
  (`title`, `caption`, `bars[].label`, `rows[].valueDisplay`, …). **Never** bake a sentence, a
  label, or a number into a raw SVG string, an HTML blob, or any opaque field. If a human would
  want to change a word, it has its own prop.
- **The per-layout field schema is the authoring spec.** Each layout in `LAYOUT_META` carries a
  `fields: FieldSpec[]` schema; the generic `SchemaForm` renders the editor straight from it, so a
  layout is editable the moment its entry exists. Author to that schema's keys exactly. The field
  kinds are:
  - `text` → a one-line string; `textarea` → a multi-line string (Markdown bodies).
  - `number` → a JS number (stored as a number, never `"12"`).
  - `toggle` → a boolean (e.g. `highlight`, `projected`).
  - `select` → one of a fixed option set (e.g. `variant: "navy" | "green"`).
  - `stringList` → `string[]` (e.g. table `headers`).
  - `table` → `string[][]` (data-table `rows`).
  - `list` → an array of objects, each edited by nested fields (e.g. `bars[]`, `stages[]`, `rows[]`).
- **Numbers go in numeric props; formatting goes in a separate display string.** A `number` field
  drives the geometry (`bars[].value` sizes the bar, `rows[].pct` sizes the segment), so it stays a
  bare number. The human-readable form — commas, `$`, `~`, `%` — goes in the sibling display prop
  (`display`, `pctDisplay`, `valueDisplay`). Never fold `"$3,284"` into the numeric field, and never
  drop the number in favor of only a string.
- **Future layouts ship editable or not at all.** Any new bespoke layout must land its renderer in
  `renderSlide.tsx` **and** its `LAYOUT_META` `fields` schema in the same change, so it is editable
  the moment it exists. A renderer with no field schema is a broken layout — don't author against it.

In short: pick a layout registered in `LAYOUT_META`, fill its declared props (text in text props,
numbers in number props, a display string alongside), and the slide is editable for free.

---

## 5. Content slides (`demo-standard`) — the style rules

This is where you have room to choose. A content slide is a **light navy title, top-left** plus
a **Markdown body**. `demo-bullets` is the same renderer with the same two props (`title`, `body`)
— reach for it when the slide is primarily a list; the rules below apply to both. How the body
renders:

- **Top-level bullet → orange `→` arrow.** Just write `- item`. This is the signature AccuLynx
  content bullet — every top-level point gets it.
- **Bold lead-in → navy label.** `- **Question 1:** …` makes the lead-in pop navy, the rest gray.
  Use for Q&A, definitions, "term: explanation".
- **Sub-point → gray `■` square.** Indent under a bullet. Use for a second level only — **never
  go past two levels.**
- **Prose → gray paragraphs.** Plain sentences (no `-`) render as narrative body text.
- **Inline `**bold**` → navy** for emphasis inside a sentence.
- `##` / `###` render as navy sub-headings if you need to segment a busy slide (prefer splitting
  into two slides instead).

You do **not** type arrows or squares — write normal Markdown and the layout supplies the markers.

### The two content-slide styles — pick per slide

**A. Plain list** — arrows only, no bold, no sub-points. For a straightforward set of points of
equal weight (like the deck's "What we will do…" slide):

```markdown
- Reduce the "cognitive load" when responding to messages; add tools to find and act quickly.
- Display message age — time since it arrived in the job.
- Visual cues & iconography that identify message type at a glance.
- Make it easy to add and remove participants from threads.
```

**B. Emphasized list** — bold lead-ins with `■` sub-points. For structured content where each
point has a label and supporting detail (like the deck's "User Ratings" slide):

```markdown
- **Question 1:** How satisfied are you with the new message center?
  - Average rating: 4.2 / 5
  - 68% rated 4 or higher
- **Question 2:** Was the message type immediately clear?
  - Average rating: 3.8 / 5
```

**C. Narrative** — a short prose statement (optionally a pull-quote in `*italics*`) with no list,
for a closing thought or a framing slide. Keep it to a few lines.

Choose one style per slide; don't blend plain and emphasized items in the same list.

### Title treatment

Short, light, top-left. ≤ ~6 words. Sentence case. Trailing "…" is on-brand for a slide that
continues a thought ("What we will do…"). Let the body carry the detail, not the title.

---

## 6. Do / Don't

**Do**
- Lead each bullet with the point; keep bullets to 1–2 lines.
- Use bold lead-ins to label; use `■` sub-points sparingly; stop at two levels.
- Split a dense slide into two rather than shrinking the content.
- Match the layout to the job (a trend → `data-ramp`, a funnel → `data-funnel`, two shares →
  `data-value-skew`, rows of values → `data-table`).
- Put every human-facing word and number in a declared prop; never bake text into a raw SVG or blob.
- Keep numbers in numeric props with a separate display string for formatting.
- Keep every soft metric's caveat attached (in the slide's caption/caveat/footnote slot).

**Don't**
- Don't hardcode hex, fonts, or CSS anywhere in a slide — the layouts own the brand.
- Don't type `→` or `■` yourself — Markdown structure produces them.
- Don't exceed two bullet levels or cram a wall of text onto one slide.
- Don't mix the plain and emphasized bullet styles within one list.
- Don't present a directional number as a hard KPI (drop the caveat) — carry it forward.
- Don't reach for a layout that isn't registered in `LAYOUT_META`, and don't try to bind a chart by id.

---

## 7. Quick reference — a minimal deck

Note the data slide: labels are text, `value` is a bare number, and the formatted string lives
alongside in `display`.

```json
[
  { "id": "s1", "layout": "demo-title",
    "props": { "title": "Job Comms — Product Discovery", "date": "Q3 2026" } },
  { "id": "s2", "layout": "demo-transition",
    "props": { "label": "Where we are", "title": "The problem" } },
  { "id": "s3", "layout": "demo-standard",
    "props": { "title": "What we heard",
      "body": "- Users miss messages buried in long job threads.\n- **Message type** is not obvious at a glance:\n  - No color or icon cues\n  - Unread state is easy to lose\n- Adding a teammate to a thread is a chore." } },
  { "id": "s4", "layout": "data-ramp",
    "props": { "title": "Adoption is accelerating",
      "caption": "Weekly active threads since launch.",
      "caveat": "Latest week is partial — projected, not closed.",
      "bars": [
        { "label": "W1", "value": 210, "display": "210" },
        { "label": "W2", "value": 640, "display": "640" },
        { "label": "W3", "value": 1180, "display": "1,180", "highlight": true },
        { "label": "W4", "value": 1500, "display": "~1,500", "projected": true }
      ] } }
]
```
