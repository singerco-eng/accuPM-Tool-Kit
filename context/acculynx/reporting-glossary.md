# AccuLynx Reporting Glossary

> **Source:** AccuLynx reporting tool glossary, provided verbatim by the owner on 2026-07-16.
> **What this is:** field-level definitions for the 18 reporting entities. Use it to interpret
> table/column meanings when reading project data extracts, `pulls/*.sql`, or building analysis.
> Descriptions are kept verbatim from the source (including its typos) — do not paraphrase them
> into different claims.
> **Location note:** this file lives in the *global* AccuLynx context area `context/acculynx/`
> (distinct from per-project `projects/<slug>/context/`), alongside `SCHEMA-NOTES.md` (curated
> schema facts), `domain.md` (business glossary), and `table-schema.csv` (full source-DB catalog —
> grep it, never read it whole).
>
> Format: each entity lists its default field group; a field annotated `(Group)` belongs to that
> group instead. Every entity carries `Company Location: Name` *(Job Information)* — "The name of
> the AccuLynx Location in which this Entity exists" — listed once here and not repeated below.

**Entities:** AccuPay Disbursement Details · AccuPay Monthly Disbursement Reconcile · AccuPay
Monthly Ending Balance Reconcile · Appointment · Contact CRM · Estimate · Invoice · Job · Job
Measurement Order · Job Payment · Job Permit · Marketing Expense · Order · Payment Transaction ·
Smart Docs Signature Requests · Supplement · Workflow Status · Worksheet Item

---

## AccuPay Disbursement Details
*Includes: Job. Requires: access to AccuPay. Default group: AccuPay Disbursement Details.*

- **AccuPay: Card** — The last four numbers of the card or account used to submit the Payment that is included in the disbursement.
- **AccuPay: Card Holder** — The name of the card holder who submitted the payment that is included in the disbursement.
- **AccuPay: Description** — The description entered by a Location User when creating a Payment request.
- **AccuPay: Disbursed** — The amount disbursed from the merchant's account to the bank account on file.
- **AccuPay: Disbursement Date** — The date the funds were released from the merchant account to the bank account on file.
- **AccuPay: Disbursement Id** — The unique ID for an individual disbursement.
- **AccuPay: Event Id** — The unique ID for each individual event included in the disbursement.
- **AccuPay: Event Type** — The type of event that was included in the disbursement (i.e. Authorization, Capture, Echeck Sale, Remainder, Remainder Used, and Payout)
- **AccuPay: Fee** — The individual fee included in a disbursement that may or may not be tied to an individual transaction (i.e. transaction fees and payout fees)
- **AccuPay: Gross** — The gross transaction prior to any deducted fees
- **AccuPay: Net** — The Transaction less any applicable fees on a Payment
- **AccuPay: Payment Type** — The type of payment associated to each individual transaction (i.e. debit, credit, bank account)
- **AccuPay: Transaction Created Date** — The date a payee entered and submitted their card information on the Payment page

## AccuPay Monthly Disbursement Reconcile
*Requires: access to AccuPay. Default group: AccuPay Monthly Disbursement Reconcile.*

- **AccuPay: Category** — The category of events that occured in each month (i.e. Chargebacks/returns, refunds, sales, disbursement fees, and other). The "Other" line item is comprised of events such as withheld and released funds, or any fees not directly linked to a specific transaction.
- **AccuPay: Count** — The total count of each category that occured in disbursements in the specified month.
- **AccuPay: Fee** — The sum of the fees associated to each category that were included in disbursements in the specified month.
- **AccuPay: Gross** — The gross amount of funds associated to each category that were included in disbursements in the specified month.
- **AccuPay: Month/Year** — The specified month and year that the transactions and other events were disbursed.
- **AccuPay: Net** — The net amount of funds associated to each category that were included in disbursement in the specified month.

## AccuPay Monthly Ending Balance Reconcile
*Requires: access to AccuPay. Default group: AccuPay Monthly Ending Balance Reconcile.*

- **AccuPay: Card** — The last four numbers of the card or account used to submit the Payment.
- **AccuPay: Card Holder** — The name of the card holder who submitted the payment.
- **AccuPay: Description** — The description entered by a Location User when creating a Payment request.
- **AccuPay: Event Id** — The unique ID for each individual event.
- **AccuPay: Event Type** — The type of event that was included in the disbursement (i.e. Authorization, Capture, Echeck Sale, Echeck Refund).
- **AccuPay: Fee** — The individual fee that may or may not be tied to an individual transaction (i.e. transaction fees and payout fees).
- **AccuPay: Gross** — The gross transaction prior to any deducted fees.
- **AccuPay: Month/Year** — The month and year the transactions were created in.
- **AccuPay: Payment Type** — The type of payment associated to each individual transaction (i.e. debit, credit, bank account).

## Appointment
*Includes: Job. Default group: Appointment Information.*

- **Appointment Created By** — The Location User who created the Appointment. This field will be blank if created by a Calendar Integration.
- **Appointment Created Date** — The original date and time the Appointment was created.
- **Appointment Details** — The notes field of the Appointment.
- **Appointment End Date** — The end date and time of the Appointment. Default report format: MM/DD/YY HH:MM AM/PM.
- **Appointment Location** — The location saved on the Appointment.
- **Appointment Name** — The title of the Appointment.
- **Appointment Outcome** — *(no description in source glossary)*
- **Appointment Start Date** — The start date and time of the Appointment. Default report format: MM/DD/YY HH:MM AM/PM.
- **Appointment Type** — The Appointment type. Valid values are: Initial Appointment, Appointment, Crew Labor, Material Delivery.
- **Calendar** — The calendar the Appointment is on.
- **Is all day?** — A "Yes" or "No" field indicating if the Appointment is all day.

