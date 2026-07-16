# Material & Labor Appointments Land on the Sales Rep — Impact Brief

Prepared by Corey + Claude, 2026-07-16. Scope: top 100 AccuLynx accounts by MRR, June 2026.
Companion to the Linear build project *Allow users to schedule Material & Labor appointments* (PEX).

## Summary

When a material or labor order is created, AccuLynx auto-creates a calendar appointment and
places it on the **primary sales rep's** calendar, with no way to choose a different calendar or
add attendees. This is hard-coded behavior (`CreateCalendarAppointmentsForOrder`), not a setting.

In June 2026, across the 100 highest-MRR accounts, that put **51,386 production appointments** on
rep calendars in a single month, and **99.9–100% of them landed on the primary sales rep**. These
events make up about **a quarter of everything on those reps' calendars**, and when a rep syncs to
Google/Outlook they push through and mark the rep **Busy** — which breaks outside scheduling tools.
Customers have asked for control over this since 2016.

## The mechanism

- An order (`OB_Order`) writes the calendar event it creates back onto the order:
  `SupplierEventID` = the material delivery appointment, `CrewEventID` = the labor/crew appointment.
- Both become `CalEvents` rows owned by the job's **primary sales rep** (`CalEvents.CalendarID`
  resolves to the rep's user). Engineering states the same in PEX-488: *"the appointment defaults
  to the primary sales rep and there's no way to pass a different calendar or add attendees."*

## What the data shows (June 2026, top-100 accounts)

| Measure | Value | Source |
|---|---|---|
| Material/labor appointments auto-created in the month | **51,386** (labor 35,451 / material 15,935) | pull 02 |
| Of those, share landing on the **primary sales rep** | **99.9–100%** (19 events went to anyone else) | pull 04 |
| Rep calendars carrying these events | ~4,537 across ~508 company locations | pull 02 |
| Share of enterprise rep-calendar activity that is production noise | **24.7%** (median rep 18.7%) | pull 03 |
| Rep calendars that are **majority (≥50%) production noise** | **~31%** (11.4% are 100%) | pull 03 |
| Appointments pushed to reps' external Google/Outlook (marked Busy) | **26.1%** (13,428) | pull 06 |

Scope note: the top 100 accounts bill ~$2.75M/month (~26% of the active book) and average 77–377
seats — the large, multi-rep sales orgs where a cluttered calendar has the most cost.

## Why it matters

- **Wrong owner.** Production events belong to install / production staff, not the person who sold
  the job. 99.9–100% land on the rep regardless.
- **Clutter.** A quarter of rep-calendar activity — and a majority of nearly a third of rep
  calendars — is machine-generated production, burying the sales appointments reps actually work.
- **External-booking breakage.** Synced production events mark the rep Busy on Google/Outlook, so
  Calendly, Google Appointments, and AI schedulers treat them as unavailable. The 26.1% is a
  **floor**: ~81% of affected reps aren't connected to an external calendar yet, so the harm grows
  as calendar-sync adoption grows.
- **Growing exposure.** Of the events that sync today, the split is ~50/50 between the legacy Google
  integration and new Nylas. As calendar-sync adoption rises, more of the 51k/month will land on
  external calendars as Busy — the booking harm scales with connection, not with any fix to the
  default.

## What customers say (UserVoice)

Two merged suggestions collect the demand, with duplicate tickets merged in from **2016 through
2026** — a long-standing, recurring request, not a recent complaint.

- *Enhancements to Production Calendar Events (sharing, syncing, owner)* — 14 votes, 14 supporters,
  added to Product Signals.
- *Option to Disable Production Events Sync w/ Google Calendar* — 6 votes, 11 supporters.
- *Option to Assign Production Events to Someone Besides the Sales Rep* (2016) — 11 votes.

Representative verbatims (attributed by company; full set in `context/`):

- Paramount HS: "Labor and Material Orders only appear on the Assigned Company Reps calendar."
- Rooftastic: "prevent Labor Start and Material Deliveries from being … assigned to the Assigned
  Rep's Google Calendar. This is causing the Company Rep's schedule to appear full."
- Kolar Roofing: material deliveries on Google "blocks up the calendar … which has cost the time
  and money going to an address that is not an actual appointment but a material delivery."
- Desert Sky Roofing: "sales reps get their calendars cluttered … our AI automations think those
  time slots are taken."

## Scope, method, and caveats

- **Segment:** top 100 active parent accounts by MRR (rank-based); **window:** June 2026 (one full
  month); **metric:** ratios, not raw counts.
- **Isolation is exact:** order events come from `OB_Order.SupplierEventID`/`CrewEventID`, not an
  event-type guess. Owner resolved via `CalEvents.CalendarID = CompanyUsers.UserID`; primary rep via
  the product's own `vwJobSalesReps`.
- **Caveats:** clutter (pull 03) counts all personal calendars, including PMs/installers who *should*
  receive production events — the sales-rep-specific burden is the 99.9–100% attribution in pull 04.
  The 26.1% sync figure is a point-in-time floor, held down by low connection rate and split ~50/50
  legacy Google / Nylas. An earlier "reps disconnect after spam" read did NOT hold up — it was a
  broken Nylas-connection join, not real disconnections; confirming it would need the `cdc`
  connect/disconnect history.

## The fix (Linear — read-only reference)

The build project *Allow users to schedule Material & Labor appointments* (PEX) already scopes the
change: let users pick a calendar (and later attendees) for the labor/material appointment;
**no selection keeps today's default (the primary rep)**. Backend (optional `CalendarId` in
`CreateCalendarAppointmentsForOrder`, PEX-627/906/907/908) is done or in testing; the UI schedulers
(PEX-626/628/629/630/631) are in backlog. This research supplies the "why": the premise PEX-488
asserts is now measured at 99.9–100%, and the impact is sized.

## Suggested next steps

- Prioritize the **UI calendar-selection** work — the backend is ready; the value is unlocked at the
  schedulers (Order Builder, Edit Material, Edit Labor, Production Scheduler drawer).
- Keep the primary rep as the default; make rerouting opt-in per order / per company.
- Address **Free/Busy** for production events (or the attendees phase) so synced events stop
  blocking external booking.
- Optional follow-ups: run the `cdc` connect/disconnect history to test the disconnect-after-spam
  theory directly (the point-in-time join can't); extend the window beyond one month for a trend line.
