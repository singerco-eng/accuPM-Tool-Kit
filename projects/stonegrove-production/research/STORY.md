## TL;DR (for agents — read this, then offset-read sections below)

*Navigational aid inserted 2026-07-16. Everything below the divider is the original briefing, unaltered.*

**Current state (as of 2026-07-16):**

- What this is: internal briefing for the StoneGrove process conversation — the narrative layer over research/ANALYSIS-PLAN.md. Every number recomputed from raw extracts, traceable to analysis-outputs/.
- Basis: one account (StoneGrove roll-up), ~4,800 production orders, 2026-03-25 to 2026-07-08, across the 19 sub-companies with enough volume to analyze.
- Core claim: order status is the designed record of production, but the 19 companies mostly do not use it that way; only ~2.5% of orders have completion recorded in two places, and "complete" means something different at each company.
- Order-level gaps: no cancelled-ORDER record (cancelled job exists, used ~once) and no history for a changed labor order (~5-day CDC only). Framed as discovery questions for the conversation, not claims.
- Orders are not linked to the estimate or the financial worksheet; upstream changes do not surface downstream. Unknown whether customers lose work to this — also a discovery question.
- Reading rules (Part 1): labor-completed is the honest record-keeping measure; material-delivered is partly supplier automation; crew-app completions never reach the order by design.
- Pilot KPIs tested (Part 4): install cycle time and schedule adherence are real today for the companies that mark; open-book KPIs blocked by the churn gap.
- Audited against sources 2026-07-14 (ANALYSIS-PLAN section 22) with user-directed edits through 27b; current as of that date.

**Section index** (line numbers include this header; if offsets drift, grep the section title):

- ~L41 — Basis, the short version, and the five walk-in questions
- ~L55 — Part 1 — How the system is designed
- ~L72 — Part 2 — How StoneGrove actually uses it
- ~L74 — 2.1 Baseline — who orders labor/materials, and from whom
- ~L80 — 2.1 Materials — who orders through us
- ~L112 — 2.1 Labor — who runs crews through the system
- ~L144 — 2.2 The green light — when Approved gets stamped
- ~L158 — 2.3 The order record — who does it the opinionated way
- ~L162 — 2.3 Materials — who marks deliveries, who has it done for them
- ~L201 — 2.3 Labor — ordered, crew assigned, dates scheduled, marked complete
- ~L242 — 2.4 The field record — the mobile crew app
- ~L255 — Part 3 — How we think they should be using it
- ~L277 — One job, two descriptions — money moves while the crew works
- ~L289 — Ideas to pressure-test in the research conversation
- ~L300 — Part 4 — The payoff: what clean data buys them
- ~L316 — We tested it — the KPIs are real today for companies that mark
- ~L340 — Per-company recording profiles (reference table)

---

# How StoneGrove Records Production in AccuLynx — and How We'd Want Them To
### Internal briefing — for the StoneGrove process conversation

**Basis:** one account (the StoneGrove roll-up), ~4,800 production orders, March 25 – July 8, 2026, across the 19 sub-companies with enough volume to analyze. The account holds ~140 location records, but almost all are inactive historical branches (35+ old "Ridge Valley Exteriors – [city]" entries alone), sandboxes, or test/marketing copies — only ~20 are active operating companies, and these 19 are the ones with real production to measure. Every number here was recomputed from raw extracts and is traceable to `analysis-outputs/`.

**The short version:** our design intent is that the **order status** is the record of production — but StoneGrove's 19 companies mostly aren't using it that way. Each picked its own combination of the four recording places (the Approved milestone, order statuses, the mobile crew app, workflow statuses). Almost no order has its completion recorded in two places (2.5%), "complete" means something different at each company, and at the order level there's no record of a cancellation or of a change to a scheduled labor order.

**What this briefing is for** — four questions to walk into the StoneGrove conversation with:

- **Where do we need to improve?** The gaps are at the **order** level. A cancelled *job* has a home in the product; a cancelled *order* does not — and across 2,289 approved jobs, even the job-level path was used exactly once. Is that because churn is handled off-platform, or because cancellation really happens per order (one trade dies, the job lives on) with nowhere to record it? Whether order-level granularity matters is a question to answer with StoneGrove, not a claim to walk in with. Scheduling has the same shape: a **changed labor order** — rescheduled, re-crewed, re-scoped — keeps no history; we don't track the diff on the labor order (changes are visible only ~5 days in the change-capture table).
- **Do upstream changes need to reach the order?** An order isn't linked to the estimate or the financial worksheet — it's its own entity. So when the scope or money changes upstream, nothing surfaces it downstream; bridging that is a manual office process today. We don't know whether customers actually lose work to this — the data can't tell us — so it's a discovery question for the conversation, not a finding.
- **What do they need to track?** Which production events actually matter to their operation — completion, cancellation, reschedules, rework — and where does each one naturally get captured: by the office, by the crew in the field, or on the job file?
- **What's their end goal?** Beyond revenue, what production KPIs do they want — crew speed, completion rate, rework, deposit collection? Today the data shows what each office measures by accident; the conversation is about what they'd measure on purpose.
- **Do they want to standardize — and can they?** Their recording habits already follow their business type: new-construction offices stamp Approved at contract signing, claims-driven offices track completion through insurance billing, retail shops run leaner records. One playbook per customer type may be realistic where one playbook for all 19 is not.