## Contact CRM
*Default group: Contacts.*

- **Contacts: Billing Address** — The single line representation of the address at which the Contact should receive all bills/invoices
- **Contacts: Company Name** — The company name of the Contact.
- **Contacts: Contact Types** — The organizational type assigned to a contact. Example: Customer or Adjuster
- **Contacts: Created By** — The Location user who created the Contact within AccuLynx
- **Contacts: Created Date** — The date and time the Contact was created
- **Contacts: Cross Reference** — An open text field that often stores the connection between Contacts
- **Contacts: Email** — The primary email address for a Contact
- **Contacts: First Name** — The first name of an individual Contact
- **Contacts: Last Name** — The last name of an individual Contact
- **Contacts: Lifetime Value** — The total dollar value of all Jobs associated to the Contact
- **Contacts: Mailing Address** — The primary mailing address for a Contact
- **Contacts: Modified By** — The Location User who last made a change to the Contact
- **Contacts: Modified Date** — The date and time a Location User made a chnage to a Contact
- **Contacts: Phone** — the primary phone number for an individual Contact

## Estimate
*Includes: Job. Requires: access to ReportsPlus. Default group: Estimate Information.*

- **Estimate Created By** — The Location User who created the Estimate in AccuLynx
- **Estimate Created Date** — The date and time that the Location User created the Estimate in AccuLynx
- **Estimate Description** — An open text field that stores an optional description of the Estimate
- **Estimate Edited By** — The Location User who last made a change to the Estimate
- **Estimate Edited Date** — The date and time a Location User made a change to the Estimate
- **Estimate Name** — The name given to the Estimate
- **Is Primary Estimate?** — A "Yes / No" field indicating if the Estimate is marked as Primary on a Job
- **Total Estimate Amount** — The total dollar value of an Estimate. If an override has been set, that dollar value will be used. Otherwise, the Total Estimate Amount = Total Cost of All Items + Overhead + Profit + Taxes - Discounts
- **Total Estimate Cost** — The subtotal of an estimate before discounts are applied
- **Total Estimate Net Profit Amount** — The total dollar value of profit for an Estimate. Formula: Total Estimate Net Profit Margin = Total Price - Total Cost
- **Total Estimate Profit Margin** — The Net Profit Margin calculated as a percentage. Formula: Profit Margin = ((Estimate Total - Total Cost) / Estimate Total) * 100
- **Total Tax Amount** — The total dollar value of taxes calculated for an Estimate
- **Trade Types** — A comma-separated list of trades determined by the trade type of each individual Estimate section

## Invoice
*Includes: Job. Default group: Invoice.*

- **A/R Age** — The total days that have passed since the Invoice Date set on in the Invoice. Note: The underlying data point is stored as a date and time, but the default formatting is to display a count of days
- **Amount Left to Invoice** — The difference between the Invoice amount and the Job Value. Formula: Amount Left to Invoice = Job Value - Invoice Amount
- **Approved Job Value** — The total dollar value of the Approved Worksheet amount
- **Invoice Amount Collected** — The sum of all payments made towards an Invoice balance
- **Invoice Balance Due** — The total dollar value of the unpaid portion of an Invoice
- **Invoice Created Date** — The date and time a Location User created an Invoice for a Job
- **Invoice Date** — The date selected by a Location User for when an Invoice is considered to have been generated. The A/R Age will use this date to calculate its value
- **Invoice Due Date** — The date when the total invoice amount should be paid by the Invoice recipient
- **Invoice Name** — The name entered by a Location User when the Invoice was created
- **Invoice Number** — The combination of Invoice parts as defined in the Location's Worksheet Invoice Numbering settings. Example: Prefix + Job Number + Invoice Number = Inv-12345-0001
- **Invoice Status** — The current state of an Invoice. Example: Draft, Unpaid, Paid, Void
- **Invoice Total** — The sum of all items on an Invoice
- **Last Recorded Date** — The most recent date and time an Invoice was synced to a 3rd party accounting integration
- **Marked As Paid Date** — The date and time when the Invoice balance reached zero and was marked as Paid

## Job
*Requires: access to ReportsPlus. Groups annotated per field: Job Information, Financial,
Insurance, Milestones, Milestone: Days in Status, Documentation, Addresses, Financing.*

