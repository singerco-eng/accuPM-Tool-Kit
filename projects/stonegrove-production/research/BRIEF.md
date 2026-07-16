# StoneGrove — Presentation Brief
### For the AccuLynx product + leadership conversation with StoneGrove

## 1. The one-page takeaway

StoneGrove is a 19-company roofing roll-up on AccuLynx, and one account's data — ~4,800 production orders, March 25–July 8, 2026 — shows a company that has never used the order status the way we designed it to be used. Each of the 19 companies picked its own mix of four recording places: the Approved milestone, order statuses, the mobile crew app, and workflow statuses. Almost no order has its completion recorded in two places — 2.5% — and "complete" means something different at every company. That's a product story: at the order level, there's no record of a cancellation and no history of a changed labor order. It's also a revenue story: 66% of orders that name an integrated supplier are truly placed through it, but $1.6M in material orders carry no supplier at all. **Neither gap is StoneGrove being careless — it's 19 businesses routing around a design that assumes one behavior, and both are ours to close or question.**

We walk into the conversation with these questions:

- **Where do we need to improve?** The gaps are at the order level — cancellation has no home there, and even the job-level version was used once in 2,289 jobs.
- **Do upstream changes need to reach the order?** Scope and money change upstream; nothing surfaces it on the order today.
- **What do they need to track?** Which production events — completion, cancellation, reschedules, rework — matter to their operation.
- **What's their end goal?** What production KPIs they want to measure on purpose, beyond revenue.
- **Do they want to standardize — and can they?** Their habits already follow business type — one playbook per type may be realistic where one for all 19 is not.

## 2. How they record production

Our design intent is that the order status is the record of production. Materials auto-mark when a supplier is truly integrated — "ordered" fires automatically 99.7% of the time — but labor completion is always manual, with no automatic path. A high materials mark can be automation, not record-keeping; a labor mark is always a deliberate human act.

The mobile crew app never updates the order by design — a crew's GPS-stamped closeout lives in the app's own record, so a diligent field company can still look dark at the order level. Workflow statuses are job-level and free-form, built for pipeline visibility, not as the order-level production record.

**Almost no order carries a completion record in two places — 2.5% — so each company's number is one uncross-checked habit, and "complete" means something different at every one of them.**

Three companies already run the model process — TEC Western PA, The Exterior Company, TEC-Hartford — marking labor complete the same day. Moss, A-R Roofing, and Ridge Valley do the same thing slower, 2–6 days behind the crew. Six others — Lifetime, Golden, Bigfoot ×2, Colony, Arrowhead — assign crews and schedule dates on 95–100% of labor orders, then mark zero complete; their "done" lives in a job-level workflow stage instead.

Guns N' Hoses is the outlier: 60% of its orders complete through the crew app, the only field-sourced record in the account — but the app doesn't reach the order, so its order-level rate reads 1.5%. Ace Pro, Arrowhead, and Integrity barely run labor through the system at all, and McClellands has assigned a crew on just one of 284 labor orders.

The full labor funnel, company by company:

| Company type / company | Labor orders | Crew assigned | Dates scheduled | **Marked complete** |
|---|--:|--:|--:|--:|
| *Labor/logistics sub* | | | | |
| Guns N' Hoses | 1,436 | 100% | 98% | 1.5% *(closes out in the crew app instead)* |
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

All shares use every labor-bearing order as the denominator, including ones never scheduled — on a scheduled-only base the habit companies look even better (A-R Roofing 67%→90%, TEC Western PA 74%→82%), while the zero-completion companies stay at zero regardless.

The full per-company profile — how each records, and how much of its production it covers:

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

## 3. The money conversation (ordering)

A third of "integrated" orders were never actually integration-placed. Of 1,161 material orders that name SRS, Beacon/QXO, or ABC, 771 — 66% — truly went through the integration. The other 390 are the supplier's name typed onto a manually created order.

**That 390 is the easiest conversion in the account: those companies already buy from an integrated supplier, so the ask is to click the order through instead of typing it.**

The bigger number is material orders with no supplier attached at all: ~455 orders, ~$1.6M of material value, concentrated at five companies. None of it is hiding in an integration table — the spend really is off-integration, whether it lands with a supplier we integrate with or somewhere else.

**We earn on integrated-supplier volume, not on the order record itself — every dollar in that $1.6M bucket is a dollar we can't see and don't earn on.**

