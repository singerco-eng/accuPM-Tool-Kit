-- =============================================================
-- 25: Top-20 enterprise accounts by MRR x appointment-outcome usage,
-- with usage rolled UP from child companies to the parent account.
-- Closes the gap noted in FINDINGS (usage was company-level, MRR
-- account-level) by joining both at ParentCompanyAccountID.
-- Surfaces enterprise relationship-management targets: big MRR that
-- has / hasn't adopted, and whether they've personalized it.
--
-- vwPCAMRRBillingSummary is one row per parent account (already
-- deduped); lastBillAmount ~ current MRR. "Truly custom" = outcome
-- name beyond the seeded trio (see 22a / pull 24).
-- Aggregate-only; returns 20 rows.
-- =============================================================
;WITH top_accounts AS (
    SELECT TOP 20
        m.ParentCompanyAccountID,
        m.AccountNumber,
        m.lastBillAmount   AS MRR,
        m.maxUsers,
        m.CustomerStartDate
    FROM dbo.vwPCAMRRBillingSummary m
    WHERE m.CurrentStatus = 'Active'
    ORDER BY m.lastBillAmount DESC
),
usage AS (
    SELECT
        c.ParentCompanyAccountID,
        COUNT(*)                                        AS OutcomesApplied,
        COUNT(DISTINCT ceo.EventId)                     AS ApptsWithOutcome,
        COUNT(DISTINCT CAST(ceo.CreatedDate AS date))   AS DistinctDaysUsed,
        MAX(CASE WHEN o.Name NOT IN ('Reschedule','No-Show','Completed')
                 THEN 1 ELSE 0 END)                     AS UsedCustomOutcome
    FROM dbo.CalEventOutcomes ceo
    JOIN dbo.CalEvents   e ON e.EventID   = ceo.EventId
    JOIN dbo.CalOutcomes o ON o.OutcomeId = ceo.OutcomeId
    JOIN dbo.Companies   c ON c.CompanyID = e.CompanyID
    WHERE ceo.CreatedDate >= '2026-03-01'
    GROUP BY c.ParentCompanyAccountID
),
events AS (
    SELECT
        c.ParentCompanyAccountID,
        COUNT(*) AS EventsCreated
    FROM dbo.CalEvents e
    JOIN dbo.Companies c ON c.CompanyID = e.CompanyID
    WHERE e.CreatedDate >= '2026-03-01' AND e.Deleted = 0
    GROUP BY c.ParentCompanyAccountID
)
SELECT
    ta.AccountNumber,
    ta.MRR,
    ta.maxUsers,
    ta.CustomerStartDate,
    COALESCE(u.OutcomesApplied, 0)   AS OutcomesApplied,
    COALESCE(u.ApptsWithOutcome, 0)  AS ApptsWithOutcome,
    COALESCE(u.DistinctDaysUsed, 0)  AS DistinctDaysUsed,
    COALESCE(u.UsedCustomOutcome, 0) AS UsedCustomOutcome,
    ev.EventsCreated,
    CAST(100.0 * COALESCE(u.ApptsWithOutcome,0) / NULLIF(ev.EventsCreated,0) AS decimal(5,1)) AS PenetrationPct,
    CASE WHEN u.OutcomesApplied > 0 THEN 1 ELSE 0 END AS UsesOutcomes
FROM top_accounts ta
LEFT JOIN usage  u  ON u.ParentCompanyAccountID = ta.ParentCompanyAccountID
LEFT JOIN events ev ON ev.ParentCompanyAccountID = ta.ParentCompanyAccountID
ORDER BY ta.MRR DESC;
-- If deleted child companies inflate counts, add
-- (c.IsDeleted IS NULL OR c.IsDeleted = 0) to the usage/events joins.
