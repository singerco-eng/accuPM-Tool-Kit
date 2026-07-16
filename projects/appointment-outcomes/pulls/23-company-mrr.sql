-- =============================================================
-- 23: Company -> MRR mapping (parent-account level billing).
-- vwPCAMRRBillingSummary is one row per parent account; join via
-- Companies.ParentCompanyAccountID. lastBillAmount ~ current MRR.
-- Export once; joined locally against outcome usage CSVs.
-- NOTE: multi-location accounts share one bill — dedupe by
-- ParentCompanyAccountID when summing MRR.
-- =============================================================
SELECT
    c.CompanyID,
    c.Name                     AS CompanyName,
    c.ParentCompanyAccountID,
    m.AccountNumber,
    m.CurrentStatus,
    m.CustomerStartDate,
    m.lastBillAmount           AS MRR,
    m.lifeValue                AS LifetimeValue,
    m.maxUsers,
    m.last_bill                AS LastBillDate
FROM dbo.Companies c
JOIN dbo.vwPCAMRRBillingSummary m
  ON m.ParentCompanyAccountID = c.ParentCompanyAccountID
WHERE (c.IsDeleted IS NULL OR c.IsDeleted = 0)
  AND m.CurrentStatus = 'Active';
-- drop the CurrentStatus filter if you want churned accounts too
