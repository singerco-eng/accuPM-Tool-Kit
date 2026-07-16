# AccuLynx Source-DB Schema Notes (curated)

> **What this is:** hard-won schema facts about the AccuLynx production SQL Server database —
> joins that work, joins that silently return zero, dead columns, and views worth knowing.
> Promoted from per-project findings at check-in; each fact carries a provenance tag naming the
> project/session that established it. Verify against current data before betting a deliverable
> on a fact, but do NOT re-run the discovery detours these notes exist to prevent.
>
> **Full catalog:** `table-schema.csv` (the complete 1,229-table schema dump) sits beside this
> file. **GREP it, never read it whole.** SCHEMA-NOTES is the curated layer on top; when a
> project learns a new schema fact, promote it here with a provenance tag.
>
> Provenance tags: `[mlappt 2026-07-16]` = material-and-labor-appointment-investigation;
> `[stonegrove 2026-07-09]` = stonegrove-production (see that project's
> `research/ANALYSIS-PLAN.md` for the full derivation).

## Calendar / CalEvents

- The live calendar system is the **new `dbo.CalEvents` family**. Legacy `dbo.CalendarEvents`
  is dead — 0 June-2026 rows for enterprise accounts. Query CalEvents. [mlappt 2026-07-16]
- `CalEvents` carries `EventType` (int discriminator), `CalendarID`, `JobID`, `CreatedBY`,
  `CompanyID`. The appointment datetime is NOT on CalEvents — it is
  **`CalEventDateTimes.Start`** (datetimeoffset). [mlappt 2026-07-16]
- **`CalEvents.CalendarID = dbo.CompanyUsers.UserID`** (scoped by CompanyID), confirmed 100%
  match. It is **NOT** a `dbo.Calendars` key (that join returns 0 rows) and **NOT** a
  CompanyUserID. A calendar == a user. [mlappt 2026-07-16]
- External-sync state is per event: `CalEventNylasEvents` (current Nylas sync) and
  `CalEventGoogleIDs` (legacy Google sync). `CompanyUsers.Google*Set` flags a legacy Google
  connection. [mlappt 2026-07-16]
- **Trap:** `CalNylasConnectedCalendars.UserId` is a different ID domain — joining it on
  `UserId = CalendarID` matched 0 rows and produced a false "users disconnected after spam"
  signal. Use `CalEventNylasEvents.UserId`/`GrantId` for Nylas presence instead.
  [mlappt 2026-07-16]

## Orders / OB_Order

- `OB_Order` is the material/labor order — **the unit of production**. Orders are material
  and/or labor (`HasMaterials` / `HasLabor`); a job accumulates many independent orders.
  [stonegrove 2026-07-09]
- **Orders control the calendar appointment** (order = source of truth for the auto-created
  appointment; per the owner, no CalEvents pull is needed for production-side analysis).
  [stonegrove 2026-07-09, accu_data/00-README]
- The auto-created event ids live directly on the order row:
  **`OB_Order.SupplierEventID`** → the material-delivery appointment and
  **`OB_Order.CrewEventID`** → the labor/crew appointment, both → `CalEvents.EventID`.
  This id link is the exact isolator for order-created events — no EventType guessing needed.
  [mlappt 2026-07-16]
- **`OrderTypeID` is a dead column** — value `1` on every row observed (4,213 orders); there is
  no parent/child order structure. Model: flat Job → many Orders; **the Job is the parent**.
  [stonegrove 2026-07-09]
- Material vs labor progress is tracked *within* an order as two parallel status tracks
  (`CurrentMaterialStatusEventID` / `CurrentLaborStatusEventID`), not as separate rows.
  [stonegrove 2026-07-09]
- **No order-cancellation state exists.** An order only deletes (`IsDeleted`) or has its status
  reverted. There is also no canonical post-approval job "Cancelled" state anywhere (no
  milestone, no `Jobs.IsCancelled`); cancellation is captured only via optional per-company
  workflow statuses. [stonegrove 2026-07-09]