---

# Part 1 — How the system is designed

The intended record of production is the **order**, with two tracks per order:

- **Materials:** when the order truly runs through an integrated supplier, "ordered" is marked automatically (99.7% in this account) and "delivered" is marked by the supplier's status feed — reliably for SRS (88%) and ABC (81%), less so for Beacon/QXO (66%). Anything else — including a manually created order that merely *names* an integrated supplier — has to be marked by hand.
- **Labor:** "completed" is **always manual** — someone in the office has to mark it. There is no automatic path.
- **The mobile crew app does not update the order.** When a crew closes out in the app, that GPS-stamped completion lives in the app's own record; the order still reads incomplete until the office separately marks it.
- **Workflow statuses** are job-level and free-form per company — built for pipeline visibility, not as the order-level production record.

Three reading rules fall out of this design, and they change how the usage data below should be read:

1. **The labor-completed column is the honest measure of record-keeping.** It's the only mark that requires a deliberate human act on every order.
2. **The material-delivered column is partly automation.** Some share of those marks is integrated suppliers doing it for them — a high materials number is not evidence anyone is keeping records.
3. **Crew-app completions never reach the order by design.** A field-first company can look "dark" at the order level while its crews are diligently closing out — that disconnect is our architecture, not their neglect.

---

# Part 2 — How StoneGrove actually uses it

## 2.1 First, the baseline — who orders labor, who orders materials, and from whom

Before judging anyone's recording, establish what each company even *orders* through AccuLynx. Materials and labor are counted separately below — a combined order carries both a material half and a labor half, and each half is counted on its own side. (Detail: `labor_material_baseline_wide.csv`, `trade_material_attach.csv`.)

**Which trades even have materials to order.** Homogenized across all 19 companies' custom trade names, materials only really exist in two trades: **Roofing (55% of orders carry materials) and Siding (48%)**. Everything else is labor by nature — Dumpster, Material Run, and QC orders carry materials exactly 0% of the time, Repair 7%, and even Gutters mostly runs as labor (25%). So no chart needed for those: **never judge a company's material ordering on its repair, logistics, or service book.** The materials question only applies to roofing/siding-type work.

### Materials — of the orders where materials *could* be ordered, who orders them through us?

Looking only at each company's **Roofing/Siding/Gutters/Windows orders** (the trades where materials apply):

| Company | Orders in material trades | Ordering materials through us | Via SRS/Beacon/ABC (integrated) |
|---|--:|--:|--:|
| Ace Pro Roofing | 103 | 100% | 100% |
| McClellands | 310 | 97% | 94% |
| A-R St. Louis | 46 | 96% | 0% |
| Arrowhead | 35 | 91% | 97% |
| A-R Roofing LLC | 445 | 82% | 4% |
| TEC-Hartford | 9 | 78% | 78% |
| Colony-Atlanta | 26 | 73% | 0% |
| Bigfoot-Orlando | 21 | 71% | 0% |
| The Exterior Company | 105 | 70% | 63% |
| Bigfoot | 39 | 67% | 0% |
| TEC Western PA | 155 | 63% | 59% |
| Ridge Valley Raleigh | 36 | 53% | 50% |
| Integrity Roofing | 421 | 47% | 58% |
| Moss Roofing | 493 | 42% | 42% |
| Ridge Valley SWFL | 168 | 41% | 39% |
| Moss-Cincinnati | 17 | 35% | 35% |
| **Lifetime Roofing** | 147 | **0%** | 0% |
| **Golden Group** | 41 | **0%** | 0% |
| Guns N' Hoses | 540 | **0%** *(but see the call-out below — the roofs are theirs)* | 0% |

The answer to "who should order materials but doesn't use us": **Lifetime and Golden Group — two roofing companies whose roofing orders never carry materials.** They're buying shingles somewhere; none of it goes through AccuLynx.

**The bucket that matters most commercially: companies that create material orders through us but not through an integrated supplier** — we earn on the integrated-supplier volume, not on the order record itself. Audited (2026-07-14, `nonintegrated_supplier_audit.csv`), this bucket has a surprising shape: it is almost never a *different* supplier's name on the order. Named non-integrated suppliers account for just **20 orders and ~$7K account-wide** (a local metal fabricator, two regional yards, a big-box run — and zero SRS/Beacon/ABC trade-name variants hiding in the data). The volume is instead **material orders with NO supplier attached at all: ~455 orders carrying ~$1.59M of material value** at five companies — A-R Roofing ($644K across 350 orders), Colony-Atlanta ($529K across 19 commercial-sized tickets), Bigfoot ($181K), A-R St. Louis ($137K), Bigfoot-Orlando ($95K). Ground truth confirmed it (pull 19): **none of those orders appear in any integration table** — the spend really is off-integration. Whether it lands at a supplier we integrate with (placed by phone/portal) or somewhere else entirely is the discovery question, and the $1.6M is a clean, concrete revenue number to walk in with. There's also a second, even easier convertible bucket: **390 orders that already NAME an integrated supplier but were placed outside the integration** (2.3) — those companies already buy from SRS/QXO/ABC; the ask is just to click the order through instead of typing it. A second tier runs materials through us on **less than half** their material-trade work: Moss (42%), Ridge Valley SWFL (41%), Moss-Cincinnati (35%), Integrity (47%).

