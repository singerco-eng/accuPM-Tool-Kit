-- =============================================================
-- 06: BUSINESS HARM SIZING — how many order events actually get pushed
--     onto reps' EXTERNAL calendars (Google/Outlook), marking them Busy
--     and blocking Calendly / Google Appointments / AI schedulers?
--     Enterprise (top-100), June 2026.
--
-- Exact per-event sync signal in the NEW system:
--   dbo.CalEventNylasEvents (EventId -> external Nylas event) — modern
--     Google/Outlook sync, and
--   dbo.CalEventGoogleIDs   (EventID -> GoogleEventID) — Google sync.
-- An order event with a row in either DID sync out to a rep's external
-- calendar. That's the concrete harm, not a "sync enabled" proxy.
--
-- (SQL Server forbids a subquery inside an aggregate, so the sync flag
-- is computed per-row in `ev` and SUMmed here.)
-- Grain: single summary row. Aggregate-only. Reference-only T-SQL.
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
ev AS (   -- enterprise June order events + per-row "synced externally" flag
    SELECT
        ce.EventID,
        ce.CompanyID,
        ce.CalendarID,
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
    COUNT(*)                                                              AS order_events,
    SUM(f_synced)                                                        AS synced_to_external,
    CAST(100.0 * SUM(f_synced) / NULLIF(COUNT(*),0) AS decimal(5,1))     AS pct_synced,
    COUNT(DISTINCT CalendarID)                                           AS affected_rep_calendars,
    COUNT(DISTINCT CASE WHEN f_synced = 1 THEN CalendarID END)           AS affected_rep_calendars_synced,
    COUNT(DISTINCT CompanyID)                                            AS companies_affected
FROM ev;

-- Per-rep "sync connected" population (alt exposure lens):
--   dbo.CalNylasConnectedCalendars (UserId, CompanyId, SyncType) lists
--   users with a connected external calendar — join affected CalendarID
--   (=UserId) to it if you want reps-who-sync rather than events-synced.
