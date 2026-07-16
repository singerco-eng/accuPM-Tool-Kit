# Appointment Outcomes — Adoption Analysis (as of 2026-07-14)

Feature released 2026-03-25 (customer-facing 03-26). Analysis by Corey + Claude, July 14 2026.
Written to be self-contained for a follow-on agent: schema facts, data files, findings, and open leads.

## Schema facts (hard-won — do not rediscover)

- Outcomes live in the NEW calendar system: `dbo.CalEvents` family, NOT legacy `dbo.CalendarEvents`.
  - `dbo.CalEventOutcomes` (EventId, OutcomeId, CreatedDate = when outcome applied, InstanceDate for recurrences)
  - `CalEventOutcomes.EventId → dbo.CalEvents.EventID` (joining to `CalendarEvents.CalendarEventID` matches ZERO rows and scans forever — this mistake was made once already)
  - `dbo.CalEvents` carries `CompanyID` directly; `CalEventDateTimes.Start` has the appointment datetime if needed
  - `dbo.CalOutcomes` = outcome definitions (CompanyId NULL = global system row)
- **Seeding gotcha:** at rollout every company was seeded its OWN copies of the 3 defaults (Reschedule, No-Show, Completed). 11,163 companies have exactly that trio. The global system rows (CompanyId NULL) have 0 applications. So `IsSystemOutcome`/`CompanyId IS NOT NULL` does NOT mean "customized". "Truly custom" = outcome names beyond the seeded trio.
- MRR: `dbo.vwPCAMRRBillingSummary` (one row per parent account; `lastBillAmount` ≈ current MRR), join via `Companies.ParentCompanyAccountID`. Billing is PARENT-ACCOUNT level — multi-location accounts (e.g. "Toledo Office", "Gurnee Illinois" are branches) share one bill; always dedupe by ParentCompanyAccountID when summing MRR.
- Keep all queries aggregate-only (GROUP BY server-side). Row-level pulls on these tables are prohibitively slow.

## Data files

| File | Contents | Query |
|---|---|---|
| `~/Downloads/622839_2026_07_14.csv` | Per-company usage: first/last outcome date, totals, Mar–Jul monthly counts (880 rows) | `21-appointment-outcome-adoption.sql` |
| `~/Downloads/22a.csv` | All outcome definitions per company (35k rows, mostly seeded trio) | `22-outcome-usage-depth.sql` (22a) |
| `~/Downloads/22b.csv` | Usage per company × outcome name (1,459 rows) | 22b |
| `~/Downloads/22c.csv` | Denominator: events created per company since Mar (8,432 companies) | 22c |
| `~/Downloads/23.csv` | Company → parent account MRR, seats, tenure (11,225 rows, Active accounts) | `23-company-mrr.sql` |

Segments used throughout (as of 2026-07-14): **habitual** = 10+ distinct days used; **light** = other use in last 30 days; **churned** = no outcome in 30+ days; **never** = calendar events but zero outcomes.

## Headline numbers

- 16,321 outcomes applied YTD across 16,246 appointments and 880 companies.
- Monthly: Mar 56 → Apr 3,284 → May 3,267 → Jun 6,105 → Jul pacing ~8,300 (278/day vs Jun 204/day). **Volume still accelerating**; July's lower active-company count is a partial-month artifact.
- June spike: 384 first-time companies (2× any other month) — find out what shipped/was announced in June and repeat it.
- Segments: 96 habitual / 498 light / 286 churned / 7,552 never (of 8,432 event-creating companies).
- Against Corey's calendar-adoption metric of 2,347 companies: **37% tried, 25% currently active (594), ~4% habitual**.
- Adoption is shallow: median company has applied 2 outcomes ever; 71% ≤5; 416 companies (47% of triers) used it exactly one day. Top 10 companies = 43% of all volume.
- Cohort retention into July: Mar 48%, Apr 27%, May 40%, Jun 36%. Churn happens mostly after the FIRST session.

## MRR findings (deduped by parent account; universe = 4,958 billing-active accounts, $10.41M MRR)

| Segment | Accounts | MRR | % of MRR |
|---|---|---|---|
| Habitual | 85 | $949K | 9.1% |
| Light | 429 | $2.33M | 22.4% |
| Churned | 235 | $752K | 7.2% |
| Never | 4,209 | $6.38M | 61.2% |

- **10% of accounts engaged = 32% of MRR.** Adopters skew big: habitual avg $14.8K MRR / 92 seats vs never $8.4K / 63 seats. Feature is landing with the highest-value segment.
- Tenure has NO effect on adoption (7–9% across <1yr to 6yr+): won't self-fix via new cohorts; needs installed-base activation.

## Custom-outcome signal (strongest predictor found)

Only 130 companies created outcomes beyond the seeded trio. Truly-custom rate by segment: habitual 27%, light 7%, churned 8%, never 1%. Among triers, customizers are 3.4× more likely to become habitual (31% vs 9%), retain better (74% vs 67% still active), median 9 vs 2 outcomes. Correlation not causation, but supports pushing customization in onboarding/CS.

**41 companies configured custom outcomes and never applied any** — warm CS list ("configured and stuck").

## Usage archetypes (from outcome names, 22b)

1. **Sales-disposition CRM** (power users): Allstate Exteriors London OH (39 custom outcomes, `CSR - Confirmed/Canceled`, `DNS - *`), Batterbee (`Demo - No Sale`/`Sale`/`No Demo`), Grand View (coded `(R)`/`(C)` scheme), On Top Roofing. Door-knocking vocabulary in the long tail (`sit`, `burn`, `be back`, `rehash`, `DNS`).
2. **Simple completion logging**: Hulsey, Shane David, Thomas Quality, Kyro — essentially only `Completed`, but the HIGHEST penetration (40–60% of appointments).
3. **Pre-appointment confirmation workflow** (off-label): Barnett (`Confirmed`, `Need to confirm`, `Move up candidate`), Toledo Office (`Needs Reset`) — outcomes used as scheduling status.

Penetration among even top users is 17–43% of appointments. Standout expansion target: **Gurnee Illinois — $32.9K MRR, 6.9% penetration**.

## Open leads / suggested next steps

- Identify the June catalyst (release/announcement) behind the 384-company adoption spike.
- CS target lists: (a) 41 configured-but-never-used, (b) 235 churned accounts sorted by MRR ($752K at stake), (c) low-penetration whales like Gurnee.
- First-session experience is the leaky point of the funnel (47% one-day users) — candidate for product work.
- Not yet done: per-company penetration distribution across ALL adopters (21 ∩ 22c join exists in the CSVs, only computed for top 12); outcome-name taxonomy clustering; branch-level rollup to parent accounts for usage (usage was company-level, MRR account-level).
