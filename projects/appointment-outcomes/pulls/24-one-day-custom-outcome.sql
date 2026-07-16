-- =============================================================
-- 24: One-day triers x custom-outcome usage.
-- Of companies that applied outcomes on exactly ONE distinct day,
-- how many ever used a TRULY-CUSTOM outcome (a name beyond the
-- seeded trio Reschedule / No-Show / Completed) vs system-defaults
-- only? Tests whether one-and-done triers ever personalized the
-- feature — the suspected first-session leak in the adoption funnel.
--
-- Seeding gotcha (see 22a): every company owns copies of the 3
-- default outcomes, so CompanyId IS NOT NULL does NOT mean custom.
-- "Truly custom" = OutcomeName NOT IN the seeded trio. VERIFY the
-- exact seeded names in dbo.CalOutcomes and adjust the NOT IN list
-- if the spelling differs (e.g. "No Show" vs "No-Show").
-- Aggregate-only; returns 2 rows.
-- =============================================================
;WITH company_usage AS (
    SELECT
        e.CompanyID,
        COUNT(DISTINCT CAST(ceo.CreatedDate AS date)) AS DistinctDaysUsed,
        COUNT(*)                                       AS OutcomesApplied,
        MAX(CASE WHEN o.Name NOT IN ('Reschedule','No-Show','Completed')
                 THEN 1 ELSE 0 END)                    AS UsedCustomOutcome
    FROM dbo.CalEventOutcomes ceo
    JOIN dbo.CalEvents   e ON e.EventID   = ceo.EventId
    JOIN dbo.CalOutcomes o ON o.OutcomeId = ceo.OutcomeId
    WHERE ceo.CreatedDate >= '2026-03-01'
    GROUP BY e.CompanyID
)
SELECT
    CASE WHEN DistinctDaysUsed = 1 THEN 'one_day' ELSE 'multi_day' END AS Segment,
    COUNT(*)               AS Companies,
    SUM(UsedCustomOutcome) AS CompaniesUsingCustom,
    CAST(100.0 * SUM(UsedCustomOutcome) / NULLIF(COUNT(*),0) AS decimal(5,1)) AS PctUsingCustom
FROM company_usage
GROUP BY CASE WHEN DistinctDaysUsed = 1 THEN 'one_day' ELSE 'multi_day' END;
-- Expect ~416 one_day companies (per the 2026-07-14 read). The
-- PctUsingCustom contrast (one_day vs multi_day) is the headline.
