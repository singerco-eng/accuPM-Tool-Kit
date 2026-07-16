-- ============================================================
-- 20b — APPOINTMENT OUTCOMES: usage per company ("how often do they use it")
-- One row per company (location) that has logged >=1 outcome since ship.
-- ORDER BY is on the AGGREGATED result (a few thousand rows at most), so it
-- is load-safe — this is a summary, not a raw extract.
--
-- Frequency read-outs per company:
--   uses                = total outcome-logging actions (Q2 core metric)
--   distinct_events     = calendar events that got an outcome
--   active_days         = distinct calendar days on which they logged one
--   span_days           = first->last use; uses/active_days shows intensity
--   custom_uses / standard_uses = their split (Q3 at company grain)
--   custom_defs_created = how many custom outcomes THIS company authored
--
-- See 20a header for the full data model + the attribution rule
-- (usage belongs to the event owner CalEvents.CompanyID, not
-- CalOutcomes.CompanyId). NOTE the event table is the NEW dbo.CalEvents
-- (EventID) — NOT legacy dbo.CalendarEvents.
-- ============================================================

SELECT
    ev.CompanyID                                   AS company_id,
    c.Name                                         AS company_name,
    c.ParentCompanyAccountID                       AS account_id,
    COUNT(*)                                       AS uses,
    COUNT(DISTINCT eo.EventId)                     AS distinct_events,
    COUNT(DISTINCT CAST(eo.CreatedDate AS date))   AS active_days,
    CAST(MIN(eo.CreatedDate) AS date)              AS first_use,
    CAST(MAX(eo.CreatedDate) AS date)              AS last_use,
    DATEDIFF(day, MIN(eo.CreatedDate), MAX(eo.CreatedDate)) AS span_days,
    SUM(CASE WHEN o.CompanyId IS NULL
              OR o.Name IN ('Completed','Rescheduled','Cancelled')
             THEN 1 ELSE 0 END)                    AS standard_uses,
    SUM(CASE WHEN o.CompanyId IS NOT NULL
             AND o.Name NOT IN ('Completed','Rescheduled','Cancelled')
             THEN 1 ELSE 0 END)                    AS custom_uses,
    (SELECT COUNT(*) FROM dbo.CalOutcomes d
       WHERE d.CompanyId = ev.CompanyID)           AS custom_defs_created
FROM dbo.CalEventOutcomes eo
JOIN dbo.CalOutcomes      o  ON o.OutcomeId = eo.OutcomeId
JOIN dbo.CalEvents        ev ON ev.EventID  = eo.EventId
LEFT JOIN dbo.Companies   c  ON c.CompanyID = ev.CompanyID
WHERE eo.CreatedDate >= '2026-03-01'
GROUP BY ev.CompanyID, c.Name, c.ParentCompanyAccountID
ORDER BY uses DESC;
