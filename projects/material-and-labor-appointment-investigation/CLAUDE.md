# Material and Labor Appointment Investigation — project orientation

Feature project (slug `material-and-labor-appointment-investigation`).

## The question
Customers report that creating a **material order** or **labor order** forces a
calendar appointment onto the **primary/assigned sales rep's calendar** (and marks
them Busy on synced Google/Outlook calendars). Goal: confirm and size the issue in
data, pair it with the UserVoice signal, and present findings in house style.

## Read first
- `context/uservoice-summary.md` — the complaint + key verbatims (PM-supplied). Raw
  UserVoice exports in `context/attachments/`.
- `research/ANALYSIS-PLAN.md` — living source of truth for the data design (append/retract, never overwrite).

## The mechanism (project-scoped summary)
The schema facts this project established are promoted to
**`context/acculynx/SCHEMA-NOTES.md`** (Calendar/CalEvents + Orders sections, tagged
`[mlappt 2026-07-16]`) — read them there; do not rediscover. The investigation-specific core:
- **`OB_Order.SupplierEventID`** → the material-delivery appointment and
  **`OB_Order.CrewEventID`** → the labor/crew appointment (both `CalEvents.EventID`) — the
  exact isolator for order-created events. `HasMaterials`/`HasLabor` flag which parts exist.
- **The bug** = order-created events whose calendar owner (`CalEvents.CalendarID`, which equals
  `CompanyUsers.UserID` — see SCHEMA-NOTES, not a `Calendars` key) == the job's assigned rep
  (`JobDetails.DistributedTo`).
- Account value (MRR/seats/tenure) via `vwPCAMRRBillingSummary` — **deferred**; this pass is
  ratio-only.

## Scope decisions (from the PM, 2026-07-16)
- **Window:** last full month only — **June 2026** (a full row-level pull would be huge).
- **Segment:** enterprise = **top 100 active parent accounts by MRR** (`@TopN=100`,
  rank-based). Calibrated from pull 01a (whole book 5,598 accts / ~$10.65M/mo; top-100
  ≈ the $10k+/mo band, avg 77-377 seats).
- **Impact metric:** **ratio only** — share of order-created material/labor events on
  rep calendars; skip the MRR/size/tenure cross-tab for now (design pulls so it can be
  added later).
- **UserVoice:** provided manually (no BigQuery); files under `context/`.

## Source of truth & doctrine
- OPFS/DuckDB is unreadable to a headless Claude — **disk is the source of truth**.
- Write contract, connector-cache rules, big-file guards: **`context/AGENT-CONTRACT.md`**.
  Project-specific: namespace `tableName` by slug prefix `mlappt__`; keep pulls aggregate-only
  (GROUP BY server-side — row-level pulls on `CalEvents`/`OB_Order` are prohibitively slow);
  `analysis-outputs/03-rep-calendar-clutter-ratio.csv` (535KB) — query via DuckDB/grep, never
  read whole.
