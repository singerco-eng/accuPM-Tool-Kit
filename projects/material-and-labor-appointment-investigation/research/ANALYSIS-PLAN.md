# Analysis Plan — Material and Labor Appointment Investigation

Living source of truth for the data design. Append/retract; never overwrite.
Started 2026-07-16.

## Question
Do material/labor **orders** force a calendar appointment onto the **primary sales
rep's** calendar, and how much does that burden reps — focused on **enterprise
(high-MRR)** accounts?

## Scope (PM decisions, 2026-07-16)
- **Window:** June 2026 only (last full month; a full pull would be huge).
- **Segment:** enterprise = **TOP 100 active parent accounts by MRR** (`@TopN=100`,
  rank-based via `TOP (@TopN) ... ORDER BY lastBillAmount DESC`), not a $ threshold.
- **Metric:** ratio-focused (share of rep calendars that is order noise), not raw counts.
  MRR/seats/tenure cross-tab deferred, but the pulls are built so it drops in later.

### Calibration (pull 01a, run 2026-07-16 -> analysis-outputs/01a-mrr-band-histogram.csv)
Whole active book = 5,598 accounts, ~$10.65M/mo MRR. Seats scale hard with MRR
(<$2.5k band ~9 seats; $10k+ bands 77-377 seats). Top-100 lands just inside the
$10k+ band (115 accounts, ~$2.75M MRR = ~26% of the book, avg 77-377 seats) — i.e.
the biggest multi-rep sales orgs, where calendar clutter actually costs money.
Switch `@TopN` (e.g. 50 tighter / 200 broader) to move the cut.

## Mechanism (schema, verified against accu_data/table-schema.csv)
- `OB_Order.SupplierEventID` -> material delivery event; `OB_Order.CrewEventID` -> labor
  event. Both -> `CalEvents.EventID`. This order->event id link is the **exact** isolator
  (no EventType guessing needed).
- Whose calendar: `CalEvents.CalendarID` -> `Calendars.OwnerID`.
- Primary sales rep per job: `vwJobSalesReps.PrimarySalesPersonID` (also SoSalesPersonID
  = sales owner, ArSalesPersonID = A/R owner). This is the product's own rep computation.
- Appointment datetime: `CalEventDateTimes.Start` (datetimeoffset). Window on this.
- Account value: `vwPCAMRRBillingSummary` (parent-account MRR/seats/tenure), joined via
  `Companies.ParentCompanyAccountID`. Used here only to scope enterprise.
- Use the NEW calendar family (`CalEvents`), never legacy `dbo.CalendarEvents`.

## The pulls (reference-only T-SQL; Redash; aggregate-only)
1. **01 enterprise-accounts** — MRR-band histogram + enterprise account list. Sets `@MinMRR`
   (default $7.5k/mo). The `ent` CTE is inlined into 02-06.
2. **02 order-created-appointments** — volume of material vs labor order events on enterprise
   calendars in June (events, companies, calendars, jobs).
3. **03 rep-calendar-clutter-ratio** — HEADLINE. Per rep calendar: order events / all events
   = `pct_order_clutter`. Personal calendars only. Analyst takes the distribution.
4. **04 primary-rep-attribution** — confirms the events land on `PrimarySalesPersonID` (vs
   sales owner / A/R owner). `pct_on_primary_sales_rep` is the "is the bug real" number.
5. **05 eventtype-profile** — diagnostic; reverse-maps `CalEvents.EventType` codes for
   material / labor / real sales appointment.
6. **06 calendar-sync-exposure** — of affected reps, how many sync to Google/Outlook (the
   busy-blocking harm that breaks Calendly / AI scheduling).

## Open items / caveats
- **Id domain:** `Calendars.OwnerID`, `vwJobSalesReps.PrimarySalesPersonID`, and
  `JobDetails.DistributedTo` are assumed to be the same id (CompanyUserID). If pull 04's
  matches come back ~0, map one side through `CompanyUsers` (UserID <-> CompanyUserID).
- **`@start`/`@end` are UTC** datetimeoffset literals. If reps' calendar-day boundaries matter,
  shift to company-local time.
- **Recurrence:** order events are single occurrences; pulls use DISTINCT EventID to be safe
  if `CalEventDateTimes` ever has multiple rows per event.
- **Sync detection** (pull 06) uses `CompanyUsers.Google*Set`; newer sync is in `CalNylas*` —
  refine if those bits are stale for a tenant.
- **Attendees:** "whose calendar" is taken from `CalEvents.CalendarID` owner; `CalEventAttendees`
  is an alternative signal not used in v1.
