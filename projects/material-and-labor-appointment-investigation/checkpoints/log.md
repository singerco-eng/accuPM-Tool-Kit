# Conversation log — full engagement record

A narrative record of the working session that built this project (2026-07-16), captured as
context so future agents inherit the *reasoning and critiques*, not just the files. Pairs with
`checkpoints/session-checkpoint.md` (the quick-start) and `research/ANALYSIS-PLAN.md` (the data log).

## The ask
Investigate the complaint that creating an order in AccuLynx "always creates a calendar
appointment on the primary sales rep's calendar." Deliver: (1) find UserVoice evidence, (2) write
SQL pulls, (3) a synthesized brief, (4) a house-style presentation. Owner is Corey Singer (PM/eng).

## How the workflow settled (owner decisions)
- **BigQuery for UserVoice → abandoned.** Owner uploaded UserVoice CSV exports manually instead
  (in `context/attachments/`). BigQuery connector exists but wasn't used.
- **Order/appointment data = Redash T-SQL**, written as ordered, non-runnable reference pulls in
  `pulls/`, run manually by the owner, CSVs returned and dropped into `analysis-outputs/`.
- **Scope:** enterprise = **top 100 active parent accounts by MRR** (rank-based `TOP (@TopN)`),
  **June 2026** only (one month; full history would be a huge pull), **ratio-focused**.
- **Linear is READ-ONLY** — never write to it (see the global memory note). Cache/read only.

## The data-discovery journey (the hard part — don't repeat these detours)
The mechanism looked simple but the calendar schema had traps. Sequence of diagnostics:
1. First clutter pull returned **zero rows**. Suspected new-vs-legacy calendar split.
2. `pulls/00-diagnostic-calendar-system.sql` → the NEW `dbo.CalEvents` family is live (legacy
   `dbo.CalendarEvents` is dead), order events resolve in CalEvents, BUT joining `dbo.Calendars`
   returned 0 — `CalEvents.CalendarID` is **not** a `dbo.Calendars` key.