**And GNH deserves a second look before writing its 0% off as "labor sub by design."** Its logistics orders aren't hauling-for-hire — they're servicing its own installs: **99% of its Material Run and Dumpster orders sit on a job that also has an install trade**, material runs land on or before the roof crew's start (median gap 0 days, 39% same-day), and dumpsters drop a median 2 days before the roof starts. So GNH is running full roof installs and delivering the materials to them with its own trucks — the material *purchase* just never touches AccuLynx. Whether someone else buys those materials (a true sub arrangement) or GNH buys them off-platform is a question for StoneGrove — but if it's the latter, GNH is a third no-materials roofing operation alongside Lifetime and Golden, not an exempt case. (Their "Material Run" orders do double as delivery records — GPS-closed in the crew app 62% of the time — though integrated-supplier deliveries come with the webhook's own GPS and drop-off photo, so that's parity, not an advantage.)

### Labor — who runs crews through the system

Of each company's **labor-bearing orders** (labor-only plus the labor half of combined orders):

| Company | Labor orders | Crew assigned | Dates scheduled |
|---|--:|--:|--:|
| Guns N' Hoses | 1,436 | 100% | 98% |
| Lifetime Roofing | 148 | 98% | 100% |
| Golden Group | 45 | 100% | 100% |
| TEC Western PA | 349 | 92% | 87% |
| The Exterior Company | 202 | 87% | 77% |
| TEC-Hartford | 30 | 100% | 100% |
| Bigfoot | 49 | 100% | 100% |
| Bigfoot-Orlando | 25 | 100% | 100% |
| Colony-Atlanta | 13 | 100% | 100% |
| Ridge Valley SWFL | 141 | 96% | 95% |
| Ridge Valley Raleigh | 21 | 95% | 95% |
| Arrowhead | 22 | 95% | 77% |
| Moss Roofing | 511 | 81% | 79% |
| Moss-Cincinnati | 20 | 80% | 80% |
| A-R Roofing LLC | 295 | 70% | 75% |
| Ace Pro Roofing | 25 | 100% | 48% |
| Integrity Roofing | 274 | 29% | 22% |
| A-R St. Louis | 25 | 16% | 16% |
| McClellands | 284 | **0%** | 0% |

Baselines to carry forward:

- **Pure crew calendars** (GNH, Lifetime, Golden): all-labor books, ~100% crews assigned, zero materials through us. For them AccuLynx *is* the crew schedule — and for Lifetime and Golden that's despite being roofing companies (see materials table above).
- **Ace Pro barely uses the labor system**: its book is 103 SRS material orders and just 25 labor orders — crews assigned on all 25, dates on only half. Its material marks are almost certainly SRS automation, not a person. *(Integrity is a milder version: 274 labor orders, crews on 29%.)*
- **McClellands has assigned a crew on exactly one of 284 labor orders.** Its labor rides inside combined supplier purchases (94% supplier-attached) — labor exists in AccuLynx only as a line on a purchase, which is why its only completion signal is the job-level workflow status.

## 2.2 The green light — when "Approved" gets stamped

Users stamp Approved at whatever moment fits their process, and the data shows **three distinct habits**. This matters because every downstream "days since approval" number means something different per habit:

| Stamping habit | What the gap to first crew start measures | Companies (median days to first start) |
|---|---|---|
| **At go-time** (crew booked) | Real mobilization speed | TEC Western PA (1), The Exterior Company (5), Arrowhead (5), Bigfoot (5), Bigfoot-Orlando (6), TEC-Hartford (7), Guns N' Hoses (7) |
| **Mixed** | Partly speed, partly process | Ridge Valley SWFL (7), Golden (9), Moss (9), Ridge Valley Raleigh (12), Moss-Cincinnati (13), Lifetime (15) |
| **At contract signing** (weeks before production exists) | Whole sold-to-started wait | Integrity (19), McClellands (21), A-R Roofing (23), A-R St. Louis (24), Ace Pro (41) |

**Read the table this way:** TEC Western PA's "1 day" and Ace Pro's "41 days" are not the same measurement. TEC stamps Approved when the crew is booked, so its 1 day means crews mobilize fast. Ace Pro stamps Approved when the customer signs, so its 41 days is everything that happens between the sale and the first crew. Same field, two different clocks — you can't rank one against the other.

Neither habit is wrong for the business. Integrity builds new construction: approval naturally happens at contract, then the job waits on the builder's schedule. A-R works insurance claims: approval happens when the claim settles. The habit fits the company — it just means the same field measures different things.

## 2.3 The order record — who does it the opinionated way

This section measures each company against the intended process, on the orders they actually run (baseline, 2.1). Materials and labor separately, grouped by company type. Detail in `analysis-outputs/order_record_funnels.csv`.

### Materials — who marks deliveries, and who has it done for them

Deliveries from **SRS, Beacon (now QXO), and ABC Supply** run through integrations — the supplier webhook can mark delivery automatically, with GPS and a drop-off photo. Any other path means a person has to mark it. The table below uses supplier-NAME matching; **pull 19 (run 2026-07-14) checked every name-matched order against the integration ground-truth tables** (`SRS_Orders`/`Beacon_Orders`/`ABC_Orders`), and three findings change how to read it:

