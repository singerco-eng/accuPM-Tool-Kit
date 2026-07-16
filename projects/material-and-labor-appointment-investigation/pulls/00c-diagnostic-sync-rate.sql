-- =============================================================
-- 00c: DIAGNOSTIC — why did only ~26% of order events sync externally?
--      Connection rate vs. per-connected-rep sync completeness.
--
-- "connected" = the owner (CalendarID = CompanyUsers.UserID) has an
-- external calendar connection: a row in dbo.CalNylasConnectedCalendars
-- (new) OR CompanyUsers.GoogleSyncSet/GooglePushSet (legacy Google).
-- "synced" = the event has a row in CalEventNylasEvents / CalEventGoogleIDs.
--
-- Read:
--   pct_synced_among_connected ~100%  -> "we sync all events" holds; the 26%
--        is just connection rate (most reps never connected). NOT spam-disable.
--   pct_synced_among_connected <<100% -> connected reps are NOT getting
--        production events synced -> selective/disabled sync (spam theory).
-- Aggregate-only, one output row. (EXISTS flags computed per-row, then SUMmed.)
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
        ce.EventID, ce.CalendarID AS owner_user,
        CASE WHEN EXISTS (SELECT 1 FROM dbo.CalEventNylasEvents nx WHERE nx.EventId = ce.EventID)
                   OR EXISTS (SELECT 1 FROM dbo.CalEventGoogleIDs  g WHERE g.EventID  = ce.EventID)
             THEN 1 ELSE 0 END AS f_synced,
        CASE WHEN EXISTS (SELECT 1 FROM dbo.CalNylasConnectedCalendars cc
                            WHERE cc.UserId = ce.CalendarID AND cc.CompanyId = ce.CompanyID)
                   OR EXISTS (SELECT 1 FROM dbo.CompanyUsers cu
                            WHERE cu.UserID = ce.CalendarID AND cu.CompanyID = ce.CompanyID
                              AND (cu.GoogleSyncSet = 1 OR cu.GooglePushSet = 1))
             THEN 1 ELSE 0 END AS f_connected
    FROM oe
    JOIN dbo.CalEvents ce ON ce.EventID = oe.EventID AND ce.Deleted = 0
    JOIN ent ON ent.CompanyID = ce.CompanyID
    WHERE EXISTS (SELECT 1 FROM dbo.CalEventDateTimes dt
                    WHERE dt.EventID = ce.EventID AND dt.[Start] >= @start AND dt.[Start] < @end)
)
SELECT
    COUNT(*)                                                                              AS order_events,
    SUM(f_connected)                                                                      AS events_on_connected_reps,
    SUM(f_synced)                                                                         AS events_synced,
    SUM(CASE WHEN f_connected = 1 THEN f_synced ELSE 0 END)                               AS events_synced_on_connected,
    CAST(100.0 * SUM(f_connected) / NULLIF(COUNT(*),0) AS decimal(5,1))                   AS pct_events_on_connected_reps,
    CAST(100.0 * SUM(CASE WHEN f_connected = 1 THEN f_synced ELSE 0 END)
         / NULLIF(SUM(f_connected),0) AS decimal(5,1))                                    AS pct_synced_among_connected,
    COUNT(DISTINCT owner_user)                                                            AS affected_reps,
    COUNT(DISTINCT CASE WHEN f_connected = 1 THEN owner_user END)                         AS connected_reps,
    COUNT(DISTINCT CASE WHEN f_synced   = 1 THEN owner_user END)                          AS reps_with_synced_events
FROM ev;