- **A/R Owner** *(Job Information)* — The A/R Owner role assigned on a Job and responsible for collecting outstanding monies due
- **A/R Start Date** *(Financial)* — The date and time when A/R begins on the Job. For legacy data (Contract Worksheet), this is taken from Account Settings and will be either the Invoiced or Completed Milestone Dates. For Worksheet, this is the Invoice Date from the first Invoice created on a Job
- **Additional Expenses** *(Financial)* — The total dollar value of all recorded entries in the "Additional Job Expense" section of Payments on a Job
- **Adjuster Email** *(Insurance)* — The email of the adjuster that was set on a Job
- **Adjuster Fax** *(Insurance)* — The fax number of the adjuster that was set on a job or lead
- **Adjuster Name** *(Insurance)* — The name of the adjuster that was set on a Job
- **Adjuster Phone** *(Insurance)* — The phone number of the adjuster that was set on a Job
- **Aerial Diagram Order Count** *(Documentation)* — The count of aerial diagram orders that have been placed on a Job
- **Approved (Days)** *(Milestone: Days in Status)* — The total number of days that a Job has been in the Approved Milestone. Note: entering and exiting this Milestone will reset the days counter.
- **Approved Milestone Date** *(Milestones)* — The date and time in which a Job entered the Approved milestone
- **Approved to Closed (Days)** *(Milestone: Days in Status)* — The count of days a Job was in either the Approved or Invoiced Milestones, until a Job was Closed. This will show 0 if a Job has never been Closed. Note: entering and exiting the Approved or Invoiced Milestones will reset the days counter.
- **Approved to Invoiced (Days)** *(Milestone: Days in Status)* — The count of days a Job was in Approved Milestone, until a Job was Invoiced. This will show 0 if a Job has never been Invoiced. Note: entering and exiting the Approved Milestones will reset the days counter.
- **Balance Due** *(Financial)* — The current approved job value minus the sum of all Received payments on a Job
- **Change Order Amount** *(Financial)* — The total value of all change order amendment sections on the Financial Worksheet on a Job
- **Claim Amount** *(Financial)* — The sum amount in dollars of all approved insurance claim section types on the Financial Worksheet on a Job
- **Claim Approved Date** *(Insurance)* — The date and time on a Job when the insurance provider approved the customer's claim
- **Claim Approved?** *(Insurance)* — A "Yes / No" field on a Job indicating if the insurance provider has approved the customer's claim
- **Claim Filed Date** *(Insurance)* — The date and time on a Job when the customer indicated they filed a claim with their insurance provider
- **Claim Filed?** *(Insurance)* — A "Yes / No" field on a Job indicating if the customer has filed a claim with their insurance provider
- **Claim Number** *(Insurance)* — The claim number for the insurance claim on a Job
- **Closed Milestone Date** *(Milestones)* — The date and time in which a Job entered the Closed milestone
- **Company Job Total Expenses** *(Financial)* — The total dollar value of all job expenses both percentage and flat set on a Job. Percentage expenses are calculated based on the Financial Worksheet Total
- **Company Representative** *(Job Information)* — The assigned individual in your location that is responsible for the Job.
- **Completed (Days)** *(Milestone: Days in Status)* — The total number of days that a Job has been in the Closed Milestone. Note: entering and exiting this Milestone will reset the days counter. *(sic — source says "Closed" here, likely means Completed)*
- **Completed Milestone Date** *(Milestones)* — The date and time in which a Job entered the Completed milestone
- **Completed Orders** *(Documentation)* — A count of orders on a Job that are currently in the Completed status
- **Created By** *(Job Information)* — The full name of the location user who entered the Lead into AccuLynx.
- **Current Milestone** *(Milestones)* — The current Workflow Milestone in which a Job is. Example: Lead, Prospect, Approved, Completed, Invoiced, Closed, or Dead
- **Current Milestone Date** *(Milestones)* — The date and time a Job entered its current milestone
- **Current Status** *(Milestones)* — The current Workflow Status a Job is in. Note: an account must be Elite to have Custom Workflow Statuses.
- **Current Status Date** *(Milestones)* — The date and time a Job entered its current Custom Workflow Status. Note: an account must be Elite to have Custom Workflow Statuses.
- **Damage Location** *(Insurance)* — The information entered in the "Damage Location" field under insurance on a job or lead
- **Date of Loss** *(Insurance)* — The date and time when the damage occurred at the location on a Job
- **Dead Lead Milestone Date** *(Milestones)* — The date and time in which a Lead was marked as a Dead
- **Dead Lead Reason** *(Job Information)* — The reason that a Lead is no longer pursuable and is being marked Dead. Example: Insurance company rejected homeowner's claim
- **Discount Amount** *(Financial)* — The total value of all approved discount amendment sections on the Financial Worksheet on a Job
- **Documents** *(Documentation)* — The count of documents on a Job. This does not include photos.
- **Estimates** *(Financial)* — The count of estimates created on a Job. This does not include deleted estimates.
- **Has Aerial Diagram Orders?** *(Documentation)* — "Yes / No" field if location user has placed an order with an aerial diagram integrated partner
- **Has Approved Worksheet?** *(Financial)* — A "Yes / No" field that indicates if a Job has a Financial Worksheet and if the Financial Worksheet is Approved
- **Has Insurance Paperwork?** *(Insurance)* — A "Yes / No" field on a Job indicating that a Job has insurance paperwork.
- **Has Supplements?** *(Insurance)* — "Yes / No" field indicating a Job has any supplements
- **Has Worksheet?** *(Financial)* — A "Yes / No" field that indicates if a Job currently has a financial worksheet created or not
- **Initial Appointment Date** *(Documentation)* — The date and time of the first/initial appointment between the Company Representative and the Primary Contact
- **Insurance Company** *(Insurance)* — The name of the insurance company that was set on a Job or Lead
- **Invoice Count** *(Financial)* — The total count of invoices created on a Job
- **Invoice Total** *(Financial)* — The total dollar value of all invoices on a Job
- **Invoiced (Days)** *(Milestone: Days in Status)* — The total number of days that a Job has been in the Invoiced Milestone. Note: entering and exiting this Milestone will reset the days counter.
- **Invoiced Milestone Date** *(Milestones)* — The date and time in which a Job entered the Invoiced milestone
- **Job Category** *(Job Information)* — A description of the main "bucket" into which this job exists. Example: Commercial or Residential
- **Job Last Touched Date** *(Documentation)* — The last date and time when a location user added, edited, or removed information from the job.
- **Job Name** *(Job Information)* — The name of a Job as it appears in a Job file. The standard formula is Job Number + Primary Contact Name = Job Name. If a Job Name has been set manually in Job Settings, that name will be used instead.
- **Job Number** *(Job Information)* — The auto-incrementing number assigned to a Job when it reaches either the Prospect or Approved milestone as configured in your location's Account Settings. The formula for Job Number is Prefix + Number
- **Job Priority** *(Job Information)* — The priority of a Job. Set when creating a Lead. Example: Low, Normal, or High
- **Job Trade Type** *(Job Information)* — A comma-separated list of trades that describe the work to be done for the Job. Example: Roofing, Siding, Gutters
- **Job Value** *(Financial)* — The total dollar value of Approved items on the Financial Worksheet on a Job
- **Job: Location Address** *(Addresses)* — The address where the work will be completed for the Job. This is a single, comma-separated value
- **Job: Location City** *(Addresses)* — The municipality in which the work is to be completed for the Job
- **Job: Location Country** *(Addresses)* — The country a Job is being performed in
- **Job: Location State** *(Addresses)* — The state or province in which the work is to be completed for the Job
- **Job: Location Street 1** *(Addresses)* — The street number and name for a Job address. Example: 1234 A Street
- **Job: Location Street 2** *(Addresses)* — The second half of a street name and number, usually containing an apartment, suite, or building number.
- **Job: Location Zip Code** *(Addresses)* — The postal code of the address of the Job
- **Last Document Added Date** *(Documentation)* — The date and time the most recent document was added to the Job
- **Last Message Date** *(Documentation)* — The most recent message of any type that was sent or received on a Job
- **Last Photo Added Date** *(Documentation)* — The date and time of the most recent photo uploaded to the Job.
- **Lead (Days)** *(Milestone: Days in Status)* — The total number of days that a Job has been a Lead. Note: entering and exiting this Milestone will reset the days counter.
- **Lead Assigned Date** *(Documentation)* — The date and time the Lead was assigned to the company representative.
- **Lead Milestone Date** *(Milestones)* — The date and time in which a Job entered the Lead milestone
- **Lead/Prospect to Approved (Days)** *(Milestone: Days in Status)* — The count of days a Job was in either Lead or Prospect status, until a Job was approved. This will show 0 if a Job has never been Approved. Note: entering and exiting either the Lead or Prospect Milestones will reset the days counter.
- **Lead/Prospect to Closed (Days)** *(Milestone: Days in Status)* — The total number of days it took a Job to move from the Lead Milestone to the Closed Milestone. This will show 0 if a Job has never been Closed. Note: moving a Job to any Milestone prior to Closed will reset the days counter.
- **Lead/Prospect to Dead (Days)** *(Milestone: Days in Status)* — The total number of days it took a Job to move from the Lead or Prospect Milestones to Dead. This will show 0 if a Job has never been marked as Dead. Note: reopening a Dead Lead/Job will reset the days counter.
- **Loan Applicant Name** *(Financing)* — The name of the customer entered on the AccuFi loan application on a Job
- **Loan Application Date** *(Financing)* — The date and time that the loan application was requested for AccuFi on a Job
- **Loan Funded Date** *(Financing)* — The date and time that the AccuFi loan application was funded on a Job
- **Loan Provider** *(Financing)* — The name of the financial institution that issues the loan
- **Loan Status** *(Financing)* — The current status of the loan on a Job. Example: No Loan, Plan Selected, or Under Review
- **Loan/Requested Amount** *(Financing)* — The total dollar value of the requested loan on a Job
- **Measurements** *(Documentation)* — The count of measurements that have been created on the Job
- **Messages** *(Documentation)* — The count of messages of all types that have been sent on a Job
- **Met With Adjuster Date** *(Insurance)* — The date and time when the Company Representative met with the Adjuster on a Job
- **Met With Adjuster?** *(Insurance)* — A "Yes / No" field indicating that the Company Representative has met with the Adjuster assigned to a Job
- **Mortgage Checks** *(Insurance)* — The count of entries made on the mortgage check tracker on a Job
- **Mortgage Checks Received Total** *(Insurance)* — The total dollar value of the Received mortgage checks on a Job
- **Mortgage Checks Total** *(Insurance)* — The total dollar value of mortgage checks recorded on a Job
- **Order Trade Type** *(Documentation)* — A comma-separated list of all trade types that were selected for orders on a Job
- **Orders** *(Documentation)* — The count of orders on the Job. This count does not include orders that have been deleted.
- **Orders Total** *(Financial)* — The total dollar value of orders made on a Job
- **P.O. Numbers** *(Documentation)* — a comma-separated list of all P.O. Numbers for orders on a Job.
- **Paid Expenses** *(Financial)* — The total dollar value of all recorded entries in the "Paid" section of Payments on a Job
- **Parent Lead Source** *(Job Information)* — The place, individual, or medium through which the Primary Contact heard about your business. Example: Social media ad
- **Payments Received** *(Financial)* — The count of payments entered as Received for a Job.
- **Payments Received Total** *(Financial)* — The total sum value in dollars of the Received payments for a Job.
- **Permits** *(Documentation)* — The count of permits that have been added to a Job
- **Permits Amount Total** *(Financial)* — The total dollar value of permits pulled for a Job
- **Photos** *(Documentation)* — The count of photos added to a Job. This does not include documents.
- **Primary Contact: Billing Address** *(Addresses)* — The billing address where the work will be completed for the Job. This is a single, comma-separated value
- **Primary Contact: Billing City** *(Addresses)* — The municipality of the Primary Contact's Billing Address
- **Primary Contact: Billing Country** *(Addresses)* — The country a Job is being performed in
- **Primary Contact: Billing State** *(Addresses)* — The state or province of the Primary Contact's Billing Address
- **Primary Contact: Billing Street 1** *(Addresses)* — The street number and name for a Primary Contact's Billing Address. Example: 1234 A Street
- **Primary Contact: Billing Street 2** *(Addresses)* — The second half of a street name and number, usually containing an apartment, suite, or building number.
- **Primary Contact: Billing Zip Code** *(Addresses)* — The postal code of the Primary Contact's Billing Address
- **Primary Contact: Mailing Address** *(Addresses)* — The address of the Primary Contact's Billing Address *(sic — source says Billing here)*
- **Primary Contact: Mailing City** *(Addresses)* — The city of the Primary Contact's Mailing Address
- **Primary Contact: Mailing Country** *(Addresses)* — The country of the Primary Contact's Mailing Address
- **Primary Contact: Mailing State** *(Addresses)* — The state of the Primary Contact's Mailing Address
- **Primary Contact: Mailing Street 1** *(Addresses)* — The street 1 field of the Primary Contact's Mailing Address
- **Primary Contact: Mailing Street 2** *(Addresses)* — The street 2 field of the Primary Contact's Mailing Address
- **Primary Contact: Mailing Zip Code** *(Addresses)* — The zip code of the Primary Contact's Mailing Address
- **Primary Contact: Company** *(Job Information)* — The company name of the primary contact on the Job
- **Primary Contact: Cross Reference** *(Job Information)* — The cross reference field set on the Job. This is an open text input.
- **Primary Contact: Email** *(Job Information)* — The primary email of the primary contact on a Job
- **Primary Contact: First Name** *(Job Information)* — The first name of the primary contact on the Job
- **Primary Contact: Last Name** *(Job Information)* — The last name of the primary contact on the Job
- **Primary Contact: Name** *(Job Information)* — The full name of the primary contact connected to the Job. If the contact is not an individual, the company name of the contact will be used instead.
- **Primary Contact: Phone** *(Job Information)* — The primary phone number of the primary contact on a Job.
- **Primary Estimate Date** *(Financial)* — The date and time that the Primary Estimate on a Job was created
- **Primary Estimate Last Edited Date** *(Financial)* — The most recent date and time that the Primary Estimate was edited and saved
- **Primary Estimate Total** *(Financial)* — The total dollar value of the Primary Estimate on a Job
- **Profit And Loss** *(Financial)* — The current profit and loss of a Job. If a Job has not received any payments, the value will be 0. Formula: Payments Received Total - Expenses Total - Company Job total Expenses
- **Profit And Loss %** *(Financial)* — The current profit and loss percentage of a Job. If a Job has not received any payments, the value will be 0. Formula: (Profit and Loss / Payments Received Total) * 100
- **Profit Forecast** *(Financial)* — The forecasted profit in dollars on a Job. Formula: Worksheet Total - Orders Total - Company Job Total Expenses
- **Profit Forecast %** *(Financial)* — The forecasted profit percentage on a Job. Formula: (Profit Forecast / Worksheet Total) * 100
- **Prospect (Days)** *(Milestone: Days in Status)* — The total number of days that a Job has been a Prospect. Note: entering and exiting this Milestone will reset the days counter.
- **Prospect Milestone Date** *(Milestones)* — The date and time in which a job entered the Prospect milestone.
- **Sales Owner** *(Job Information)* — The name of the location user assigned to the Sales Owner role on a Job
- **Scheduled Orders** *(Documentation)* — A count of orders on a Job that are currently in the Scheduled status
- **Sub Lead Source** *(Job Information)* — A child lead source that exists underneath a parent lead source. This value is usually more specific. Example: Facebook, Twitter, or Google ad underneath Social media ad
- **Submitted as Closed Date** *(Milestones)* — The date when a Job was submitted for approval to move into the Closed milestone
- **Submitted as Completed Date** *(Milestones)* — The date when a Job was submitted for approval to move into the Completed milestone
- **Submitted as Invoiced Date** *(Milestones)* — The date when a Job was submitted for approval to move into the Invoiced milestone
- **Submitted as Prospect Date** *(Milestones)* — The date when a Job was submitted for approval to move into the Prospect milestone
- **Submitted for Approval Date** *(Milestones)* — The date when a Job was submitted for approval to move into the Approved milestone
- **Supplement Amount Applied** *(Insurance)* — The total dollar value of the Applied Amount of all supplements a Job
- **Supplement Amount Approved** *(Insurance)* — The total dollar value of the Approved Amount of all supplements a Job
- **Supplement Amount on Claim** *(Financial)* — The sum amount in dollars of all approved supplement section types on the Financial Worksheet on a Job
- **Supplement Request Amount** *(Insurance)* — The total dollar value of supplements that are in the Requested status on a Job
- **Supplements** *(Insurance)* — The count of supplements on a Job
- **Tasks** *(Documentation)* — The count of tasks associated with the Job
- **Total Expenses** *(Financial)* — The total dollar value of additional job expenses and paid expenses on a Job
- **Total Process Time (Days)** *(Milestone: Days in Status)* — The total number of days that passed while a Job moved through the Workflow until it was Closed
- **Unscheduled Orders** *(Documentation)* — A count of orders on a Job that do not have dates set for material delivery and/or crew start/end dates
- **Upgrade Amount** *(Financial)* — The total value of all approved upgrade amendment sections on the Financial Worksheet on a Job
- **Work Not Doing Amount** *(Financial)* — The total value of all approved work not doing amendment sections on the Financial Worksheet on a Job
- **Work Type** *(Job Information)* — A description of the work to be done on a Job. Example: Insurance or New Construction
- **Worksheet Approved Date** *(Financial)* — The date and time that the Financial Worksheet was Approved on a Job
- **Worksheet Total** *(Financial)* — The total value of approved sections on the Financial Worksheet on a Job

