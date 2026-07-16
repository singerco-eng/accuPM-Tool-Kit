-- 06: Approval groups with dollars, from the cache table.
-- ApprovalGroupCache is one pre-computed row per approval group (worksheet /
-- amendment / supplement), so this is the cheapest possible way to get
-- approved price + cost per group. No window: scoped by job set, and we want
-- the full approval context for any job touched in the period.
-- CurrentApprovalGroupStatusTypeId is the WorksheetApprovalStatus enum from
-- the CSV pull (Approved / SentForSignature / etc.).

SELECT
    ag.ApprovalGroupCacheId, ag.ApprovalGroupId, ag.JobId,
    ag.ApprovalGroupTitle,
    ag.CurrentApprovalGroupStatusTypeId, ag.CurrentApprovalGroupStatusDate,
    ag.CreatedDate, ag.LastEditedDate, ag.LastApprovedDate,
    ag.PriceTotal, ag.CostTotal,
    ag.ApprovedPriceTotal, ag.ApprovedCostTotal,
    ag.ReplacementCostValueTotal, ag.ActualCashValueTotal, ag.DepreciationTotal
FROM worksheet.ApprovalGroupCache ag
JOIN dbo.Jobs j      ON j.JobId = ag.JobId
JOIN dbo.Companies c ON c.CompanyID = j.LocationId
JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
WHERE pca.AccountNumber = 10748
  AND ag.LastEditedDate >= '2026-01-01';   -- loose 6-month bound; widen/remove if row count is small
