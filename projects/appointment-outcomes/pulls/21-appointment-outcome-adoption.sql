-- =============================================================
-- 21: Appointment-outcome adoption — one row per company
-- CORRECTED: CalEventOutcomes.EventId joins to dbo.CalEvents
-- (the NEW calendar system), NOT legacy dbo.CalendarEvents.
-- Feature released 2026-03-25.
-- =============================================================
;WITH outcome_events AS (
    SELECT
        e.CompanyID,
        ceo.EventId,
        ceo.CreatedDate
    FROM dbo.CalEventOutcomes ceo
    JOIN dbo.CalEvents e
      ON e.EventID = ceo.EventId
    WHERE ceo.CreatedDate >= '2026-03-01'
)
SELECT
    oe.CompanyID,
    c.Name                                   AS CompanyName,
    COUNT(*)                                 AS OutcomesApplied,
    COUNT(DISTINCT oe.EventId)               AS ApptsWithOutcome,
    MIN(oe.CreatedDate)                      AS FirstOutcomeDate,
    MAX(oe.CreatedDate)                      AS LastOutcomeDate,
    COUNT(DISTINCT CAST(oe.CreatedDate AS date)) AS DistinctDaysUsed,
    SUM(CASE WHEN oe.CreatedDate >= '2026-03-01' AND oe.CreatedDate < '2026-04-01' THEN 1 ELSE 0 END) AS Mar,
    SUM(CASE WHEN oe.CreatedDate >= '2026-04-01' AND oe.CreatedDate < '2026-05-01' THEN 1 ELSE 0 END) AS Apr,
    SUM(CASE WHEN oe.CreatedDate >= '2026-05-01' AND oe.CreatedDate < '2026-06-01' THEN 1 ELSE 0 END) AS May,
    SUM(CASE WHEN oe.CreatedDate >= '2026-06-01' AND oe.CreatedDate < '2026-07-01' THEN 1 ELSE 0 END) AS Jun,
    SUM(CASE WHEN oe.CreatedDate >= '2026-07-01' AND oe.CreatedDate < '2026-08-01' THEN 1 ELSE 0 END) AS Jul
FROM outcome_events oe
LEFT JOIN dbo.Companies c ON c.CompanyID = oe.CompanyID
GROUP BY oe.CompanyID, c.Name;

-- Sanity probe (run first if the above is slow or empty — takes ~0s):
-- SELECT TOP 10 * FROM dbo.CalEventOutcomes;
-- SELECT COUNT(*) AS TotalRows, MIN(CreatedDate) AS Earliest, MAX(CreatedDate) AS Latest
-- FROM dbo.CalEventOutcomes;