## Job Measurement Order
*Includes: Job. Default group: Measurements.*

- **Measurements: Created Date** — The date and time the measurement report was ordered from the provider.
- **Measurements: Provider** — The measurement provider that the order was submitted to.
- **Measurements: Report ID/Number** — The unique report ID/number associated to the measurement order by the provider.
- **Measurements: Report Type** — The type of report that was ordered from the measurement provider.
- **Measurements: Status** — The current status of the measurement report (i.e. Cancelled, Completed, Ordered).

## Job Payment
*Includes: Job. Default group: Payment Information.*

- **Account Type** — A logical grouping chosen for a Job Payment to help identify how monies are spent for a Job
- **Check Number/Reference** — An open field on a Job Payment often used to record Check Number or Reference number
- **Convenience Fee** — *(no description in source glossary)*
- **From/To Method** — The individual or organization from whom a Job Payment was received or to whom a Job Payment was sent
- **Memo/Notes** — An open field on a Job Payment used to record the Memo line or to record a useful note
- **Paid in Full** — A "Yes / No" field indicating a Job Payment has been paid in full.
- **Payment Amount** — The dollar amount of a Job Payment
- **Payment Date** — The date and time that was entered for a Job Payment
- **Payment Type** — a Job Payment section name. Either Received, Paid, or Additional
- **Surcharge Fee** — *(no description in source glossary)*