| Company | No-supplier material value |
|---|--:|
| A-R Roofing | $644K (350 orders) |
| Colony-Atlanta | $529K (19 commercial tickets) |
| Bigfoot | $181K |
| A-R St. Louis | $137K |
| Bigfoot-Orlando | $95K |

Materials really only exist in two trades — Roofing (55% of orders) and Siding (48%). Judge a company's ordering on that book only, never on repair or logistics work.

Per-company reads:

- **A-R Roofing** already wants the record — it hand-marks 78% of its no-supplier deliveries. Its $644K is the largest slice of the bucket and the easiest sell: integration just removes typing they already do.
- **Lifetime and Golden Group** order 0% of materials through us — roofing companies buying shingles elsewhere entirely. Sell them documentation, not ordering: a supplier invoice plus delivery record is the proof pack Lifetime already chases for every claim.
- **Guns N' Hoses** also shows 0% — but 99% of its Material Run and Dumpster orders sit on its own install jobs, delivered same-day by its own trucks. It's a third company buying materials off-platform, not a pure labor sub — the ask is just the purchasing side, so material margin becomes visible per job.
- A second tier orders materials through us on less than half their material-trade work: Moss (42%), Ridge Valley SWFL (41%), Moss-Cincinnati (35%), Integrity (47%).

## 4. Product gaps that are ours

Four gaps below are ours, not StoneGrove's habits. None are a committed roadmap — each is a question to test in the room.

**Gap: a job can be cancelled in the product; an order can't.** Across 2,289 approved jobs (a portfolio-wide count; local extracts cover 1,731–2,245), the job-level path was used exactly once. *Discovery question: is churn handled off-platform today, or does it happen per order — one trade dies, the job lives on — with nowhere to record it?*

**Gap: a changed labor order keeps no history.** Rescheduling, re-crewing, or re-scoping a labor order isn't tracked as a diff, and the change-capture table retains only ~5 days of it. *Discovery question: same shape as above — is a changed order handled off-platform, or does the change just have nowhere to go?*

**Gap: a crew-app completion strands in the app; the order stays incomplete.** Guns N' Hoses is the ready-made pilot — 60% of its orders already have the field half of this handshake, GPS-closed in the app, and none of it reaches the order. *Discovery question: would a crew closeout need office review before it becomes the order's record, or could some companies trust it directly?*

**Gap: an order links to nothing.** The order isn't connected to the estimate or the financial worksheet. 90% of amendments happen after the crew already started work, 17% of original worksheets get edited after the crew started, and a quarter of approval groups get re-approved twice or more. *Discovery question: does anyone lose work when a crew builds to the old scope? We can't see that in the data — it's a question, not a finding.*

## 5. The KPI pitch

The order already reports every field a production KPI needs — Approved/Submitted/Completed dates, crew start/end, labor completed, material ordered/delivered, supplier invoice totals, crew and subcontractor names. Nothing new has to be built for most of it. What's missing is the data in the fields.

| Production KPI a rollup wants | Built from | Who could see it today | What's blocking the rest |
|---|---|---|---|
| Mobilization speed (approved → crew on site) | Order Approved Date → Crew Start Date | the 7 go-time offices | Approved stamped at contract signing (5 offices) |
| Install cycle time (crew start → done) | Crew Start Date → Labor Completed Date | TEC brand, Moss, Ridge Valley, A-R (54–78% of orders) | nine offices sit at ~0% labor-marked (six after doing every other step) |
| Schedule adherence (finished when planned?) | Crew End Date vs. Labor Completed Date | TEC (same-day markers) | marks missing, or carry the office's date not the crew's |
| WIP / backlog aging (approved but never finished) | Order Approved, no Order Completed | nobody, cleanly | "complete" unreliable → the open book never closes |
| Production churn (cancelled / changed orders) | — | nobody | job-level cancel recorded once in 2,289 jobs; no order-level cancel; labor-order changes keep no history (~5-day retention); Order Flags go unused (3 Holds in 5,017 orders account-wide) |

We computed the first three for the seven high-fidelity markers — TEC ×3, Moss, Ridge Valley ×2, A-R Roofing. Install cycle time works today: crew start to labor-completed runs a median 1.0 day at TEC Western PA, 1.4 at The Exterior Company, 2.5 at Moss, 2.7 at A-R, 7.4–7.6 at Ridge Valley — on 52–77% of each book. Schedule adherence works for TEC too — marks land a median 0 days from the planned crew end, same-day 82–83% of the time — and mixes real slippage with marking latency elsewhere (usable at Moss/A-R ~2 days, Ridge Valley ~6 days, but label it honestly).