- **A third of "integrated" orders were never integration-placed.** Of 1,161 integrated-name material orders, 771 (66%) truly went through the integration; 390 are the supplier's name typed onto a manually created order. The proxy over-counts, never under-counts (zero placed orders lack the name). Truly-placed share varies wildly by company: Moss 99.5%, Ace Pro 99%, Integrity 80%, McClellands 51% — and **TEC Western PA 15% / The Exterior Company 1.5%: the TEC brand names integrated suppliers but places its orders outside the integration**, then marks deliveries by hand.
- **The integration reliably auto-marks ORDERED (99.7%), not DELIVERED.** Delivered marks on truly-placed orders run 78% overall and depend on the supplier's status feed: SRS 88%, ABC 81%, **Beacon/QXO only 66%**. So yes — not all supplier orders get marked delivered in our system, even genuinely integrated ones.
- **"No/other supplier" below almost never means a rival supplier's name** — named non-integrated suppliers total 20 orders (~$7K) account-wide; that column is overwhelmingly orders with *no supplier attached at all* (2.1).

Share of each company's *material-bearing* orders:

| Company type / company | Material orders | Via SRS/Beacon/ABC (name-matched) | Marked delivered — integrated name | Marked delivered — no/other supplier |
|---|--:|--:|--:|--:|
| *Full exterior + service* | | | | |
| TEC Western PA | 115 | 83% | 78% | 60% |
| The Exterior Company | 80 | 86% | 81% | 27% |
| TEC-Hartford | 8 | 100% | 75% | — |
| *Full exterior multi-trade* | | | | |
| Moss Roofing | 213 | 100% | 74% | — |
| McClellands | 302 | 94% | 29% | 0% |
| Ridge Valley Raleigh | 20 | 90% | 83% | 100% |
| Moss-Cincinnati | 6 | 100% | 83% | — |
| *Roofing + repair* | | | | |
| Ridge Valley SWFL | 88 | 84% | 80% | 86% |
| Ace Pro Roofing | 103 | 100% | 88% | — |
| Bigfoot | 27 | 0% | — | **0%** |
| Bigfoot-Orlando | 15 | 0% | — | **0%** |
| *New construction* | | | | |
| Integrity Roofing | 206 | 98% | 71% | 0% |
| *Claims-driven* | | | | |
| A-R Roofing LLC | 366 | **4%** | 88% | **78%** |
| A-R St. Louis | 44 | 0% | — | 36% |
| Arrowhead | 32 | 100% | 66% | — |
| *Retail* | | | | |
| Colony-Atlanta | 19 | 0% | — | 0% |

*(GNH, Lifetime, and Golden order no materials — no rows to show.)*

What this table says, ground-truth adjusted: **material marking splits into companies the webhook covers and companies with a hand-marking habit.** Where the office relies on the webhook and the order didn't truly go through it, nothing gets marked — McClellands, Integrity, and Moss mark **0%** of their named-only orders, which is exactly why McClellands' delivered rate collapses to 28% (half its QXO-named orders were never integration-placed, and even the placed half rides Beacon/QXO's weak 66% status feed). The genuine manual habits: **A-R Roofing** (350 no-supplier orders, ~$644K, hand-marks 78% of those deliveries) and **the TEC brand** (TEC Western PA and The Exterior Company hand-mark 76–81% of their named-only orders — consistent with being the account's model record-keepers on labor too). Bigfoot, Colony, and A-R St. Louis have essentially no marking path at all: no integration, no habit.

### Labor — ordered → crew assigned → dates scheduled → marked complete

Every step here is a person. Share of each company's *labor-bearing* orders making it through each step — **all percentages, including "Marked complete," use ALL labor-bearing orders as the denominator**, not just the scheduled ones. (On a scheduled-only denominator the habit companies look even better — A-R Roofing 67%→90%, The Exterior Company 78%→90%, TEC Western PA 74%→82%, Moss 64%→78% — while the zero-completion companies stay at zero either way. Detail: `labor_completed_denominators.csv`.)

| Company type / company | Labor orders | Crew assigned | Dates scheduled | **Marked complete** |
|---|--:|--:|--:|--:|
| *Labor/logistics sub* | | | | |
| Guns N' Hoses | 1,436 | 100% | 98% | 1.5% *(closes out in the crew app instead — 2.4)* |
| *Full exterior + service* | | | | |
| TEC Western PA | 349 | 92% | 87% | **74%** |
| The Exterior Company | 202 | 87% | 77% | **78%** |
| TEC-Hartford | 30 | 100% | 100% | **77%** |
| *Full exterior multi-trade* | | | | |
| Moss Roofing | 511 | 81% | 79% | 64% |
| McClellands | 284 | **0%** | 0% | 0% |
| Ridge Valley Raleigh | 21 | 95% | 95% | 71% |
| Moss-Cincinnati | 20 | 80% | 80% | 35% |
| *Roofing + repair* | | | | |
| Ridge Valley SWFL | 141 | 96% | 95% | 54% |
| Ace Pro Roofing | 25 | 100% | 48% | **0%** |
| Bigfoot | 49 | 100% | 100% | **0%** |
| Bigfoot-Orlando | 25 | 100% | 100% | **0%** |
| *New construction* | | | | |
| Integrity Roofing | 274 | 29% | 22% | **0%** |
| *Claims-driven* | | | | |
| A-R Roofing LLC | 295 | 70% | 75% | 67% |
| A-R St. Louis | 25 | 16% | 16% | 12% |
| Lifetime Roofing | 148 | 98% | 100% | **0%** |
| Arrowhead | 22 | 95% | 77% | **0%** |
| *Retail* | | | | |
| Golden Group | 45 | 100% | 100% | **0%** |
| Colony-Atlanta | 13 | 100% | 100% | **0%** |