## Job Permit
*Includes: Job. Requires: access to ReportsPlus. Default group: Permit Information.*

- **Applied Date** — The date and time a permit application was submitted to the pertinent governing organization
- **Completed Date** — The date and time final approval was issued for a Permit
- **Current Status** — The current status of the Permit. Example: Draft, Applied, Pulled, Posted, Inspection Scheduled, Complete
- **Draft Date** — The date and time that a Permit was initially created in AccuLynx
- **Inspection has been scheduled?** — A "Yes / No" field indicating if an inspection for the selected trades has been scheduled
- **Inspection Scheduled Date** — The date and time of an inspection for a Permit
- **Note** — A miscellaneous notes field that Location Users can use to store additional information relating to a Permit
- **Payment Note** — The memo line/note specifically relating to the Permit payment
- **Permit Created By** — The Location User who created a Permit
- **Permit Created Date** — The date and time a Permit was created in AccuLynx
- **Permit Description** — A description to provide more information about a Permit
- **Permit has been applied?** — A "Yes / No" indicating if the application has been submitted for a Permit
- **Permit Name** — The name given to a permit by a Location User
- **Permit Number** — The number entered for a permit by a Location User
- **Permit Payment Amount** — The total dollar value of a payment made for a Permit
- **Permit Trades** — A comma-separated list of trades selected when creating a Permit
- **Posted Date** — The date and time a Permit was posted on a Job site
- **Pulled Date** — The date and time a Permit was officially pulled for a Job

