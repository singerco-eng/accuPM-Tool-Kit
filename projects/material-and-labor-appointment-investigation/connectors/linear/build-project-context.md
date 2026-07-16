# Linear — the BUILD project this research justifies

Cached snapshot (connector: linear). fetchedAt 2026-07-16. Freshness ~14d (issue
statuses drift; scope is stable). Source of truth is Linear; re-pull for live status.

## Project
**Allow users to schedule Material & Labor appointments** — team Planet Express (PEX),
status In Progress, created 2026-05-20, lead unset (driven by Corey Singer / Daniel Hopkins).
https://linear.app/acculynx/project/allow-users-to-schedule-material-and-labor-appointments-7b485001cd4e

This research project (`material-and-labor-appointment-investigation`) is the **why**
(impact + UserVoice + data). The Linear project is the **fix** (build). They pair 1:1.

## The premise the data confirms
PEX-488 (Corey Singer): *"Today the appointment defaults to the primary sales rep and
there's no way to pass a different calendar or add attendees. We want to change that."*
Code path: `CreateCalendarAppointmentsForOrder`. Our pull 04 measured this at **99.9–100%**
of material/labor order events landing on the primary sales rep (June 2026, top-100 accounts).

## Spec doc — "Labor & Material Calendar Assignment"
(Corey Singer; lives under the "Production Scheduler V3" project)
https://linear.app/acculynx/document/labor-and-material-calendar-assignment-b3497aee268f
Goal: let users pick a calendar (later, attendees) on the labor/material appointment instead
of always defaulting to the primary rep. Scope:
1. Backend accepts a chosen calendar; **no value = default to primary rep** (same as today).
2. Audit every place labor/material events get created/modified; update each.
3. Frontend, page by page. 4. Attendees as a separate phase.
Pages: Order Builder (Angular), Edit Material modal (Angular), Edit Labor (Vue),
Production scheduler order drawer.
Attendees caveat: production events aren't editable from the calendar today (a PM attendee
can see but not act) — needs an attendee-only view or calendar-editing for production events.

## Issue status snapshot (2026-07-16)
Backend (done/testing):
- PEX-627 Update OrdersController PUT/PATCH/POST for optional CalendarId (Testing) — "Material
  and Labor can be on separate calendars", set CalendarId in `CreateCalendarAppointmentsForOrder`.
- PEX-906/907/908 PATCH/POST/PUT endpoints (Done).
- PEX-488 backend investigation spike (Done); PEX-511/512 audit sub-tasks (Done).
Frontend (backlog):
- PEX-626 Labor Scheduler select calendar; PEX-628 Material Scheduler select calendar;
  PEX-629 AssignAndSchedule.vue override calendar; PEX-630 Labor Ticket Modal crew dates;
  PEX-631 Production Scheduler support CalendarId.
QA: PEX-909 smoke test order creation/editing (Todo).

## How the research maps to the build
- Pull 04 (100% land on primary rep) → proves the PEX-488 premise; justifies the whole project.
- Pull 03 (24.7% of enterprise rep-calendar activity is production noise; ~31% of rep calendars
  majority-noise) → sizes the "clutter" the calendar-selection fix removes.
- Pull 06 (events pushed to external Google/Outlook = marked Busy) → the attendee/Busy + external
  booking harm the spec's attendees phase and Free/Busy concerns address.
- UserVoice (40348333 / 48648254, 2016→2026) → the demand signal behind the build.
