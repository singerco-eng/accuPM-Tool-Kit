# Session checkpoint — pick up here

Agent-authored handoff (2026-07-16). Read this + `research/ANALYSIS-PLAN.md` (the running
source-of-truth log) first. This is the state a fresh agent needs to continue.

## What this project is
Prove and size, in data, that creating a **material or labor order** in AccuLynx forces a
calendar appointment onto the **primary sales rep's** calendar (hard-coded), and pair it with
the UserVoice demand — to justify the Linear build *Allow users to schedule Material & Labor
appointments* (team PEX). This project is the **why**; Linear is the **fix**.

## Decisions locked (from the owner)
- **Segment:** enterprise = **top 100 active parent accounts by MRR** (`@TopN=100`, rank-based).
- **Window:** **June 2026** only (one full month; full history would be a huge pull).
- **Metric:** ratio-focused. MRR/size/tenure cross-tab deferred.
- **BigQuery/UserVoice:** provided manually (files in `context/attachments/`), not pulled.
- **Linear is READ-ONLY** — never write to it (see the global memory note). Cache/read only.

## Schema facts (hard-won — do NOT rediscover)
- Order → calendar: `OB_Order.SupplierEventID` (material), `OB_Order.CrewEventID` (labor) →
  `dbo.CalEvents.EventID`. This order→event id link is the **exact** isolator (no EventType guess).
- Active calendar system is **NEW `dbo.CalEvents`** family; legacy `dbo.CalendarEvents` is dead
  (0 June rows for enterprise). Order events resolve overwhelmingly in CalEvents.
- **Owner mapping:** `CalEvents.CalendarID = dbo.CompanyUsers.UserID` (scoped by CompanyID). NOT a
  `dbo.Calendars` key, NOT CompanyUserID. A calendar == a user.
- **Primary sales rep:** `dbo.vwJobSalesReps.PrimarySalesPersonID` (a **CompanyUserID**). To compare
  to a calendar owner, map owner UserID → CompanyUserID via `CompanyUsers`.
- Appointment datetime: `CalEventDateTimes.Start` (datetimeoffset). MRR/tenure/seats:
  `vwPCAMRRBillingSummary` via `Companies.ParentCompanyAccountID`.
- External sync per event: `CalEventNylasEvents` (new Nylas) and `CalEventGoogleIDs` (legacy Google).
  `CalNylasConnectedCalendars` did NOT join on `UserId=CalendarID` (matched 0) — its UserId is a
  different domain; use `CalEventNylasEvents.UserId`/`GrantId` for Nylas, `CompanyUsers.Google*Set`
  for legacy.
- SQL Server gotcha: cannot put a subquery inside an aggregate — compute EXISTS flags per-row in a
  CTE, then SUM.

## Confirmed findings (June 2026, top-100 accounts)
- **51,386** material/labor appointments in one month (labor 35,451 / material 15,935), ~4,537 rep
  calendars, ~508 locations. (pull 02)
- **99.9–100%** land on the **primary sales rep** — 19 of 51,386 went to anyone else. Bug proven. (pull 04)
- **24.7%** of enterprise rep-calendar activity is production noise; median rep 18.7%; **~31%** of
  rep calendars are majority (≥50%) noise; 11.4% are 100%. (pull 03)
- **26.1%** (13,428) pushed to reps' external Google/Outlook (marked Busy) — a floor; ~50/50
  legacy Google / Nylas; held down by low connection rate. Disconnect-after-spam theory NOT
  supported (was a broken join). (pull 06, 00c, 00d)

## Files & artifacts
- Pulls (reference T-SQL): `pulls/01..06` + diagnostics `00`, `00b`, `00c`, `00d`.
- Data (registered datasets, `analysis-outputs/`): 01a, 02, 03, 04, 06, 00c, 00d CSVs.
- UserVoice: `context/uservoice-summary.md` + 24 CSVs in `context/attachments/`.
- Linear build project cache: `connectors/linear/build-project-context.md`.
- Brief: `research/BRIEF-material-labor-appointments.md` (done).
- Detailed log: `research/ANALYSIS-PLAN.md`.

## Deliverable status
1. Scaffold ✔  2. UserVoice ingested ✔  3. Pulls written ✔ (01–09 + diagnostics)  4. Brief ✔
5. **Deck ✔ — built, in-app, verified.** `presentations/impact-review.deck.json`, 10 slides
   (present at `/present/material-and-labor-appointment-investigation/impact-review`).
   Uses bespoke data layouts (data-flow / data-booking-block / data-month-grid / data-quotes) + prose
   + transitions. Full iteration story and owner critiques in `checkpoints/log.md`.
   Decks are disk-native now (2026-07-16 cutover): edit the `.deck.json` directly — no push step.

## Open / optional follow-ups
- CDC connect/disconnect history to test disconnect-after-spam directly.
- Extend window beyond June for a trend line; add the MRR/size/tenure cross-tab (pulls built to allow it).
- App display: project.json `pulls[]` are NOT shown in the Saved Queries tab (that reads the global
  `accu_data/` + `pullManifest.ts`). To surface these in-app would require adding them there.
