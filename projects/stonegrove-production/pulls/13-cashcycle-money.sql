-- 13: Cash-cycle money — fixes for the two gaps found while mapping the money
-- plumbing (see money_plumbing_schema.csv / report):
--
--  (A) 07-payments.sql's 44-day clip on dbo.JobPayments was a WINDOW WE CHOSE
--      in that pull, not a limit of the table itself. It truncates
--      approval->first-payment timing for any job approved before the window
--      (36% of in-scope jobs) — their "first payment in 07" is actually some
--      later installment, not the true first payment (see report: truncated
--      cohort shows a fake +37d median vs the clean cohort's true ~1-5d).
--      Query A is the SAME table, SAME received/disbursed distinction
--      (IsPaid=0 side = customer money in), just widened to a ~7-month lookback
--      so most in-scope jobs' TRUE first payment date is captured.
--
--  (B) worksheet.InvoiceCache (+ header worksheet.Invoice) is a per-INVOICE
--      cache table we had not pulled. It carries AmountCollected + PaidDate +
--      ActivePaymentRequestDate directly (a real money-received AMOUNT with a
--      DATE, at finer grain than 08's job-level MoneyReceived, which has no
--      date at all). worksheet.Invoice adds PaymentReceivedDate/InvoiceDate/
--      DueDate/RecordedDate. Together this is a second, independent read on
--      "how much was collected and when" to cross-check against 07's ledger
--      sums and 08's MoneyReceived snapshot. Note: a job can have >1 invoice,
--      so this is NOT a drop-in replacement for 08's one-row-per-job grain —
--      treat as a supplemental/cross-check source, aggregate per JobId if used
--      as a denominator.
--
-- NOT a fix for HasMoney/HasPayment: confirmed via schema search there is no
-- HasPayment column anywhere, and HasMoney exists only on dbo.vwProductionOrders
-- (decimal, not bit) — already captured in 12.csv, no re-pull needed.
--
-- Tenant scope: same pattern as the rest of the pack (Companies -> ParentCompanyAccounts,
-- AccountNumber = 10748). Query B joins to dbo.Jobs for scoping since
-- worksheet.Invoice/InvoiceCache carry JobId but not CompanyId reliably
-- (Invoice.CompanyId is nullable — do not rely on it for scoping).
-- Load-safety: narrow projection; worksheet.Invoice.InvoiceFileLocation and
-- dbo.JobPayments.QBSyncResponse are nvarchar(max) and excluded. No ORDER BY.

DECLARE @start date = '2025-12-01';
DECLARE @end   date = '2026-07-09';

-- ================================================================
-- QUERY A: dbo.JobPayments, widened window (no 44-day clip).
-- Same received/disbursed read as 07-payments.sql: IsPaid=0 = money IN from
-- the customer (Check/EFT/CreditCard/ACH/Cash in FromTo); IsPaid=1 = money OUT
-- to suppliers/payroll/commissions (confirmed empirically on the 07 pull).
-- Windowed on Date (transaction date) - the table has no CreatedDate.
-- ================================================================
SELECT
    p.JobPaymentID, p.JobId, p.CompanyId,
    p.Amount, p.Date, p.FromTo,
    p.IsPaid, p.IsPaidFull, p.IsCommision, p.IsAdditionalExpense,
    p.IsDeleted
FROM dbo.JobPayments p
JOIN dbo.Companies c ON c.CompanyID = p.CompanyId
JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
WHERE pca.AccountNumber = 10748
  AND p.Date >= @start AND p.Date < @end;

-- Size check first (run alone):
-- SELECT COUNT(*) FROM dbo.JobPayments p
-- JOIN dbo.Companies c ON c.CompanyID = p.CompanyId
-- JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
-- WHERE pca.AccountNumber = 10748 AND p.Date >= @start AND p.Date < @end;


-- ================================================================
-- QUERY B: worksheet.Invoice + worksheet.InvoiceCache — per-invoice money
-- timeline (amount collected + the date it was collected/recorded/paid).
-- Windowed on the cache's LastEditedDate (freshest-activity proxy, since the
-- header's own CreatedDate/EditedDate can predate when money actually moved).
-- ================================================================
SELECT
    i.InvoiceId, i.JobId, ic.InvoiceCacheId,
    i.InvoiceNumber, i.InvoiceDate, i.DueDate, i.RecordedDate,
    i.PaymentReceivedDate,
    ic.PriceTotal, ic.CostTotal, ic.AmountCollected,
    ic.IsRecorded, ic.PaidDate, ic.ActivePaymentRequestDate,
    ic.ClosedBookDate, ic.CreatedDate AS CacheCreatedDate, ic.LastEditedDate
FROM worksheet.Invoice i
JOIN worksheet.InvoiceCache ic ON ic.InvoiceId = i.InvoiceId
JOIN dbo.Jobs j      ON j.JobId = i.JobId
JOIN dbo.Companies c ON c.CompanyID = j.LocationId
JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
WHERE pca.AccountNumber = 10748
  AND i.DeletedDate IS NULL
  AND ic.LastEditedDate >= @start AND ic.LastEditedDate < @end;

-- Size check first (run alone):
-- SELECT COUNT(*) FROM worksheet.Invoice i
-- JOIN worksheet.InvoiceCache ic ON ic.InvoiceId = i.InvoiceId
-- JOIN dbo.Jobs j      ON j.JobId = i.JobId
-- JOIN dbo.Companies c ON c.CompanyID = j.LocationId
-- JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
-- WHERE pca.AccountNumber = 10748 AND i.DeletedDate IS NULL
--   AND ic.LastEditedDate >= @start AND ic.LastEditedDate < @end;
