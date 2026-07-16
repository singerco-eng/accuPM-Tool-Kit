-- =============================================================
-- 09: A connected rep's external calendar — how much is production?
--     Top-100, June 2026. Feeds the "choking the integration" slide.
--
-- Of EVERYTHING that syncs to a rep's external Google/Outlook calendar
-- (i.e. events with a CalEventNylasEvents / CalEventGoogleIDs row), what
-- share is auto-created material/labor vs. real appointments and other
-- events? For the reps who actually use the calendar integration, this
-- is how gunked their external calendar is.
--
-- Grain: single summary row. Aggregate-only. Reference T-SQL.
-- =============================================================
DECLARE @TopN  int            = 100;
DECLARE @start datetimeoffset = '2026-06-01 00:00:00 +00:00';
DECLARE @end   datetimeoffset = '2026-07-01 00:00:00 +00:00';

WITH ent AS (
    SELECT c.CompanyID
    FROM dbo.Companies c
    JOIN (
        SELECT TOP (@TopN) m.ParentCompanyAccountID
        FROM dbo.vwPCAMRRBillingSummary m
        WHERE m.CurrentStatus = 'Active'
        ORDER BY m.lastBillAmount DESC
    ) t ON t.ParentCompanyAccountID = c.ParentCompanyAccountID
    WHERE (c.IsDeleted IS NULL OR c.IsDeleted = 0)
),
oe AS (
    SELECT SupplierEventID AS EventID FROM dbo.OB_Order WHERE IsDeleted = 0 AND SupplierEventID IS NOT NULL
    UNION
    SELECT CrewEventID          FROM dbo.OB_Order WHERE IsDeleted = 0 AND CrewEventID     IS NOT NULL
),
synced AS (   -- June enterprise events on rep calendars that pushed to an external calendar
    SELECT
        ce.EventID,
        ce.CalendarID,
        CASE WHEN oe.EventID IS NOT NULL THEN 1 ELSE 0 END AS f_prod
    FROM dbo.CalEvents ce
    JOIN ent ON ent.CompanyID = ce.CompanyID
    LEFT JOIN oe ON oe.EventID = ce.EventID
    WHERE ce.Deleted = 0
      AND EXISTS (SELECT 1 FROM dbo.CalEventDateTimes dt
                    WHERE dt.EventID = ce.EventID AND dt.[Start] >= @start AND dt.[Start] < @end)
      AND EXISTS (SELECT 1 FROM dbo.CompanyUsers cu
                    WHERE cu.UserID = ce.CalendarID AND cu.CompanyID = ce.CompanyID)
      AND (EXISTS (SELECT 1 FROM dbo.CalEventNylasEvents nx WHERE nx.EventId = ce.EventID)
           OR EXISTS (SELECT 1 FROM dbo.CalEventGoogleIDs  g WHERE g.EventID  = ce.EventID))
)
SELECT
    COUNT(*)                                                                          AS synced_events,
    SUM(f_prod)                                                                       AS synced_production,
    COUNT(*) - SUM(f_prod)                                                            AS synced_appointments_other,
    CAST(100.0 * SUM(f_prod) / NULLIF(COUNT(*), 0) AS decimal(5, 1))                  AS pct_production,
    COUNT(DISTINCT CalendarID)                                                        AS connected_reps,
    CAST(1.0 * SUM(f_prod) / NULLIF(COUNT(DISTINCT CalendarID), 0) AS decimal(6, 1))  AS production_synced_per_rep
FROM synced;
