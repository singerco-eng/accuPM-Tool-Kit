-- ============================================================
-- 20a — APPOINTMENT OUTCOMES: platform adoption & volume (headline)
-- Feature shipped ~March 2026.  PLATFORM-WIDE (all AccuLynx companies),
-- deliberately NOT scoped to one tenant — "how many companies adopted it"
-- only means anything across the whole base. To scope to one tenant,
-- uncomment the ParentCompanyAccounts join + pca.AccountNumber filter.
--
-- DATA MODEL (from table-schema.csv)
--   dbo.CalOutcomes       = outcome DEFINITIONS, one row per outcome type.
--                             CompanyId NULL  -> global / STANDARD outcome
--                             CompanyId set   -> that company's CUSTOM outcome
--                           cols: OutcomeId, CompanyId, Name, Deleted,
--                                 DeletedDate, CreatedDate
--   dbo.CalEventOutcomes  = USAGE, one row every time an outcome is applied
--                           to a calendar event.
--                           cols: CalEventOutcomeId, EventId, OutcomeId,
--                                 CreatedDate (when saved), InstanceDate
--   dbo.CalEvents         = the event (EventId -> CalEvents.EventID). This is
--                           the NEW calendar system; its CompanyID + JobID sit
--                           right on the row and tell us WHICH company logged
--                           the use. NOTE: legacy dbo.CalendarEvents
--                           (PK CalendarEventID) is a DIFFERENT table — do NOT
--                           join CalEventOutcomes to it (returns nothing; this
--                           is almost certainly why the prior queries broke).
--
-- KEY MODELING RULE:
--   Attribute a usage to the company that OWNS THE EVENT (CalEvents.CompanyID)
--   — NOT to CalOutcomes.CompanyId, which is NULL for every standard outcome
--   and would silently drop all standard use.
--
-- STANDARD vs CUSTOM: standard = global def (CompanyId IS NULL) OR one of the
--   three shipped names. Everything else = custom. (20c validates this.)
--
-- Redash / SQL Server: run each numbered block as its own query. No DECLARE
--   so any block is copy-paste runnable on its own. Change the release floor
--   '2026-03-01' in one place per block if the exact ship date differs.
-- ============================================================


-- 0. SIZE CHECK — run first. Both tables are small (feature is ~4 months old).
SELECT 'CalOutcomes(defs)'      AS tbl, COUNT(*) AS n FROM dbo.CalOutcomes
UNION ALL
SELECT 'CalEventOutcomes(uses)', COUNT(*)        FROM dbo.CalEventOutcomes
UNION ALL
SELECT 'uses since 2026-03-01',  COUNT(*)        FROM dbo.CalEventOutcomes
    WHERE CreatedDate >= '2026-03-01';


-- 1. HEADLINE — adoption + volume + standard/custom split, one row.
SELECT
    COUNT(*)                                  AS outcome_uses_total,     -- Q2: total logged
    COUNT(DISTINCT eo.EventId)                AS events_with_outcome,
    COUNT(DISTINCT ev.CompanyID)              AS companies_using,        -- Q1: locations
    COUNT(DISTINCT c.ParentCompanyAccountID)  AS accounts_using,         -- Q1: customers/tenants
    CAST(MIN(eo.CreatedDate) AS date)         AS first_use,
    CAST(MAX(eo.CreatedDate) AS date)         AS last_use,
    SUM(CASE WHEN o.CompanyId IS NULL
              OR o.Name IN ('Completed','Rescheduled','Cancelled')
             THEN 1 ELSE 0 END)               AS standard_uses,          -- Q3
    SUM(CASE WHEN o.CompanyId IS NOT NULL
             AND o.Name NOT IN ('Completed','Rescheduled','Cancelled')
             THEN 1 ELSE 0 END)               AS custom_uses             -- Q3
FROM dbo.CalEventOutcomes eo
JOIN dbo.CalOutcomes      o  ON o.OutcomeId = eo.OutcomeId
JOIN dbo.CalEvents        ev ON ev.EventID  = eo.EventId
LEFT JOIN dbo.Companies   c  ON c.CompanyID = ev.CompanyID
-- LEFT JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
WHERE eo.CreatedDate >= '2026-03-01'
-- AND pca.AccountNumber = 10748
;


-- 2. MONTHLY TREND — new-adopter growth + usage volume by month.
--    (running-distinct-adopters is easier to read in a spreadsheet; this
--     gives per-month new companies + volume, which is enough for the story.)
SELECT
    DATEFROMPARTS(YEAR(eo.CreatedDate), MONTH(eo.CreatedDate), 1) AS month,
    COUNT(*)                              AS outcome_uses,
    COUNT(DISTINCT ev.CompanyID)          AS active_companies,   -- logged >=1 that month
    SUM(CASE WHEN o.CompanyId IS NULL
              OR o.Name IN ('Completed','Rescheduled','Cancelled')
             THEN 1 ELSE 0 END)           AS standard_uses,
    SUM(CASE WHEN o.CompanyId IS NOT NULL
             AND o.Name NOT IN ('Completed','Rescheduled','Cancelled')
             THEN 1 ELSE 0 END)           AS custom_uses
FROM dbo.CalEventOutcomes eo
JOIN dbo.CalOutcomes      o  ON o.OutcomeId = eo.OutcomeId
JOIN dbo.CalEvents        ev ON ev.EventID  = eo.EventId
WHERE eo.CreatedDate >= '2026-03-01'
GROUP BY DATEFROMPARTS(YEAR(eo.CreatedDate), MONTH(eo.CreatedDate), 1)
ORDER BY month;
