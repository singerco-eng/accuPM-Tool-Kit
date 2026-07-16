# UserVoice — the complaint, summarized

PM-supplied orientation. Raw exports are in `context/attachments/` (two UserVoice
suggestions, 12 CSV files each; most companion files are empty). This note is the
index and the pulled-out signal. It is *what customers said*; the data design and
findings live in `research/`.

## The complaint in one line

When a **material order** or **labor order** is created, AccuLynx auto-creates a
calendar appointment (material delivery / labor start) that lands on the **assigned
sales rep's calendar** — and, for companies syncing to Google/Outlook/iCal, marks
that rep **Busy**. Reps want their calendar to hold *sales appointments* only.

This maps cleanly onto the schema: an order (`OB_Order`) writes `SupplierEventID`
(material delivery) and `CrewEventID` (labor/crew) into `CalEvents`, and those events
attach to the calendar owned by the job's assigned rep (`JobDetails.DistributedTo`).
The customer language ("material delivery", "labor start/ticket", "assigned rep")
is the product-surface name for exactly those rows.

## The two suggestions exported

| UV id | Title | Votes | Supporters | State | Opened |
|---|---|---|---|---|---|
| **40348333** | Enhancements to Production Calendar Events (sharing, syncing, owner) | 14 | 14 | published; **added to Product Signals** | 2020-05-05 |
| **48648254** | Option to Disable Production Events Sync w/ Google Calendar | 6 | 11 | approved; "Watching to Gauge Interest" | 2024-07-17 |

Both are **merge masters** — UserVoice rolled many duplicate tickets into them. The
merged children span **2016 → 2026**, i.e. this is a long-standing, recurring theme,
not a recent regression. Notable children:

- **13073982** — "Option to Assign Production Events to Someone Besides the Sales Rep"
  (11 votes, 8 supporters, opened **2016-03-22**) — the oldest and clearest framing.
- **51222127** — "Google Calendar Clutter" (2026-04) — reps' slots read as taken, breaks AI scheduling.
- **34077103** — "Appointment Cal vs Production Cal" (2018-04).
- Plus ~12 more (labor-ticket-on-wrong-calendar, double-booking, Calendly/Google booking blocked, etc.).

## Representative verbatims (attributed by company)

- **Paramount HS** (2026-05): "Labor and Material Orders only appear on the Assigned
  Company Reps calendar." Wants to assign them to another user.
- **Rooftastic** (2025-02): "prevent Labor Start and Material Deliveries from being
  synced over/assigned to the Assigned Rep's Google Calendar. This is causing the
  Company Rep's schedule to appear full."
- **Kolar Roofing** (2025-04): material deliveries on Google "blocks up the calendar…
  which has cost the time and money going to an address that is not an actual
  appointment but a material delivery."
- **Desert Sky Roofing** (2026-04): "sales reps get their calendars cluttered with
  Labor tickets and delivery tickets. Because of this, our AI automations think those
  time slots are taken."
- **Pressure Point Roofing** (2026-01): "the material and labor clutter up our outlook
  calendar. We prefer that only the appointments get pushed over."
- **Prominent Construction** (2021-04): "The labor only shows up on the sales reps calendar."
- **KGUARD One Stop** (2020-10): "the sales reps shouldn't see the labor schedule or
  material delivery schedule on their calendars… it gets in the way of their actual appointments."
- **KGUARD Ohio** (2016-03): "confusing whether it is an install or a sales appt… The
  sales reps do not have anything to do with the production."

## Recurring sub-themes (for the brief)

1. **Wrong owner** — production events belong to install/production staff, not the sales rep.
2. **Calendar clutter** — reps can't see their real appointments among delivery/labor rows.
3. **Busy/Free breakage** — synced events read as *Busy*, so Calendly / Google booking / AI
   schedulers treat reps as unavailable. Several say Google told them it's AccuLynx's side.
4. **No control** — asked-for fixes: pick which event types sync; reassign the owner;
   add production staff as attendees; mark production events Free.

## Caveats

- `supporter_mrr` is **blank** in these exports — no dollar figure from UserVoice. Account
  value has to come from the billing side (deferred; this pass is ratio-only per the PM).
- Vote/supporter counts undercount true demand: the same complaint arrives as support
  tickets and churn conversations, not just UserVoice votes.