- **Not yet run:** these are non-runnable references. Outputs land in `analysis-outputs/` as CSVs
  (add `datasets[]` + Sync) once the analyst runs them in Redash.

## OPEN (2026-07-16): pull 03 returned zero rows — calendar-system question
Pulls 02-06 target the NEW `dbo.CalEvents` family. Pull 03's denominator came back
empty, which means either the new system isn't where this data lives or the
`Calendars` join doesn't hold for it. Legacy `dbo.CalendarEvents` has first-class
`IsProductionEvent` / `IsInitialAppointment` / `GoogleEventID` flags — a strong sign
the "production vs appointment calendar" split (and Google sync) lives in LEGACY.
Diagnostic `pulls/00-diagnostic-calendar-system.sql` resolves which table holds the
order events + active June calendar data; pulls 02-06 get repointed based on it.
Likely outcome: switch to `dbo.CalendarEvents`, isolate via `IsProductionEvent = 1`
(cross-checked vs OB_Order.SupplierEventID/CrewEventID), owner via `Calendars.OwnerID`,
window on `DateFrom`, and read Google exposure straight off `GoogleEventID`.

## RESOLVED (2026-07-16, diagnostic 00 → 624807): table = NEW CalEvents
Diagnostic row: ent_companies=1585 (top-100 accounts = 1,585 locations); new_june=203,789;
**new_june_joincal=0**; legacy_june=0; supplier_in_new=3.76M, crew_in_new=6.58M (legacy
remnants 253k/281k). Conclusions: order events + active calendar data are in the NEW
`dbo.CalEvents` (legacy `CalendarEvents` is dead). The ONLY bug in pulls 02-06 is the
`dbo.Calendars` join — `CalEvents.CalendarID` is not a `dbo.Calendars` key. Owner mapping
for the new system is under test in `pulls/00b-diagnostic-owner-mapping.sql` (candidates:
CalendarID = CompanyUserID / UserID / CalSettings key / == PrimarySalesPersonID). Once the
owner mapping is known, drop the Calendars join from 03/04/06 and use it; keep everything
else (isolation via SupplierEventID/CrewEventID confirmed correct).

## RESOLVED (2026-07-16, diagnostic 00b → 624819): owner mapping
Row: order_events=51,724; distinct_calendars=4,537; distinct_primary_reps=5,023;
**calid_is_userid=51,724 (100%)**; calid_is_companyuserid=0; calid_in_calsettings=51,722;
calid_eq_primaryrep=0; createdby_eq_primaryrep=0; no_job_rep=0.

Confirmed facts:
- **`CalEvents.CalendarID` = `dbo.CompanyUsers.UserID`** (scoped by CompanyID). NOT a
  `dbo.Calendars` key, NOT a CompanyUserID. A calendar == a user.