## Marketing Expense
*Default group: Marketing Expenses.*

- **Amount** — The total dollar value of the Marketing Expense for a given Lead Source
- **Created By** — The Location User who created the Marketing Expense entry
- **Created Date** — The date and time that the Marketing Expense was created
- **Description** — An additional field for a Location User to add more details or describe the Marketing Expense
- **Parent Lead Source Name** — The Lead Source to which the Marketing Expense belongs
- **Payment Date** — The date and time of payment for the Marketing Expense
- **Sub Lead Source Name** — The sub Lead Source to which the Marketing Expense belongs

## Order
*Includes: Job. Groups annotated per field: Labor, Materials, Material Invoice Information,
Order Progress, Order Information.*

- **Crew End Date** *(Labor)* — The date the crew is assigned to finish working on the labor order
- **Crew Instructions** *(Labor)* — Any specific instructions entered on a Labor order for a crew to follow
- **Crew Name** *(Labor)* — The name of the crew that the labor order was assigned to
- **Crew Scheduled All Day?** *(Labor)* — "Yes / No" field indicating that the Crew assigned to a Labor order does not have a specific start or end time
- **Crew Start Date** *(Labor)* — The date the crew is assigned to start working on the labor order
- **Current Labor Status** *(Labor)* — The current state of a Labor Order. Example: Completed or Assigned
- **Distributor Order Number** *(Material Invoice Information)* — The 3rd party order number issued by a connected supplier
- **Invoice Date** *(Material Invoice Information)* — The date and time an invoice was generated/sent by a connected supplier
- **Labor Assigned Date** *(Labor)* — The date and time the labor order was assigned to a crew
- **Labor Completed Date** *(Labor)* — The date and time a Location User marked the labor order as completed
- **Labor Subtotal** *(Labor)* — *(no description in source glossary)*
- **Labor Tax Rate** *(Labor)* — *(no description in source glossary)*
- **Labor Total** *(Labor)* — The total dollar value of the Labor section of an Order
- **Last Edited By** *(Order Progress)* — The Location User who last made a change to an Order
- **Last Edited Date** *(Order Progress)* — The date and time of the last change made to an Order
- **Material Delivery Date** *(Materials)* — The date and time when the materials are scheduled to be delivered to the job site
- **Material Invoice Total** *(Material Invoice Information)* — The total dollar value of the materials section on an Order as reported by a connected supplier
- **Material Order Date** *(Materials)* — The date and time a Location User ordered the materials for an Order
- **Material Order Status** *(Materials)* — The current status of a Material Order. Example: Ordered or Delivered
- **Material Tax Rate** *(Materials)* — If taxes were applied to the Order, this column will show the tax percentage saved to the Order.
- **Materials Subtotal** *(Materials)* — The sum of materials on an Order before tax is applied.
- **Materials Total** *(Materials)* — The sum of the materials subtotal plus any taxes applied to the Order.
- **Order Approved Date** *(Order Progress)* — The date and time an Order moved to the Approved status
- **Order Completed Date** *(Order Progress)* — The date and time the order was marked as completed by a Location User
- **Order Created By** *(Order Progress)* — The Location User who created an Order
- **Order Created Date** *(Order Progress)* — The date and time when an Order was created within AccuLynx
- **Order Flag** *(Order Information)* — The name of the order flag status of an Order. Example: Rush, Hold, or Special
- **Order Flag Description** *(Order Information)* — A Location-User provided reason for setting an Order Flag
- **Order has Labor?** *(Order Information)* — A "Yes / No" field indicating whether or not an Order has a Labor Section
- **Order has Materials?** *(Order Information)* — A "Yes / No" field indicating whether or not an Order has a Materials Section
- **Order Name** *(Order Information)* — The name given to an Order by a Location User when creating it
- **Order Sent to Supplier Date** *(Order Progress)* — The date and time an Order was sent to the supplier
- **Order Status** *(Order Progress)* — The overall current status of an Order. Example: Draft, Submitted, Approved, or Completed
- **Order Submitted Date** *(Order Progress)* — If a Location User submitted an Order for approval, this is the date and time that action occurred
- **Order Trade** *(Order Information)* — The trade that was attributed to the Order
- **Overridden Labor Total** *(Labor)* — In the instance when a Location User has manually entered the total for the Labor section of an Order, this field will be the dollar value entered
- **Overridden Materials Total** *(Materials)* — The total dollar value of the Materials Section when a Location User entered an overridden amount
- **P.O. Number** *(Order Information)* — An auto-generated and unique purchase order number that is generated by AccuLynx when an Order is created
- **Pickup or Delivery?** *(Materials)* — A "Yes / No" field indicating if the Materials for an Order will be delivered to the Job site or picked up at the supplier branch
- **Production Note** *(Order Information)* — An open text field for a Location User to enter any additional details about an Order
- **Subcontractor Company Name** *(Labor)* — The subcontractor company name to whom a crew belongs
- **Subcontractor Name** *(Labor)* — The name of the subcontractor to whom a crew belongs.
- **Supplier Branch** *(Materials)* — The name of the Supplier Branch Location from which the Materials were ordered
- **Supplier Instructions** *(Materials)* — The delivery instructions sent to the supplier with the Order. Example: Roof Drop, Ground Drop, Place on the right side of the driveway
- **Supplier Name** *(Materials)* — The name of the supplier through whom the materials were purchased for a Material Order

