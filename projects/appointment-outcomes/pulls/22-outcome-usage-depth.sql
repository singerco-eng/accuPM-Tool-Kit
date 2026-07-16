-- =============================================================
-- 22a: Outcome DEFINITIONS — every custom outcome ever created,
-- per company, plus the system defaults (CompanyId IS NULL).
-- CalOutcomes is tiny; this returns in seconds.
-- Lets us test: did churned/never-adopted companies ever bother
-- to set up a custom outcome?
-- =============================================================
SELECT
    o.CompanyId,
    c.Name              AS CompanyName,          -- NULL company = system default outcome
    o.Name              AS OutcomeName,
    o.CreatedDate       AS OutcomeCreatedDate,
    o.Deleted,
    o.DeletedDate
FROM dbo.CalOutcomes o
LEFT JOIN dbo.Companies c ON c.CompanyID = o.CompanyId
ORDER BY c.Name, o.CreatedDate;


-- =============================================================
-- 22b: HOW outcomes are used — usage counts per company per
-- outcome name. Aggregated, so a few thousand rows max.
-- IsSystemOutcome tells us default-click vs custom-configured use.
-- =============================================================
SELECT
    e.CompanyID,
    c.Name                                          AS CompanyName,
    o.Name                                          AS OutcomeName,
    CASE WHEN o.CompanyId IS NULL THEN 1 ELSE 0 END AS IsSystemOutcome,
    COUNT(*)                                        AS TimesApplied,
    MIN(ceo.CreatedDate)                            AS FirstUsed,
    MAX(ceo.CreatedDate)                            AS LastUsed
FROM dbo.CalEventOutcomes ceo
JOIN dbo.CalEvents   e ON e.EventID   = ceo.EventId
JOIN dbo.CalOutcomes o ON o.OutcomeId = ceo.OutcomeId
LEFT JOIN dbo.Companies c ON c.CompanyID = e.CompanyID
WHERE ceo.CreatedDate >= '2026-03-01'
GROUP BY e.CompanyID, c.Name, o.Name,
         CASE WHEN o.CompanyId IS NULL THEN 1 ELSE 0 END
ORDER BY COUNT(*) DESC;


-- =============================================================
-- 22c: DENOMINATOR — appointments created per company since March
-- (new calendar system only, matching the outcomes feature).
-- Gives penetration: % of a company's appointments getting outcomes.
-- =============================================================
SELECT
    e.CompanyID,
    COUNT(*)                                        AS EventsCreated,
    SUM(CASE WHEN e.CreatedDate >= '2026-06-01' THEN 1 ELSE 0 END) AS EventsSinceJun1
FROM dbo.CalEvents e
WHERE e.CreatedDate >= '2026-03-01'
  AND e.Deleted = 0
GROUP BY e.CompanyID;