- **Order trade:** `OB_Order.TradeID` (GUID) → `dbo.TradeManagers.TradeManagerID`;
  `TradeManagers.Name` is the label. Trade Managers are **per-company custom objects** (carry
  `CompanyID`) — which is why order TradeIDs have 0 overlap with `IN_Trades`, and why
  `OB_OrderItem.TradeName` (just `CUSTOM`/blank flags) is a red herring. One trade per order.
  [stonegrove 2026-07-09]
- **`dbo.vwProductionOrders` is a goldmine view** — one row per order, pre-resolves
  `TradeManagerName` and carries the status-timestamp set (`ApprovedMilestoneCreatedDate`,
  `MaterialOrderedCreatedDate`, `LaborAssignedCreatedDate`, `LaborCompletedCreatedDate`,
  `MaterialDeliveredCreatedDate`, `CurrentMilestone`, `TotalMaterials/Labor`,
  `HasMultipleOrders`, `CompletedOrdersCount`). Collapses several manual joins.
  [stonegrove 2026-07-09]
- On that view, **`HasMoney` is the job-level money-received AMOUNT** (equals the job
  money-summary `MoneyReceived`), not a boolean. **`HasPayment` does not exist** in the schema.
  [stonegrove 2026-07-09]
- **Mobile Crew App data = the `CRAPP_*` family**, keyed by `SectionID` (bridge
  `dbo.OB_Section` → `OrderID`). `dbo.vwOrderSectionActionEvents.LatestCompleteDate` is the
  real, GPS-backed field completion timestamp. `CRAPP_ActionEvents.EventType` decode
  (established empirically): 0=Check-In, 1=Complete, 2=Reopen (rework), 3=Missed Check-In,
  4=Missed Complete. `CRAPP_CheckIns` was empty for the tenant tested — check-ins live in
  ActionEvents as EventType=0. "Missed Check-In" means the step was skipped, not a no-show.
  [stonegrove 2026-07-09]

## Jobs / milestones

- **Milestone dictionary** (`dbo.Milestones`, decodes `CurrentMilestone` ints):
  `1 Lead · 2 Prospect · 3 Approved · 4 Completed · 5 Invoiced · 6 Closed · 7 Dead · 8 Deleted`.
  `ProgressType` buckets: 1 = pre-sale {Lead, Prospect}, 2 = production {Approved, Completed},
  3 = billing {Invoiced, Closed}, 4 = Deleted, 5 = Dead. [stonegrove 2026-07-09]
- **Dead is lead-stage only** (per the owner). Post-lead kills would be "Cancelled" — a concept
  with no canonical schema state (see Orders section). [stonegrove 2026-07-09]
- The job Approved milestone date (`MilestoneApprovedDate` in extracts) is ~100% populated and
  matches `vwProductionOrders.ApprovedMilestoneCreatedDate` same-day. It is the standard
  production anchor (T0) — but **companies stamp Approved at different process points**
  (go-time vs weeks-early), so approval→X durations are NOT comparable across companies
  without segmenting by approval placement. `JobMilestones` holds the transition history;
  `vwJobsLastMileStones` is a cleaner per-job latest-milestone proxy. [stonegrove 2026-07-09]
- Separate from job milestones, **workflow statuses** (`WF_JobStatuses` + per-company status
  dictionaries) group into M1 Lead · M2 Contract/Approval · M3 Production · M4 Completion ·
  M5 Invoicing · M6 Post-close. Only some companies use workflow at all; ~76% of status rows
  lack `EndDate`, so dwell-time is a minority metric. [stonegrove 2026-07-09]
- **The job's assigned rep is `JobDetails.DistributedTo`** (assignment history in
  `JobDistributed`). [mlappt 2026-07-16]
- Job classification defaults (IsGlobal): Category {1 Residential, 2 Commercial,
  3 Property Management}; WorkType {1 Insurance, 2 Repair, 3 Retail, 4 Warranty, 5 New,
  Inspection…}. ~96–97% coverage on order-jobs. [stonegrove 2026-07-09]
