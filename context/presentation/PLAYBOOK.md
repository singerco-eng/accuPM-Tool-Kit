# Presentation Playbook — process layer

> `STYLE-GUIDE.md` (beside this file) is the brand rulebook: layouts, props, bullet styles.
> This file is everything the style guide doesn't cover: how a deck gets on screen, how to add
> a new layout, and the owner's taste rules learned in review. Process facts here were
> established in the material-and-labor-appointment-investigation deck build (2026-07-16).

## How a disk deck becomes visible in-app

Decks are disk-native. A deck lives at `projects/<slug>/presentations/<name>.deck.json`
(`Slide[]` only), declared in `project.json` `presentations[]` (title/status/updatedAt). The
app reads and writes that same file directly — edit the `.deck.json` on disk or use the
in-app builder, both write the same file. No push/import step.

- Present mode: `/present/<slug>/<deck-slug>`; dev server on port 5192
  (`.claude/launch.json`, config `accupm-verify`).

(Superseded 2026-07-16: the manifest gotchas that used to live here are gone — the
`pullManifest.ts`/`docsManifest.ts` + `accu_data/` machinery was deleted. Documents now
live-read from `project.json` `docs[]` via `/project-files`; pulls live on disk under
`projects/<slug>/pulls/`.)

## Deck intent & precedent

Deck creation is agent-led (owner decision 2026-07-16): decks are born in conversation, not
from a template picker. At creation, ALWAYS ask the PM two questions before building anything:

1. **Who is this for?** — the audience (e.g. "execs", "the appointments squad", "a customer").
2. **What should it accomplish?** — the intent (e.g. "exec brief", "get a go/no-go on the fix").

Record both answers in the deck's `project.json` `presentations[]` entry as free-text `intent`
and `audience` fields. These are labels, not types — presentation types are never hardcoded,
and there is no enum to pick from. Consistency comes from checking precedent, not from a list.

**Check precedent before inventing a shape.** Grep every project's `project.json`
`presentations[]` for entries with a similar `intent`; when one matches, read that deck's
`.deck.json` and follow its layout sequence — a shape that already survived an owner review
beats a fresh invention. Only with no precedent do you fall back to the starter shapes below.

**Starter shapes (cold start only — no precedent found).** Prose guidance replacing the
retired code templates (`TEMPLATE_STARTERS` in `presentationDeck.ts`, removed 2026-07-16):

- **Exec brief** — one-screen executive summary: title → bullets → a share-split data slide →
  a data table (`demo-title`, `demo-bullets`, `data-value-skew`, `data-table`). Scorecard plus
  headline findings; the deck counterpart of `BRIEF.md`.
- **Long-form story** — narrative walkthrough: title → section transition → a volume-ramp data
  slide → bullets → standard prose (`demo-title`, `demo-transition`, `data-ramp`,
  `demo-bullets`, `demo-standard`), repeating transition/data pairs as the story needs. The
  counterpart of `STORY.md`.
- **Entity snapshots** — title → one uniform table slide per entity (`demo-title`,
  `data-table`). The counterpart of `COMPANY-SNAPSHOTS.md`.

These are skeletons to adapt, not forms to fill — the narrative doctrine and owner taste rules
below still govern every slide.

**Deck feedback.** After a deck is presented or reviewed, record how it landed: append
`{ "date": "YYYY-MM-DD", "note": "<plain-language outcome>" }` to the deck's manifest
`feedback[]` (append-only; deck-level only, not per-slide). "Exec cut the funnel slide, asked
for per-rep numbers" is the right grain. The `/checkin` skill prompts for this; before building
the next deck for a similar audience, read the precedent deck's `feedback[]` first.

## Adding a new bespoke slide layout (the 5-file recipe)

Before building anything: **try the canon layouts first** (the 8 unscoped entries in
`LAYOUT_META`). Only when no canon layout carries the finding's shape do you add a bespoke one.

A new layout touches exactly five places; skipping any one breaks rendering or editability:

1. **Component** — `src/presentations/layouts/<Name>.tsx`.
2. **Export** — add it to `src/presentations/layouts/index.ts`.
3. **Type** — add the layout key to the `SlideLayout` union in
   `src/data-workbench/lib/types.ts`.
4. **Dispatch** — a case in `renderSlide.tsx`, with defensive prop coercion.
5. **Registry** — a `LAYOUT_META` entry in `src/presentations/layoutRegistry.ts` **with a
   `fields` schema**. This is the editable-by-construction contract: the generic editor form
   renders from the schema, so a renderer without a `fields` entry is a broken layout.

**Scope rule (owner decision 2026-07-16):** a new bespoke layout MUST set `scope` in its
`LAYOUT_META` entry to its project slug — renderer, `fields` schema, and `scope` ship together.
Scoped layouts only appear in that project's add-slide menu and under their own gallery section;
a layout with no `scope` is canon and must be genuinely reusable. `renderSlide` stays permissive
(any registered layout renders anywhere), so scoping never breaks an existing deck.

Verify with `npx tsc -b` AND `npm run build` (both — they catch different failures). Styling:
only `--accu-*` design tokens exist; there is no `--accu-orange-dark` (use `--accu-gold`).

## Owner taste rules (learned in deck review — apply by default)

- **Slides are non-technical.** No code paths, table names, or SQL on a slide. The audience is
  product/leadership; the technical trail lives in the project's research files.
- **Bespoke visuals are for data slides only.** Prose slides stay bulleted lists
  (`demo-standard`/`demo-bullets`); transitions stay transitions. Do not invent custom chrome
  for a context slide.
- **Stock chart layouts are a floor, not the goal.** "It's the sales rep every time" as a 100%
  bar is not a visual — when the finding has a shape (a routing mismatch, a blocked calendar,
  a filled month), build a bespoke data layout that shows that shape (via the 5-file recipe).
- **Don't overuse boxes/cards.** If quotes already sit in cards, the stats slide shouldn't be
  a wall of stat cards too — vary the visual grammar; move numbers into prose when the slide
  next to them is already boxy.
- **Say 100%, not 99.9%.** When the data is effectively total (19 exceptions in 51,386),
  present the round number; precision theater weakens the point. The exact figure stays in the
  research file. (The converse also holds: never harden a genuinely soft number — keep its
  caveat, per the style guide.)

## Narrative doctrine: voice, then data

Order the deck so the **customer voice introduces the problem and the data carries it**:
framing → quotes (stylized, e.g. a voice-wall with one featured quote) → the numbers. Don't
lead with vote counts or ticket tallies from the voice source — it's qualitative framing, not
evidence; the pulled data is the evidence. Place the voice slide after the problem framing,
not before it.