## Payment Transaction
*Includes: Job. Default group: Transaction.*

- **AccuPay: Account/Card Number** — The last four numbers of the card or account used to submit the Payment
- **AccuPay: Approved Amount** — The total dollar value approved by the card or bank in regards to a Payment
- **AccuPay: Authorization Date** — The date and time the Payment was authorized. This is the first step in the payment cycle.
- **AccuPay: Captured Date** — The date and time the payment was captured. This is the second step in the payment cycle.
- **AccuPay: City** — The city of the card or account holder who submitted the Payment
- **AccuPay: Company** — The company name of the card or account holder who submitted the Payment
- **AccuPay: Convenience Fee** — *(no description in source glossary)*
- **AccuPay: Country** — The country of the card or account holder who submitted the Payment
- **AccuPay: Created Date** — The date and time a payee entered and submitted their card information on the Payment page
- **AccuPay: Description** — The description entered by a Location User when creating a Payment request
- **AccuPay: Descriptor** — The Doing Business As (DBA) name set by the payment provider for your company
- **AccuPay: Disbursement Date** — The date that the funds were released from the merchant's account to the bank account on file
- **AccuPay: Disbursement ID** — The unique batch ID for the disburment from the merchant account
- **AccuPay: Disbursement Time** — The time that the funds were released from the merchant's account to the bank account on file
- **AccuPay: Email** — The email of the card or account holder who submitted the Payment
- **AccuPay: First Name** — The first name of the card or account holder who submitted the Payment
- **AccuPay: Last Name** — The last name of the card or account holder who submitted the Payment
- **AccuPay: Net Payment Amount** — The Transaction less any applicable fees on a Payment
- **AccuPay: Payment Method** — The card brand and/or checking/savings of the payment type used for the transaction. Example: Visa, Checking Account, Discover, etc.
- **AccuPay: Phone** — The phone number of the card or account holder who submitted the Payment
- **AccuPay: Refunded Amount** — The amount refunded from the total payment. This can be a partial or full amount.
- **AccuPay: State** — The state of the card or account holder who submitted the Payment
- **AccuPay: Street 1** — The street 1 address of the card or account holder who submitted the Payment
- **AccuPay: Street 2** — The street 2 address of the card or account holder who submitted the Payment
- **AccuPay: Surcharge** — The amount in dollars added over the Payment Transaction total to cover processing fees
- **AccuPay: Total Payment Amount** — The gross transaction prior to any deducted fees
- **AccuPay: Transaction Fees** — The fees in dollar amount associated with processing a Payment Transaction
- **AccuPay: Transaction ID** — The unique ID for an individual transaction
- **AccuPay: Transaction Status** — The transaction status of the payment provided by the processor. Example: Approved, Pending, Captured, Settled, Failed, or Returned
- **AccuPay: Transaction Type** — The type of transaction (IE: Credit Card or Echeck) on the Payment
- **AccuPay: UnauthReason** — The reason for unauthorizing the Payment Transaction prior to capture
- **AccuPay: Zip Code** — The postal code of the card or account holder who submitted the Payment

## Smart Docs Signature Requests
*Includes: Job. Default group: Smart Docs Signature Requests.*