- **Deprecated / untrustworthy job-money fields** (from the job money-summary extract):
  `ContractAmount` was 0.0 on every row; **`MoneyReceived` under-reports receipts for every
  company** (0.27–0.87 of what the `JobPayments` ledger shows) — base collection metrics on
  `JobPayments`, never on `MoneyReceived`. The money-summary `CompanyName` column is per-job
  customer text (50% blank), never a company dictionary — resolve location names from
  `LocationId → LocationName` on order rows. [stonegrove 2026-07-09]
- `LocationId` ≡ `CompanyID` (confirmed consistent across extracts). Locations roll up to a
  parent account via **`Companies.ParentCompanyAccountID`**. [stonegrove 2026-07-09;
  mlappt 2026-07-16]

## Reps / CompanyUsers

- `CompanyUsers` carries **two distinct ID domains**: `UserID` and `CompanyUserID`. Calendar
  ownership uses `UserID` (`CalEvents.CalendarID = CompanyUsers.UserID`);
  **`dbo.vwJobSalesReps.PrimarySalesPersonID` is a `CompanyUserID`** — a naive equality
  between the two reads 0 rows. Map owner UserID → CompanyUserID through `CompanyUsers`
  before comparing a calendar owner to a rep. [mlappt 2026-07-16]
- Crews: build the roster via `SubcontractorCompanyID` (the crew-record `CompanyID` column is
  ~98% blank). Crew `Status` codes 1–5 have **no lookup table** in the schema. **No crew
  capacity/scheduling/availability table exists** — capacity must be derived from crew dates
  and counts. [stonegrove 2026-07-09]

## Billing views

- **`vwPCAMRRBillingSummary`** — MRR / seats / tenure per parent account. Join via
  `Companies.ParentCompanyAccountID`. Used to rank enterprise accounts (top-N by MRR).
  [mlappt 2026-07-16]
- **`AccountCancellation*` tables are AccuLynx's own subscription-billing records** (customers
  cancelling AccuLynx), not job/production data. Noise for tenant analysis.
  [stonegrove 2026-07-09]
- Money sources ranked: `JobPayments` (the ledger; received side) is the source of truth for
  receipts; `worksheet.InvoiceCache` (`AmountCollected`, `PaidDate`) is the best dated
  invoice-side source (`PaymentReceivedDate`/`RecordedDate` were empty);
  `worksheet.ApprovalGroup` is the modern worksheet/change-order header. The job
  money-summary `MoneyReceived` is deprecated (see Jobs section). [stonegrove 2026-07-09]

## T-SQL / Redash gotchas

- **SQL Server dialect:** you cannot put a subquery inside an aggregate. Compute EXISTS flags
  per-row in a CTE, then `SUM` the flags. [mlappt 2026-07-16]
- **Row-level pulls on `CalEvents` / `OB_Order` are prohibitively slow.** Keep Redash pulls
  aggregate-only — `GROUP BY` server-side, return summaries. [mlappt 2026-07-16]
- Load-safety recipe for any tenant pull: scope to the tenant first
  (`AccountNumber → Companies`), narrow column projection (no nvarchar(max) blobs, no message
  bodies), activity window via `@start`/`@end` variables, no `ORDER BY` on large extracts, and
  sanity-check row volume with a `COUNT(*)` under the same filters before exporting.
  [stonegrove 2026-07-09, accu_data/00-README]
- **CDC retention is short (~5 days observed on `OB_Order` change history).** Reschedule/churn
  analysis needs pulls on a matched cadence; a one-off CDC pull is a demo, not a rate.
  [stonegrove 2026-07-09]
- **Check your own WHERE clause before blaming retention.** A "44-day table limit" on payments
  turned out to be self-inflicted windowing; the table held ~7 months. [stonegrove 2026-07-09]
- Pull `.sql` files in projects are **reference-only T-SQL** (`runnable: false`) — they document
  the Redash extract and do not run in DuckDB. [mlappt 2026-07-16]