The funnel exposes exactly where the process breaks, and it's not where you'd guess:

- **The opinionated way, working:** the TEC brand, Moss, Ridge Valley, and A-R Roofing carry 54–78% of labor orders all the way through. When TEC marks, it marks same-day; Moss ~2 days behind the crew's scheduled finish; Ridge Valley ~6 days behind (the mark's date is the office's, not the crew's).
- **Everything except the last click:** Lifetime, Golden, Bigfoot ×2, Colony, and Arrowhead assign crews and schedule dates on **95–100%** of labor orders — then mark **zero** complete. They aren't avoiding the labor system; they run it fully as a calendar and never close the record. Their "done" lives in custom job-level workflow statuses instead — Lifetime moves 85% of its jobs into a "Completion" stage ("Depreciation Released"), Colony 55% ("Repair Complete"), Bigfoot 53%, Bigfoot-Orlando 45%, McClellands 40% ("Install Complete"), Golden 31% ("Final Walkthrough"). One free-form flag for the whole job, meaning something different at each office: McClellands' status says the roof is done, Lifetime's says the insurance billing is done, and the product can't tell those apart — and no record of which trades or orders finished.
- **Not really in the labor system:** McClellands (0% crews — labor rides inside supplier purchases), Integrity (29% crews), A-R St. Louis, Ace Pro (25 labor orders, half scheduled). For them the last click isn't the problem; the funnel never starts.

**Process question for StoneGrove:** six companies do every step except marking complete. What happens in their office on the day a crew finishes — and what are they looking at instead of the order?

## 2.4 The field record — the mobile crew app

The crew app is the only completion record that comes from the job site itself, GPS-stamped when the crew closes out. In this account it is effectively **one company's tool**:

- **Guns N' Hoses** is the only company completing through the app at scale — **60% of its orders**. Even there, adoption follows the trade: strong where the app fits a dispatch workflow (**Dumpster 85%, QC 84%, Material Run 62%**), weak on construction crews (**Roofing 33%, Gutters 26%, Siding 12%**).
- **Remember: none of this reaches GNH's orders.** By design, the app doesn't update the order — so the one company with a genuine field record still has near-empty order statuses (1.5% labor-completed). Their best data is stranded in the app.
- The app is also the **only source of rework signals anywhere in the data**: GNH shows a **1.7% rework rate** (crew reopened a completed section). No other company has any rework visibility at all.
- Several other companies' crews **check in but never complete** (Ace Pro, the TEC branches, Colony) — the app is installed, the closeout habit isn't. Caveat for raw-event readers: "missed check-in" fires even at high-performing crews (GNH 40%) — it means the check-in step was skipped, not a no-show.

**Process question for StoneGrove:** GNH's dumpster crews close out 85% of their work in the app; its siding crews close out 12%. Same company, same app. What's different about the siding crews' day that makes them skip it?

---

# Part 3 — How we think they should be using it

**The opinionated stance: the order status is the record.** Materials auto-mark where suppliers are integrated; labor gets marked complete, manually, on every order, close to the day the crew finishes. Everything else — workflow statuses, the crew app — feeds or supplements that record, but the order is where "done" lives.

If we take that stance, here's what it asks of each kind of company in this account — and what it asks of us:

**What it asks of them:**

- **TEC Western PA, The Exterior Company, TEC-Hartford** — nothing. They already run the model process (72–77% labor-marked, same-day). Use them as the internal proof that the design works.
- **Moss, A-R Roofing, Ridge Valley** — tighten an existing habit: get the labor mark from 33–45% coverage toward full, and from ~2–6 days behind the crew to same/next day.
- **Ace Pro, Arrowhead, Integrity** — the ask is bigger than a habit: per the baseline (2.1), their labor barely runs through the system in the first place (Ace Pro: 25 labor orders against 103 supplier material orders; Integrity: crews assigned on 17% of orders). Before prescribing a mark, ask why the labor side isn't in AccuLynx — the answer is workflow-shaped (Integrity's builder pipeline may have no office moment where "install done" gets confirmed), and it decides whether the fix is a habit or a feature.
- **The workflow shops (Lifetime, Bigfoot ×2, McClellands, Golden, Colony)** — keep their job-level statuses for pipeline visibility, but add the order-level labor mark underneath. Their statuses can keep meaning "ready to bill"; the order should say "work done." McClellands is the extreme case: it has assigned a crew on one order ever — its labor exists only as a line on supplier purchases, so for them "use the order record" first means "put crews in the system at all."
- **Guns N' Hoses** — nothing to fix in the field; their crews already close out. What's missing is the bridge (below).

**What it asks of us:**