3. `pulls/00b-diagnostic-owner-mapping.sql` → **`CalEvents.CalendarID = dbo.CompanyUsers.UserID`**
   (100% match), NOT CompanyUserID. `vwJobSalesReps.PrimarySalesPersonID` is a CompanyUserID (a
   different domain — that's why a naive equality read 0). Resolve owner UserID→CompanyUserID via
   `CompanyUsers` to compare to the rep.
4. `pulls/00c` + `00d` → chased "why only 26% sync externally". Answer: connection rate (most reps
   aren't connected), split ~50/50 legacy Google / new Nylas. An apparent "disconnect-after-spam"
   signal was a **broken `CalNylasConnectedCalendars` join** (its UserId isn't the same domain) —
   NOT real disconnections. Use `CalEventNylasEvents` / `CalEventGoogleIDs` (per-event) instead.

Net schema facts (authoritative): order→calendar via `OB_Order.SupplierEventID` (material) /
`CrewEventID` (labor) → `CalEvents.EventID`; owner = `CompanyUsers.UserID = CalEvents.CalendarID`
(scoped by CompanyID); rep = `vwJobSalesReps.PrimarySalesPersonID`; date = `CalEventDateTimes.Start`;
external sync = `CalEventNylasEvents` (Nylas, current) / `CalEventGoogleIDs` (legacy); MRR/seats =
`vwPCAMRRBillingSummary` via `Companies.ParentCompanyAccountID`. SQL Server gotcha: no subquery
inside an aggregate — compute EXISTS flags per-row in a CTE, then SUM.

## Findings (June 2026, top-100 accounts) — see ANALYSIS-PLAN.md for pull-by-pull detail
- **51,386** material/labor appointments auto-created in one month (labor 69% / material 31%),
  ~4,537 rep calendars, ~508 locations.
- **100%** land on the primary sales rep (19 of 51,386 went elsewhere; we present it as 100%).
- Clutter: 24.7% of enterprise rep-calendar activity is production; ~31% of rep calendars are
  majority production. (Distribution histogram was cut from the deck — see below.)
- **86.6% of production events are all-day** — they mark the rep Busy the WHOLE day. A connected
  rep loses **~7 workdays/month (~30%)** to production Busy blocks. This became the deck's spine.
- Per-rep load is **flat (~11/mo) across account sizes** — NOT higher at scale. But the largest
  seat tier (140+ seats) holds **54% of all production and 62% of reps hit** → "at scale" is
  volume CONCENTRATION, not per-rep intensity. We framed it honestly.
- Connected rep's synced calendar is only 13.6% production by count, but ~88.5% of that is all-day,
  so the minority dominates *availability*.

## UserVoice
Two merged suggestions (40348333, 48648254), duplicate tickets 2016→2026. Numbers deliberately
NOT used in the deck (owner: the voice introduces the problem, the data carries it). The AI/booking
quote (Desert Sky Roofing: "our AI automations think those time slots are taken") is featured.

## Linked Linear build (read-only)
Project "Allow users to schedule Material & Labor appointments" (team PEX). Backend to accept an
optional CalendarId is done/testing; UI schedulers backlog. PEX-488 states the premise our data
proves. Cached in `connectors/linear/build-project-context.md`. This research = the WHY; Linear =
the fix.

## The presentation — iteration story (this is where most of the work went)
Owner critiques, in order, and how they resolved:
1. **First deck used the 8 stock layouts** (table/skew/funnel). Owner: "that is not the objective —
   create NEW visuals to best represent the data. 'It's the sales rep every time' [a 100% bar] is
   not helpful." → Built **bespoke data layouts** (same editable-by-construction contract as
   data-ramp/funnel): `data-flow` (routing mismatch), `data-calendar`, `data-distribution`,
   `data-booking-block`.
2. Owner: keep prose slides as bulleted lists and transitions as transitions — **only data slides**
   get the bespoke treatment.
3. Owner critiques after seeing them:
   - Replace the "buried week" calendar with the booking-block; lean into the **integration harm**.
   - Move the customer-voice slide to **after** the framing, and make it a **stylized** quote
     treatment → built `data-quotes` (voice wall, featured card).
   - Say **100%** (drop 99.9 / the "19").
   - "Lean into how this gunks up our integration and prevents usage, especially at scale." →
     added pulls 07 (load by size), 08 (all-day), 09 (connected-rep composition).
   - The distribution histogram is "confusing bar charts" — replace with a **volume** visual.
   - The stat-card boxes are overused (quotes already use boxes) → slide 7 became a **month-grid
     calendar** (`data-month-grid`, ~30 squares mostly filled), stats moved to prose.
   - "Where's the slide about it being the **silent killer of the Nylas integration**?" (customers
     increasingly use booking software) → added the "silent killer of calendar sync" capstone.

Final deck (10 slides): title · what-happens · **voice wall** · transition · **mismatch (100%)** ·
**all-day blocks booking** · **month-grid calendar** · **silent killer** · green transition · doing.
Bespoke layouts built total: `data-flow`, `data-calendar`, `data-distribution`, `data-booking-block`,
`data-quotes`, `data-volume`, `data-month-grid`. Deck uses flow / booking-block / month-grid / quotes;
calendar, distribution, volume are built and available but unused in this deck.

## Tooling & architecture learnings (save future agents time)
- **Docs, pulls, and presentations do NOT auto-surface from `project.json`.** The app reads
  hardcoded manifests:
  - Saved-queries "Source pulls" ← `src/data-workbench/lib/pullManifest.ts` + files in `accu_data/`.
  - Documents "Import docs from disk" ← `src/data-workbench/lib/docsManifest.ts` + files in
    `accu_data/`. To surface a project doc in-app, copy the `.md` into `accu_data/` and add a
    DOCS_MANIFEST entry (done for the brief + analysis-plan).
  - Presentations live in Supabase `wb_presentations` (no disk import). We insert/update the deck
    via a small script: `scratchpad/load-deck.mjs` (reads `.env.local` for the anon key + REST).
- **Datasets DO sync from `project.json`** via the app's "Sync project" button (→ DuckDB + wb_datasets).
- **New bespoke slide layouts** require: component in `src/presentations/layouts/`, export in
  `layouts/index.ts`, a key in the `SlideLayout` union (`src/data-workbench/lib/types.ts`), a
  dispatch case in `renderSlide.tsx` (defensive coercion), and a `LAYOUT_META` entry with a
  `fields` schema in `layoutRegistry.ts` (editable-by-construction). Verify with `npx tsc -b` AND
  `npm run build`. Only `--accu-*` tokens exist (no `--accu-orange-dark`; use `--accu-gold`).
- Dev server runs on **port 5192** (`.claude/launch.json` `accu-ds-verify`); present mode at
  `/present/<slug>/<deck-slug>`.

## Owner preferences observed (apply to future work)
- Terse, plain updates; data-honest (don't invent a gradient the data doesn't support).
- Deck: **non-technical** (no code paths / table names on slides); avoid over-using boxes/cards;
  bespoke visuals for data, bullets for prose, transitions for section breaks.
- Linear read-only. UserVoice = qualitative framing, not vote counts.

## Open / next
- Owner deciding: name "Nylas" on the silent-killer slide (vs "calendar sync"); make silent-killer
  more visual (connections ↗ / bookable days ↘).
- Optional: CDC connect/disconnect history to test disconnection directly; extend beyond June for a
  trend; interleave the month-grid fill (currently orange-then-navy blocks, not day-by-day mixed).