Mobilization works where Approved means go-time — the TEC brand's medians run 12–27 days — and stays meaningless at the contract-signing stampers, the same clock problem as section 2. The open book is where missing cancellation still bites: for A-R, 41% of open orders are more than 30 days old, 17% more than 60, with no explanation possible; Moss runs 32%/12%, The Exterior Company 22%/11%. Only TEC Western PA, TEC-Hartford, and Ridge Valley SWFL have open books clean enough to report.

**Cycle time, adherence, and mobilization ship today for a third of the account. The open-book KPIs — the ones a roll-up wants most — are blocked by the order-level churn gap for everyone, no matter how disciplined their marking.**

We're opinionated that the order status is the record, and TEC's locations are proof the process works. StoneGrove's 19 companies are what teach us which churn states to build first — the scorecard shows exactly which office to bring up to the model, and what each fix unlocks on a rollup-wide dashboard.

## 6. Research asks to pressure-test

These are directions the data suggests, not commitments — each ends in a question for StoneGrove.

**Order size in squares is valuable — and locked in the monolith.** Crew-load forecasting and size-normalized throughput need a unit better than dollars across 19 companies. Roof size in squares is computable for ~75% of roofing orders at the 16 companies that build orders from line items, with an account median of 28 squares. But the conversion machinery in the schema is unpopulated — waste factors are zero on every line, unit factors are degenerate on 97.75%, and nothing joins an order line to the catalog — so this is real tech debt: ordering is locked in the monolith and no team owns it today. **Ask: would StoneGrove use order size if we surfaced it, and for what decision?**

**Nothing flows item-level from the estimate to the order.** 32% of jobs carry two or more estimates. A one-company pilot shows ordered-vs-estimated size matching at a median ratio of 1.0 where it's checkable at all. **Ask: does anyone reconcile what was sold against what was ordered today, and does it matter to them?**

---

*Every number traceable to STORY.md and analysis-outputs/.*

<!--
Flags for review:

1. STORY.md's intro says "four questions to walk into the StoneGrove conversation with" but then lists five bolded
   questions. Rather than guessing which one to cut, I kept all five in Section 1 and flag the count mismatch here.

2. The task brief asked for a "45% true adoption" figure in Section 3. I could not find that exact figure in STORY.md
   tied to integration adoption — the closest figures are 66% truly-placed (of integrated-name orders account-wide)
   and scattered company-level truly-placed shares (Moss 99.5%, McClellands 51%, etc.). Rather than compute or guess
   a number not stated in STORY.md, I omitted "45%" and used only the verified 66%/390/$1.6M figures. Worth
   double-checking against the source analysis in case this lives in a CSV not quoted in STORY.md's prose.

3. The "what turns on" KPI table (Section 5) was cut from STORY.md's 9 rows to 5, per the instruction to shrink
   tables to 3–5 rows. Dropped: Material lead time (already live, 766 orders/median 7 days), Quoted vs. invoiced
   material cost, Crew league table, and Size-normalized throughput. These are real, sourced rows in STORY.md if the
   deck wants a fuller KPI slide — I prioritized the 3 "ships today" + 2 "blocked" rows that carry Section 5's
   landing sentence.

4. Section 2's materials-ordering and materials-delivery detail tables (STORY.md 2.1 and 2.3) were not lifted in
   full — only the labor funnel table and the closing per-company reference grid were kept whole, per the two named
   exhibits. The materials-side company detail (e.g., TEC Western PA 83% via SRS/Beacon/ABC, McClellands' 0%
   named-only marking) is compressed into prose in Sections 2–3 and is thinner than STORY.md's own tables.

5. Section 1's five questions were compressed from STORY.md's full paragraphs (each several sentences) down to one
   short clause apiece. The fuller reasoning behind each survives elsewhere in this brief (cancellation and upstream
   changes in Section 4, tracking/standardization themes in Sections 2 and 5) and in full in STORY.md, but some
   texture — e.g., the specific "is churn off-platform or per-order" framing's link to scheduling — is thinner here.

6. GNH's materials story (Section 3) is compressed to one sentence. STORY.md's fuller logistics-alignment evidence —
   median 0-day gap between material runs and roof start, 39% same-day, dumpster drops a median 2 days early — was
   cut for space; the one-liner keeps the conclusion (GNH is a third no-materials roofing operation) but not the
   proof behind it.
-->