- **Bridge the crew app to the order.** Today a crew-app completion strands in the app while the order stays incomplete. If order status is the record, an app closeout should be able to become the order's labor-completed mark — probably behind a review/confirm step for the office, and whether that review is required should likely be each company's own setting. GNH is the ready-made pilot: 60% of its orders already have the field half of this handshake.
- **Give order-level churn a home.** A job can be cancelled in the product; an order can't. One recorded cancellation in 2,289 approved jobs (a portfolio-wide SQL-side count; the local extracts cover 1,731–2,245 order-bearing jobs) says either churn is handled off-platform or it happens per order — one trade dies, the job lives — with nowhere to go. Find out which before building anything. And a changed labor order (rescheduled, re-crewed, re-scoped) keeps no history: we don't track the diff on the labor order, and the change-capture table retains only ~5 days. Either way, production churn is invisible to everyone today.
- **Understand non-use before mandating use.** The companies ignoring order status aren't ignorant of it — their workflows route around it. The StoneGrove conversation is the chance to hear the actual reasons from three different business types (new construction, claims, retail) at once.

**Also worth knowing (money):** the job-level "money received" summary sees only **27–87%** of what the payments ledger records across the 19 in-scope companies (worst: A-R Roofing at 27%) — any collections number read off the job view is low. And deposit ratios can't be computed for Ridge Valley SWFL and Arrowhead — not because their jobs lack contract value (both have approved worksheet money on nearly every job in 16a), but because **both companies are wholly absent from the 06 approvals extract**. That's an extract-coverage gap to re-pull, not a business fact.

### One job, two descriptions — and the money moves while the crew works

Every job's scope exists twice in AccuLynx: once in **money dialect** (the worksheet section — structured line items, versioned, approved) and once in **field dialect** (`CrewInstructions` — the same content as prose on the labor order; it's where all instruction text actually lives, since checklists have zero adoption and ProductionNote is effectively empty account-wide — 18 rows in ~10k orders). Nothing links the two copies, and companies split on which half they maintain: Integrity and McClellands keep immaculate worksheets and send crews out with nothing written (89%/84% of sections tagged vs. 1.5%/8.5% of labor orders instructed); TEC Western PA is the mirror (29% tagged, 75% instructed); Lifetime and Golden maintain neither.

**And the two copies can't stay aligned, because the worksheet keeps moving after the crew starts — measured:**

- **90% of amendments are created after the first crew start** (62% during work, 28% after the completion mark; only 10% before work) — 155 amendments across 132 worked jobs.
- **17% of original worksheets are edited after the crew started**; a quarter of all approval groups get **re-approved 2+ times**, and on worked jobs **36% of groups have their latest approval land after the crew start**. Approval is not a one-time gate — it's a document being re-signed while production runs.
- Golden Group alone carries **42 amendments against 45 production orders**; Lifetime (36, supplements) and Moss (39, change orders) follow.

When any of this happens, **nothing tells the order**: the order is its own entity, linked to neither the worksheet nor the estimate, so the crew's prose scope predates the change and the re-approval never touches the order's status — surfacing upstream changes downstream is a manual office process today. One honest unknown: the data shows the changes happening, but it can't show whether anyone *loses work* to the gap (a crew building the old scope) — that's a discovery question for StoneGrove, not a measured cost. This is the concrete case for change-awareness — "a worksheet section for your trade changed; you have a scheduled order on it" — and for generating the crew's scope from worksheet items instead of re-typing it. The precedent already exists in the product: delivery instructions were once prose too, and the supplier integrations replaced them with structured fields so thoroughly that the free-text field is empty on every order in this account. Materials got structure because a machine was on the other end; the crew app is the machine for the labor side. *(Numbers: `worksheet_change_during_production.csv`, `notes_checklist_coverage.csv`.)*

### Ideas to pressure-test in the research conversation

These are directions the data *suggests* — not commitments. Each one is a question to put in front of StoneGrove, with the evidence that makes it worth asking:

- **Order size as a first-class number.** Valuable (crew-load forecasting, size-normalized throughput — dollars are the wrong ruler across companies) and the data proves it's derivable: roof size in squares is computable for ~75% of roofing orders at the 16 companies that build orders from line items, with a sane account median of 28 squares. **But this is hard for us, honestly:** ordering is locked away in the monolith, no team owns ordering today, and the conversion machinery in the schema sits unpopulated — waste factors are zero on every line, unit factors are degenerate on 97.75%, and nothing joins an order line to the catalog. We could not perform the conversion the "designed" way ourselves; squares only recover because most companies happen to put a SQ line on the order. Real tech debt to weigh against the value. (GNH, Lifetime, and Golden type totals with no line items at all — never measurable retroactively.) **Ask:** would they use order size if we surfaced it — and for what decision?
- **Estimate → order drift.** 32% of jobs carry 2+ estimates, and nothing flows item-level from the estimate to the order. A one-company pilot says ordered-vs-estimated size matches (median ratio 1.0) where it's checkable at all. **Ask:** does anyone reconcile what was sold against what was ordered today, and does it matter to them?

