# AccuLynx Business Domain — entity glossary

> What the core AccuLynx objects ARE and how they relate. For field-level definitions of the
> 18 reporting entities, see `reporting-glossary.md` (verbatim from the reporting tool — do not
> paraphrase it). For table/join mechanics, see `SCHEMA-NOTES.md`. This file is the concept
> layer between them.

## The business

AccuLynx is CRM + production management for roofing/exterior contractors. A **Company**
("Location") is one contractor office; locations roll up to a **parent account** (the paying
customer — some are multi-location roll-ups of 30+ locations). AccuLynx monetizes the material
order (supplier integration), which shapes the data: labor-only shops have little billing
incentive to maintain order records, so their order dollars sit at $0 and completion lives
elsewhere (crew calendar / Mobile Crew App). Expect per-company variation in which features are
used at all; segment before comparing companies.

## The Job and its lifecycle

The **Job** is the parent object — one piece of work at one property for one customer.
Everything else (orders, appointments, worksheets, payments, messages) hangs off `JobID`.

A job moves through **milestones** (the canonical lifecycle):

```
Lead → Prospect → Approved → Completed → Invoiced → Closed
  \→ Dead (lead-stage kill only)          (Deleted = removed)
```

- **Lead** — an unqualified inquiry. **Prospect** — being worked/quoted.
- **Approved** — the customer said go. This is the standard production anchor, but companies
  stamp it at different process points (some at contract signing weeks ahead, some the moment
  they create the production order), so approval-relative durations are not comparable across
  companies without checking placement.
- **Completed** — production done. **Invoiced / Closed** — billing and wrap-up.
- **Dead** applies to lead-stage kills only. There is **no canonical "Cancelled" state** for a
  job killed after approval — a known product/data gap; post-approval cancellation is only
  visible where a company defines its own workflow status for it.

Production = everything at/after Approved. Milestones are distinct from **workflow statuses**:
an optional, per-company-customized status ladder (grouped M1 Lead through M6 Post-close) that
only some companies use. Milestones are universal; workflow statuses are opt-in detail.

## Order

The **Order** is the unit of production — a trade/task on a job (Roofing, Gutters, Dumpster,
QC…), flagged as material and/or labor. A job accumulates many independent orders; there is no
parent/child order nesting. Each order carries one **trade** (a per-company custom "Trade
Manager" label), optional crew assignment and scheduled dates, and parallel material/labor
status tracks (draft → submitted/ordered → assigned → delivered/completed).

Orders drive scheduling: creating a material or labor order auto-creates the corresponding
calendar **appointment** (the order stores the event ids). Orders never "cancel" — they are
deleted or their status reverted.

## Appointment

A calendar event on a user's AccuLynx calendar (one calendar per user), optionally synced
outward to Google/Outlook (legacy Google sync or current Nylas sync), where it marks the user
Busy. Two flavors matter: appointments a user books deliberately, and appointments
auto-created by orders — a material order yields a material-delivery appointment, a labor
order a crew appointment, both placed (as of 2026-07) on the job's primary sales rep's
calendar. Field definitions: "Appointment" entity in `reporting-glossary.md`.

## Worksheet, Estimate, Supplement

- **Estimate** — a priced proposal for the job, built before/while selling.
- **Worksheet** — the job's financial scope of record: line items priced out, organized in
  approval groups. Worksheet approval is the money-side "go" that pairs with the Approved
  milestone.
- **Supplement** — a post-approval addition to scope/price, typically insurance-driven
  (also Amendments/Change Orders, Discounts, Upgrades in the same approval-group family).
  Supplements change the approved contract value after the fact, so "approved price" is a
  moving target over a job's life.

Field-level definitions for all three: their entities in `reporting-glossary.md`.

## Money

The worksheet's approved total is the contract value. Cash arrives as **Job Payments**
(deposits often precede the Approved stamp) against **Invoices**. Collection ratio
(received ÷ approved) is the anchor-independent cash KPI; per-job "money received" rollup
fields are known-unreliable (see SCHEMA-NOTES, Jobs section).

## Crews and completion

A **crew** is a subcontractor company assigned to an order with scheduled start/end dates. The
**Mobile Crew App** lets the crew check in, complete, or reopen work in the field — the only
field-verified completion signal. In practice completion is captured three different ways by
different companies (crew app / order status events / workflow M4), and many capture it
poorly or not at all. Never assume one completion definition works across companies.

## Rule of thumb

Job = the customer engagement (parent). Order = the production unit. Appointment = the
calendar footprint of an order or a person. Worksheet = the money scope; Estimate precedes it;
Supplement amends it. Milestone = where the job is in its life. Company usage varies enough
that "does this company even use X" is the first analytical question, not the last.
