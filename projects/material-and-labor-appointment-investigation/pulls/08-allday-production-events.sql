-- =============================================================
-- 08: All-day production events — whole-day Busy. Top-100, June 2026.
--     Feeds a stat on the "it blocks their real bookings" slide.
--
-- An order can be flagged all-day (OB_Order.AllDay). An all-day event
-- marks the rep Busy for the ENTIRE day on a synced external calendar —
-- the maximal booking block. This sizes how many production events are
-- all-day, and how many of those actually sync out.
--
-- Grain: single summary row. Aggregate-only. Reference T-SQL.
-- (EXISTS sync flag computed per-row, then SUMmed.)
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
    SELECT SupplierEventID AS EventID, AllDay FROM dbo.OB_Order WHERE IsDeleted = 0 AND SupplierEventID IS NOT NULL
    UNION ALL
    SELECT CrewEventID, AllDay          FROM dbo.OB_Order WHERE IsDeleted = 0 AND CrewEventID     IS NOT NULL
),
ev AS (
    SELECT
        ce.EventID,
        CASE WHEN oe.AllDay = 1 THEN 1 ELSE 0 END AS f_allday,
        CASE WHEN EXISTS (SELECT 1 FROM dbo.CalEventNylasEvents nx WHERE nx.EventId = ce.EventID)
                   OR EXISTS (SELECT 1 FROM dbo.CalEventGoogleIDs  g WHERE g.EventID  = ce.EventID)
             THEN 1 ELSE 0 END AS f_synced
    FROM oe
    JOIN dbo.CalEvents ce ON ce.EventID = oe.EventID AND ce.Deleted = 0
    JOIN ent ON ent.CompanyID = ce.CompanyID
    WHERE EXISTS (SELECT 1 FROM dbo.CalEventDateTimes dt
                    WHERE dt.EventID = ce.EventID AND dt.[Start] >= @start AND dt.[Start] < @end)
)
SELECT
    COUNT(*)                                                                         AS order_events,
    SUM(f_allday)                                                                    AS allday_events,
    CAST(100.0 * SUM(f_allday) / NULLIF(COUNT(*), 0) AS decimal(5, 1))               AS pct_allday,
    SUM(CASE WHEN f_allday = 1 AND f_synced = 1 THEN 1 ELSE 0 END)                   AS allday_synced_external,
    CAST(100.0 * SUM(CASE WHEN f_allday = 1 AND f_synced = 1 THEN 1 ELSE 0 END)
         / NULLIF(SUM(f_synced), 0) AS decimal(5, 1))                               AS pct_of_synced_that_are_allday
FROM ev;
