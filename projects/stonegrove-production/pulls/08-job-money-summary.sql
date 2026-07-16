-- 08: One row per job: contract amount + money received + order count.
-- vwProductionCalendarJobs is the view AccuLynx's own production calendar
-- uses, so it is already shaped for this. We only take the money/identity
-- columns and skip the contact PII the view also carries.
--
-- Scope: jobs created in the last ~4 months so cycle-time math has lead-in
-- context around the 30-day activity window. Tighten if the count check is big.

SELECT
    v.JobId, v.CompanyID, v.CompanyName, v.JobName,
    v.ContractAmount, v.MoneyReceived, v.CountOfOrders,
    v.MilestoneApprovedDate,
    j.CreatedDate AS JobCreatedDate, j.CurrentMilestone,
    j.CurrentApprovedBalanceSheetTotal
FROM dbo.vwProductionCalendarJobs v
JOIN dbo.Jobs j      ON j.JobId = v.JobId
JOIN dbo.Companies c ON c.CompanyID = v.CompanyID
JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
WHERE pca.AccountNumber = 10748
  AND j.CreatedDate >= '2026-03-01';

-- Size check first (run alone):
-- SELECT COUNT(*) FROM dbo.Jobs j
-- JOIN dbo.Companies c ON c.CompanyID = j.LocationId
-- JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
-- WHERE pca.AccountNumber = 10748 AND j.CreatedDate >= '2026-03-01';
