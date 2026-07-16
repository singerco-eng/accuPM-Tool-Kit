-- =============================================================
-- 00d: DIAGNOSTIC — split external sync by integration (legacy Google
--      vs new Nylas) to attribute the "synced but not connected" gap.
--
-- Per-event sync path: CalEventNylasEvents = NEW (Nylas);
--                      CalEventGoogleIDs   = LEGACY Google.
-- Current connection:  CalNylasConnectedCalendars = Nylas-connected now;
--                      CompanyUsers.Google*Set     = legacy Google flag.
--
-- Key output = nylas_synced_but_not_nylas_connected: synced via the
-- CURRENT integration yet no current Nylas connection -> the only clean
-- "connected -> spammed -> disconnected" suspects (legacy can't explain
-- these). If small, disconnection-after-spam is negligible; the 26% is
-- just connection rate + a legacy/Nylas mix.
-- Aggregate-only, one row. (EXISTS flags per-row, then SUMmed.)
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
ev AS (
    SELECT
        ce.EventID,
        CASE WHEN EXISTS (SELECT 1 FROM dbo.CalEventNylasEvents nx WHERE nx.EventId = ce.EventID) THEN 1 ELSE 0 END AS f_nylas,
        CASE WHEN EXISTS (SELECT 1 FROM dbo.CalEventGoogleIDs  g WHERE g.EventID  = ce.EventID) THEN 1 ELSE 0 END AS f_google,
        CASE WHEN EXISTS (SELECT 1 FROM dbo.CalNylasConnectedCalendars cc WHERE cc.UserId = ce.CalendarID AND cc.CompanyId = ce.CompanyID) THEN 1 ELSE 0 END AS f_nylas_conn,
        CASE WHEN EXISTS (SELECT 1 FROM dbo.CompanyUsers cu WHERE cu.UserID = ce.CalendarID AND cu.CompanyID = ce.CompanyID AND (cu.GoogleSyncSet = 1 OR cu.GooglePushSet = 1)) THEN 1 ELSE 0 END AS f_legacy_conn
    FROM oe
    JOIN dbo.CalEvents ce ON ce.EventID = oe.EventID AND ce.Deleted = 0
    JOIN ent ON ent.CompanyID = ce.CompanyID
    WHERE EXISTS (SELECT 1 FROM dbo.CalEventDateTimes dt
                    WHERE dt.EventID = ce.EventID AND dt.[Start] >= @start AND dt.[Start] < @end)
)
SELECT
    COUNT(*)                                                                         AS order_events,
    SUM(f_nylas)                                                                     AS synced_nylas,
    SUM(f_google)                                                                    AS synced_legacy_google,
    SUM(CASE WHEN f_nylas = 1 AND f_google = 1 THEN 1 ELSE 0 END)                    AS synced_both,
    SUM(CASE WHEN f_nylas = 1 OR  f_google = 1 THEN 1 ELSE 0 END)                    AS synced_any,
    SUM(f_nylas_conn)                                                                AS events_nylas_connected,
    SUM(f_legacy_conn)                                                               AS events_legacy_flagged,
    SUM(CASE WHEN f_nylas = 1 AND f_nylas_conn = 0 THEN 1 ELSE 0 END)                AS nylas_synced_but_not_nylas_connected,
    SUM(CASE WHEN f_google = 1 AND f_legacy_conn = 0 THEN 1 ELSE 0 END)              AS google_synced_but_not_legacy_flagged
FROM ev;