**Still pending on our side:** a clean re-pull of estimate items (17b came back truncated with null charge-ID columns), and a spot-check of whether the waste/unit-factor fields are truly unpopulated in production or nulled by the export. *(Detail: `order_items_adoption.csv`, `roofing_size_squares.csv`, `order_squares.csv`, `nonintegrated_supplier_audit.csv`, `integration_ground_truth.csv`, `labor_completed_denominators.csv`; full findings history in `ANALYSIS-PLAN.md` §16–26.)*

---

# Part 4 — The payoff: what clean data buys them

The ORDER entity already reports every field a production KPI needs — Approved/Submitted/Completed dates, crew start/end, labor completed, material ordered/delivered, supplier invoice totals, crew and subcontractor names. Nothing new has to be built for most of this. What's missing is the data in the fields. If StoneGrove cleaned up per Part 3, here's what turns on:

| Production KPI a rollup wants | Built from (ORDER fields) | Who could see it today | What's blocking the rest |
|---|---|---|---|
| Mobilization speed (approved → crew on site) | Order Approved Date → Crew Start Date | the 7 go-time offices | Approved stamped at contract signing (5 offices) |
| Install cycle time (crew start → done) | Crew Start Date → Labor Completed Date | TEC brand, Moss, Ridge Valley, A-R (54–78% of orders) | nine offices sit at ~0% labor-marked (six of them after doing every other step) |
| Schedule adherence (finished when planned?) | Crew End Date vs. Labor Completed Date | TEC (same-day markers) | marks missing, or carry the office's date not the crew's |
| Material lead time (ordered → delivered) | Material Order Date → Delivery Date | **already live: 766 orders, median 7 days** — integrated-supplier orders only | half the account's materials never enter the system |
| Quoted vs. invoiced material cost | Materials Total vs. Material Invoice Total | integrated orders only | no supplier on the order → no invoice comes back |
| Crew league table (throughput, on-time, rework) | Crew Name / Subcontractor + dates + crew app | GNH, partially (app) | labor $ blank at GNH and most labor-only shops (populated on just 29% of orders account-wide); rework exists only in the app |
| WIP / backlog aging (approved but never finished) | Order Approved, no Order Completed | nobody, cleanly | "complete" unreliable → the open book never closes |
| Production churn (cancelled / changed orders) | — | nobody | job-level cancel exists but was recorded once in 2,289 jobs; no order-level cancel; labor-order changes keep no history (~5-day change-table retention); Order Flags go unused (3 Holds in 5,017 orders account-wide) |
| Size-normalized throughput (squares/crew/week) | Order line items → squares | 16 item-building companies, ~75% of roofing orders (median 28 SQ) | GNH/Lifetime/Golden type totals, no items; waste + unit-conversion fields exist but sit unpopulated |

### We tested it — the KPIs are real today for the companies that mark

To make "what turns on" concrete, we computed the pilot KPIs for the seven high-fidelity markers (TEC ×3, Moss, Ridge Valley ×2, A-R Roofing) from the order fields alone (`pilot_kpis_highfidelity.csv`):

- **Install cycle time works now.** Crew start → labor-completed, on 52–77% of each book: TEC Western PA median 1.0 day, The Exterior Company 1.4, Moss 2.5, A-R 2.7, Ridge Valley 7.4–7.6. Paperwork artifacts (marks before crew start) are negligible (0–2%). This is a publishable KPI today.
- **Schedule adherence works for TEC, and is directional elsewhere.** TEC marks land a median 0 days from the planned crew end (same-day marking confirmed: 82–83% within a day for WPA/Hartford; The Exterior Company is next-day). At Moss/A-R (~2d) and Ridge Valley (~6d) the number mixes real slippage with marking latency — usable, but label it honestly.
- **Mobilization works where Approved means go-time** (the TEC brand: medians 12–27 days) and is correctly meaningless at the contract-signing stampers — the 2.2 clock problem, unchanged.
- **Here's where missing cancel/reschedule still bites: the open book.** An order with no completion mark is either in-flight, stalled, rescheduled away, or dead — and nothing distinguishes them. For A-R, **41% of its open orders are >30 days old (17% >60 days) with no explanation possible**; Moss 32%/12%; The Exterior Company 22%/11%. Only TEC Western PA (1% >60d), TEC-Hartford, and Ridge Valley SWFL have open books clean enough to report. So WIP aging, backlog, and completion-rate-of-book KPIs stay compromised even at the best record-keepers until cancelled/rescheduled states exist.
- **Throughput needs a longer window, not better habits** — the weekly series ramps because our extract is a fresh-approval cohort (12–43% of each book approved in the final 3 weeks). A rolling extract fixes it; no product change needed.

**The bottom line for the KPI conversation: cycle time, adherence, and mobilization ship today for a third of the account; the open-book KPIs — the ones a roll-up arguably wants most — are blocked by the order-level churn gap for everyone, no matter how disciplined their marking.** That's the cleanest statement of why the churn question (Part 3) matters commercially, not just hygienically.

**The rollup lens.** StoneGrove is a roll-up, and what a roll-up's owners want is same-store comparability: throughput per crew, cycle time by trade, material margin per job, backlog aging, churn — across 19 offices on one dashboard. Every one of those is blocked today by a recording habit, not by missing product. That's the pitch to StoneGrove HQ, and it's a different pitch than to the offices: *your TEC locations already prove the process works; the scorecard shows exactly which offices to bring up to it, and what each fix unlocks on your own dashboard.* HQ has the leverage no per-office training push has.