- `vwJobSalesReps.*SalesPersonID` are **CompanyUserIDs**, a different domain than CalendarID
  (that's why calid_eq_primaryrep was 0 — a domain artifact, not a "no"). To test the bug,
  resolve owner UserID → CompanyUserID via `CompanyUsers`, then compare to PrimarySalesPersonID.
- Every order event's job has a primary rep (no_job_rep=0).
- ~51.7k order-created appointments hit ~4,537 rep calendars in June across the top-100 accounts.

Exact external-sync signal exists per event: `dbo.CalEventNylasEvents` (EventId) and
`dbo.CalEventGoogleIDs` (EventID). Pull 06 now counts order events actually pushed to a rep's
Google/Outlook calendar (real "marked Busy" harm), not a proxy.

Pulls repointed 2026-07-16: 03/04/06 rewritten to owner = CompanyUsers.UserID=CalEvents.CalendarID;
Calendars join removed. 02/05 never used Calendars (unchanged). 03 is now runnable for the headline.

## FINDING — pull 03 clutter ratio (2026-07-16 → 624844 → analysis-outputs/03-rep-calendar-clutter-ratio.csv)
Enterprise (top-100 accounts) rep calendars, June 2026: 5,383 rep calendars across 663
companies; 194,457 total events, 48,089 material/labor order events.
- **Weighted 24.7%** of all enterprise rep-calendar activity is machine-generated production.
- Median rep calendar **18.7%** production noise; mean **33.0%**.
- Distribution: 100% clutter = 615 cals (11.4%); 75-<100% = 520 (9.7%); 50-<75% = 529 (9.8%);
  25-<50% = 791 (14.7%); >0-<25% = 881 (16.4%); exactly 0% = 2,047 (38.0%).
- **~31% of rep calendars are MAJORITY (>=50%) production noise.**
Bimodal (big clean group + big cluttered group) — consistent with events piling onto specific
users. Pull 04 tests whether that user is the primary sales rep. Caveat: pull 03 counts all
personal calendars, incl. PMs/installers who *should* get production events; the sales-rep-
specific burden comes from 04.

## FINDING — pull 04 attribution (624849) & pull 06 sync exposure (624856), 2026-07-16
Pull 04 (analysis-outputs/04-primary-rep-attribution.csv): of 51,439 June order events (top-100),
**labor 100.0% and material 99.9% land on the primary sales rep**; only 19 total went to anyone
else. Confirms the hard-coded default (PEX-488).
Pull 06 (analysis-outputs/06-calendar-sync-exposure.csv): 51,386 order events; **13,428 (26.1%)
were pushed to a rep's EXTERNAL Google/Outlook calendar** (CalEventNylasEvents / CalEventGoogleIDs)
= marked Busy where it breaks Calendly/Google/AI booking. 980 rep calendars, 508 enterprise
companies affected. Still open: pull 02 (volume by material/labor) for the top-line count.

## FINDING — pull 00c sync-rate diagnostic (624864, 2026-07-16): why only 26% synced
Row: order_events=51,386; events_on_connected_reps=10,693 (20.8%); events_synced=13,428;
events_synced_on_connected=9,332; pct_synced_among_connected=87.3%; affected_reps=4,537;
connected_reps=846 (18.6%); reps_with_synced_events=980.
- **Primary reason the sync rate is "only" 26%: connection rate.** ~81% of affected reps have
  no external calendar connected, so their events can't sync. Sync-all-events holds for the
  connected minority.
- **Signal for the disconnect-after-spam theory (not proof):** 13,428 synced but only 9,332 on
  currently-connected reps → 4,096 synced events (30%) on reps not connected now; 980 reps have
  synced records but only 846 are connected → 134 orphaned. Consistent with connect→flood→
  disconnect, OR legacy-Google artifacts from a Nylas migration. Also pct_synced_among_connected
  is 87.3%, not ~100%. To confirm disconnection, test the cdc change-table for
  CalNylasConnectedCalendars (connect/disconnect timeline) — follow-up, not yet run.
- Narrative implication: low sync rate is NOT reassuring — it partly reflects reps avoiding/
  abandoning calendar sync because production events flood it (an adoption harm for the integration).
- CLARIFICATION (owner, 2026-07-16): Nylas = current integration; legacy Google = previous;
  some users still on legacy. So the 4,096 "synced-but-not-connected" orphans are largely legacy
  users (CalEventGoogleIDs, not in CalNylasConnectedCalendars), NOT disconnections. Diagnostic
  00d splits legacy vs Nylas; the clean disconnect signal is
  nylas_synced_but_not_nylas_connected (legacy can't explain those). Sync path: CalEventNylasEvents
  = Nylas, CalEventGoogleIDs = legacy Google.

## FINDING — pull 02 volume (624867, 2026-07-16 → analysis-outputs/02-order-created-appointments.csv)
June 2026, top-100 accounts: **51,386 material/labor order appointments** auto-created on rep
calendars in one month — labor 35,451 (69%), material 15,935 (31%). Labor spans 23,995 jobs /
4,385 rep calendars / 492 companies; material 13,220 jobs / 3,202 rep calendars / 434 companies.
~508 distinct company locations affected. Consistent with pulls 04/06 (51,386).

## FINDING — pull 00d legacy-vs-Nylas split (624870, 2026-07-16 → analysis-outputs/00d-legacy-vs-nylas-split.csv)
Of 13,428 externally-synced order events: **Nylas 6,556 (49%) / legacy Google 6,918 (51%)**, 46 both.
- **`events_nylas_connected = 0`** and `nylas_synced_but_not_nylas_connected = 6,556` → the join to
  `dbo.CalNylasConnectedCalendars` on `UserId = CalEvents.CalendarID AND CompanyId` matched NOTHING.
  So that table is keyed differently than assumed (its UserId is not the CompanyUsers.UserID domain,
  or connection lives elsewhere). Do NOT use it for Nylas-connection detection without re-keying;
  `CalEventNylasEvents.UserId`/`GrantId` is the reliable per-event Nylas signal.
- `google_synced_but_not_legacy_flagged = 1` → the legacy Google flag (CompanyUsers.Google*Set) IS reliable.
- **Correction to the 00c disconnect read:** the 4,096 "orphans" in 00c were Nylas-synced events my
  broken Nylas-connection join failed to match — NOT disconnections. **Disconnect-after-spam is NOT
  supported by the data on hand.** The 26% sync rate is driven by connection rate (most reps not
  connected), split ~50/50 legacy/Nylas. Testing disconnection still requires the cdc connect/
  disconnect history (follow-up, not run).

## DATA SET COMPLETE (June 2026, top-100 accounts by MRR) — headline numbers
- Volume: **51,386** order appts in one month (69% labor / 31% material), ~4,537 rep calendars, ~508 locations.
- Attribution: **99.9–100%** land on the **primary sales rep** (the hard-coded default).
- Clutter: **24.7%** of enterprise rep-calendar activity is production noise; median rep 18.7%;
  **~31%** of rep calendars are majority (>=50%) noise; 11.4% are 100%.
- External-sync harm (marked Busy): **26.1%** pushed to Google/Outlook — a floor, held down by
  ~81% of reps not being connected; concentrated in the connected minority.
- Scope: top-100 accounts ~ $2.75M+/mo MRR (~26% of book), 77-377 avg seats.

## Linked BUILD project (Linear — see connectors/linear/build-project-context.md)
Linear project **"Allow users to schedule Material & Labor appointments"** (team PEX, In
Progress) is the fix; this research is the why. Engineering already states the premise —
PEX-488: *"the appointment defaults to the primary sales rep and there's no way to pass a
different calendar or add attendees"* (code path `CreateCalendarAppointmentsForOrder`). Pull
04 measures that premise at 99.9–100%. Backend (PEX-627/906/907/908) done/testing; UI
schedulers (PEX-626/628/629/630/631) backlog; spec doc "Labor & Material Calendar Assignment".

## DECK REPLAN (2026-07-16, owner critique): integration/scale emphasis
Deck reframed around "this gunks up the calendar integration and suppresses its usage,
worst at scale." Changes: (1) move mechanism/framing BEFORE the customer-voice slide;
(2) make the voice slide a stylized quote treatment (bespoke), not bullets; (3) drop the
buried-calendar hero and the production-share distribution histogram ("confusing bar charts");
(4) on the mismatch slide say 100% (drop 99.9 / the 19). New data slides: production VOLUME per
rep at scale (pull 07), all-day whole-day Busy (pull 08), connected-rep external-calendar
composition (pull 09). Bespoke data layouts built earlier: data-flow, data-booking-block kept;
data-calendar, data-distribution built but now unused in this deck.
NOTE: our universe is top-100 accounts (all large, ~$10k+ MRR, tens–hundreds of seats), so the
scale gradient (07) bands the top-100 by SEAT QUARTILES — we show escalation *within* enterprise,
not small-vs-large (we don't have small accounts in this pull).

## FINDING — pulls 07/08/09 (2026-07-16): the story is ALL-DAY + concentration
- **Pull 08 (all-day):** 51,386 order events; **86.6% are all-day (44,488)**; of synced ones, 88.5%
  are all-day. All-day = the rep is marked Busy the WHOLE day, not a slot. Killer stat.
- **Pull 09 (connected rep composition):** synced events 98,413; production 13,428 = **13.6%** by
  count (minority) but 88.5% all-day → ~7.5 synced production/connected rep × 0.885 ≈ **~7 whole
  workdays/month (~30%) blacked out**. 1,782 connected reps. The minority of events dominates
  availability. This is the "prevents booking / choking the integration" payoff.
- **Pull 07 (load by size):** per-rep is FLAT, not higher at scale (tier1 20.5, t2 10.7, t3 12.3,
  t4 10.0; overall ~11.3/rep). BUT the largest seat tier (140–1160 seats, avg 439) = **54% of all
  production events (27,841) and 62% of reps hit (2,791)**. So "at scale" = volume CONCENTRATION +
  breadth, not per-rep intensity. Deck slide framed honestly as concentration. Seat tiers:
  t1 37–66, t2 67–90, t3 94–139, t4 140–1160.

## Deck final data-slide set (10 slides): title · frame(mechanism) · voice(stylized quotes) ·
transition · mismatch 100% (data-flow) · all-day whole-day Busy (data-booking-block, hero) ·
volume+concentration (data-volume) · why · transition green · doing. New layouts added:
data-quotes, data-volume. (data-calendar, data-distribution now unused.)

## Corroboration (UserVoice — see context/uservoice-summary.md)
Two merged suggestions (40348333: 14 votes; 48648254: 6 votes/11 supporters), children 2016->2026.
Customer language ("material delivery", "labor start/ticket", "assigned/primary sales rep",
"marked Busy") maps 1:1 onto the mechanism above.