- **Signature: Completed Date** — The date and time when the Signature Request was completed/signed
- **Signature: Packet Name** — The name given to the Signature Request
- **Signature: Request Date** — The date and time the Signature Request was created
- **Signature: Request Status** — The current status of the Signature Request. Example: Pending, Completed, Rejected, Cancelled, Voided, Expired
- **Signature: Request Type** — The medium used to send the Signature Request. Example: email
- **Signature: Sender** — The Location User who initiated the signature request

## Supplement
*Includes: Job. Requires: access to ReportsPlus. Default group: Supplement Information.*

- **Applied Amount** — The total dollar value of the Applied Supplement amount
- **Applied By** — The location user who applied the approved Supplement to the worksheet
- **Applied Date** — The date and time the approved Supplement was applied to the worksheet
- **Approved Amount** — The total dollar value of the Approved Supplement amount
- **Approved New Claim Amount** — The sum of the Original Claim Amount + the Approved Amount
- **Assigned By** — The location user that assigned a "Supplementer" on the Supplement
- **Assigned Date** — The date and time that a location user was assigned as a "Supplementer" on the Supplement
- **Assigned To** — The location user that was assigned as "Supplementer" on the Supplement
- **Claim Number** — The insurance claim number for which the Supplement has been created
- **Closed By** — The location user who closed the Supplement
- **Created By** — The Location User who created the Supplement
- **Created Date** — The date and time that the Supplement was created
- **Date Approved** — The date and time that the Supplement was approved
- **Date Requested** — The date and time that the Supplement was requested
- **Denied Amount** — The total requested amount of "Denied" items on the Supplement
- **Denied By** — The location user who marked items as "Denied"
- **Denied Date** — The date and time the items were marked as "Denied"
- **Edited By** — The Location User who edited a Supplement
- **Edited Date** — The date and time that the Supplement was edited
- **Insurance Company** — The insurance company to whom the Supplement will be sent
- **Items Edited By** — The location user who last edited the Supplement
- **Items Edited Date** — The date and time that the Supplement was edited
- **Original Claim Amount** — The sum of the item prices pulled into the Supplement from the Insurance Claim worksheet and any items added manually to the Supplement
- **Requested Amount** — The total dollar value that was originally requested for the Supplement
- **Requested New Claim Amount** — The sum of the Original Claim Amount + the Requested Amount
- **Supplement Closed Date** — The date and time the Supplement was marked as "Closed"
- **Supplement Status** — The current status of a Supplement

## Workflow Status
*Includes: Job. Default group: Workflow Status.*

- **Approved By** — The Location User who approved a submitted Workflow Status change
- **Checklist Completed** — A "Yes/No" field indicating if all checklist items were completed for a Workflow Status
- **Checklist Percentage Completed** — The calculated percentage of checklist items completed for a Workflow Status. Example: 2/5 completed items = 40%
- **Completed Checklist Items** — *(no description in source glossary)*
- **Duration** — The total number of days a Workflow Status was the current status for a Job
- **End Date** — The date and time when a Job left a status and moved to another one
- **Incomplete Checklist Items** — *(no description in source glossary)*
- **Job Category Conditions** — The Job Categories that will cause a status to appear in a Job's workflow
- **Set By** — The Location User who set the Workflow Status on a Job
- **Start Date** — The date and time when a Job entered the Workflow Status
- **Status Milestone** — The Milestone to which a Workflow Status belongs
- **Status Name** — The name given to a Workflow Status when it was created
- **Submitted By** — The Location User who submitted a Job for a Workflow Status change
- **Submitted Date** — The date and time when a Location User submitted a Job for a Workflow Status change
- **Trade Type Conditions** — The Trade Types that will cause a status to appear in a Job's workflow
- **Work Type Conditions** — The Work Types that will cause a status to appear in a Job's workflow

## Worksheet Item
*Includes: Job. Default group: Worksheet Information.*

- **Cost / Unit** — The listed Cost per Unit value from the Worksheet.
- **Current Worksheet Status** — The current status of a Worksheet on a job. Valid values: Draft, Edited, Submitted, Rejected or Approved.
- **Current Worksheet Status Date** — The most recent date of the current status of the Worksheet.
- **Has Been Approved?** — A "Yes" or "No" field that indicates if the Worksheet has ever been approved.
- **Is Amendment?** — A "Yes" or "No" field that indicates if the item is part of an amendment.
- **Is Parent Item?** — A "Yes" or "No" field that indicates if the item is at the top level of the Worksheet.
- **Is Worksheet?** — A "Yes" or "No" field that indicates if the item is part of the Worksheet section.
- **Item Name** — The name of the line item on the Worksheet.
- **Original Approval Date** — The original date that the Worksheet was set to the Approved status.
- **Original Cost** — The cost field on the Worksheet of a single line item.
- **Original Price** — The price field on the Worksheet of a single line item.
- **QTY / UOM** — The listed quantity (QTY) value for the item on the Worksheet.
- **UOM** — The listed unit of measurement (UOM) value for the item on the Worksheet.
- **Worksheet Cost** — The actual cost of a Worksheet Item. If the item has a parent overrider, the field will show $0.00
- **Worksheet Item Hierarchy** — This field lists the parent and child relationship of an item on the Worksheet with items separated by a "^".
- **Worksheet Price** — The actual price of a Worksheet item. If the item has a parent override, the field will show $0.00
- **Worksheet Section: Trade** — The trade section assigned to an item on the Worksheet.
- **Worksheet Section: Type** — The type of section the item is part of. Valid values: Worksheet, Contract, ChangeOrder, Discount, Upgrade, WorkNotDoing, Supplement, InsuranceClaim