**Winning over the opinionated orderers** — matched to why each one actually orders the way it does:

- **A-R Roofing** ($644K of material value on 350 orders with no supplier attached, yet hand-marks 78% of those deliveries): they already *want* the record — they're the only office doing it by hand. Integrated ordering removes typing they demonstrably do today, and their $644K is the single largest addressable slice of the ~$1.6M no-supplier pool. Easiest conversion in the account.
- **Lifetime** (claims-driven, 0% materials through us): sell documentation, not ordering. Their own workflow statuses are all about depreciation release — a supplier invoice plus a delivery record *is* the proof pack they're already chasing for every claim.
- **GNH** (own trucks, own logistics): don't fight the model — their Material Run orders already double as delivery records (GPS-closed in the crew app, 62%). The ask is only the purchasing side, so material margin becomes visible per job. If they won't move, they're still the labor-KPI showcase.
- **Golden / retail shops**: per-job margin visibility — retail lives on it, and today their jobs show no material cost at all.
- **Offices with home-built purchasing**: be realistic — features won't convert them. The lever is the roll-up itself: off-platform ordering makes a location's material margin invisible to its own investors. Let HQ make that argument.

---

## Per-company recording profiles (reference table)

Business model per `trade_archetypes.csv`; one row per company, sorted by how they record:

| Company | Orders | Business model | Approved stamped | Completion recorded via | Coverage | Deposit (% of contract) |
|---|--:|---|---|---|--:|--:|
| Guns N' Hoses | 1,436 | Labor/logistics sub | go-time | Crew app (field, GPS) | 60% *(order-level; job-level 45%)* | 50% |
| TEC Western PA | 355 | Full exterior + service | go-time | Order status, same-day | 77% | 45% |
| The Exterior Company | 206 | Full exterior + service | go-time | Order status, same-day | 83% | 34% |
| TEC-Hartford | 30 | Full exterior + service | go-time | Order status, same-day | 100% *(8 jobs)* | — |
| Moss Roofing | 724 | Full exterior multi-trade | mixed | Order status, ~2d lag | 70% | 40% |
| Moss-Cincinnati | 26 | Full exterior multi-trade | mixed | Order status, ~2d lag | 56% | — |
| Ridge Valley SWFL | 229 | Roofing + repair | mixed | Order status, ~6d lag | 81% | not computable |
| Ridge Valley Raleigh | 41 | Full exterior multi-trade | mixed | Order status, ~6d lag | 83% | — |
| A-R Roofing LLC | 467 | Roofing (claims-driven) | contract signing | Order status, ~2d lag | 73% | 51% |
| A-R St. Louis | 46 | Roofing (claims-driven) | contract signing | Order status (materials mostly) | 38% | 50% |
| Ace Pro Roofing | 128 | Roofing + repair | contract signing | Materials-delivered only | 70% | 20% |
| Arrowhead | 38 | Roofing (claims-driven) | go-time | Materials-delivered only | 62% | not computable |
| Integrity Roofing | 473 | Roofing (new construction) | contract signing | Materials-delivered only | 49% | 30% |
| Lifetime Roofing | 148 | Roofing (claims-driven) | mixed | Workflow stage (billing statuses) | 85% | 40% |
| Bigfoot | 54 | Roofing + repair | go-time | Workflow stage | 53% | 31% |
| Bigfoot-Orlando | 25 | Roofing + repair | go-time | Workflow stage | 45% | 25% |
| McClellands | 311 | Full exterior multi-trade | contract signing | Workflow stage ("Install Complete") | 40% | 33% |
| Colony-Atlanta | 32 | Roofing (retail) | contract signing | Workflow stage | 55% | — |
| Golden Group | 45 | Roofing (retail) | mixed | Workflow stage ("Final Walkthrough") | 31% | 33% |

*Coverage = share of that company's production (orders or jobs, per method) carrying any completion record. "—" = too thin to compute. Colony-Atlanta's timing figures are small-sample artifacts. TEC Connecticut is excluded for stale anchors (89% of its approvals predate 2026); TEC Maryland and Exterior Retail are excluded for tiny volume (6 and 10 order-jobs) — which is also why they lack trade classification.*

---

*Recomputed and audited 2026-07-13; independently re-audited 2026-07-14 (four parallel verification passes against analysis-outputs/ and raw extracts — corrections applied: Ridge Valley SWFL worksheet/estimate retraction, CDC retention ~5d not ~8d, labor-$ coverage, exclusion rationale). Sources: `FINDINGS.md`, `analysis-outputs/` (esp. `master_scorecard.csv`, `trade_archetypes.csv`, `completion_mode_wide.csv`, `workflow_status_usage_by_company.csv`, `downpayment_by_company.csv`, `labor_material_baseline_wide.csv`, `order_record_funnels.csv`, `trade_material_attach.csv`, `gnh_logistics_alignment.csv`), raw `14a–14f` and `17a–17d` extracts (order-items/sizing run 2026-07-14: `order_items_adoption.csv`, `roofing_size_squares.csv`, `order_squares.csv`). Product design facts (auto vs. manual delivery marks, manual labor completion, crew app ↔ order disconnect) supplied internally, not derived from data.*
