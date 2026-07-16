-- =============================================================
-- 03: THE HEADLINE — calendar-clutter ratio per rep, enterprise
--     (top-100 accounts by MRR), June 2026.
--
-- For each rep calendar, what share of its June events are machine-
-- generated order events (material delivery / labor) vs. everything
-- else (real sales appointments, tasks, ...)?
--   pct_order_clutter = order-created events / all events, per calendar
--
-- OWNER MAPPING (confirmed, diagnostic 00b): the NEW calendar system
-- stores ownership as CalEvents.CalendarID = dbo.CompanyUsers.UserID
-- (NOT a dbo.Calendars key, NOT CompanyUserID). A "calendar" == a user,
-- scoped by CompanyID. So there is no separate personal/company-calendar
-- flag to filter — every CalendarID that resolves to a CompanyUser IS a
-- personal calendar (the EXISTS below enforces that).
--
-- Grain: one row per {company, rep calendar}. Aggregate-only.
-- Window on CalEventDateTimes.Start (via EXISTS to avoid fan-out).
-- Reference-only T-SQL (SQL Server); new calendar family (CalEvents).
-- =============================================================
DECLARE @TopN int            = 100;   -- enterprise = top-N active parent accounts by MRR
DECLARE @start datetimeoffset = '2026-06-01 00:00:00 +00:00';
DECLARE @end   datetimeoffset = '2026-07-01 00:00:00 +00:00';
DECLARE @MinEvents int        = 5;    -- ignore near-empty calendars so the ratio is meaningful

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
oe AS (   -- order-created calendar events (material + labor)
    SELECT SupplierEventID AS EventID FROM dbo.OB_Order WHERE IsDeleted = 0 AND SupplierEventID IS NOT NULL
    UNION
    SELECT CrewEventID          FROM dbo.OB_Order WHERE IsDeleted = 0 AND CrewEventID     IS NOT NULL
),
cal AS (   -- distinct enterprise June events sitting on a rep (user) calendar
    SELECT DISTINCT ce.CompanyID, ce.CalendarID, ce.EventID
    FROM dbo.CalEvents ce
    JOIN ent ON ent.CompanyID = ce.CompanyID
    WHERE ce.Deleted = 0
      AND EXISTS (SELECT 1 FROM dbo.CalEventDateTimes dt
                    WHERE dt.EventID = ce.EventID AND dt.[Start] >= @start AND dt.[Start] < @end)
      AND EXISTS (SELECT 1 FROM dbo.CompanyUsers cu
                    WHERE cu.UserID = ce.CalendarID AND cu.CompanyID = ce.CompanyID)
)
SELECT
    cal.CompanyID,
    cal.CalendarID                                                   AS owner_userid,
    own.DisplayName                                                  AS calendar_owner,
    COUNT(*)                                                         AS total_events,
    SUM(CASE WHEN oe.EventID IS NOT NULL THEN 1 ELSE 0 END)         AS order_events,
    CAST(100.0 * SUM(CASE WHEN oe.EventID IS NOT NULL THEN 1 ELSE 0 END)
         / NULLIF(COUNT(*),0) AS decimal(5,1))                      AS pct_order_clutter
FROM cal
OUTER APPLY (
    SELECT TOP 1 cu.DisplayName
    FROM dbo.CompanyUsers cu
    WHERE cu.UserID = cal.CalendarID AND cu.CompanyID = cal.CompanyID
    ORDER BY (CASE WHEN cu.Deleted = 1 THEN 1 ELSE 0 END), cu.CreationDate
) own
LEFT JOIN oe ON oe.EventID = cal.EventID
GROUP BY cal.CompanyID, cal.CalendarID, own.DisplayName
HAVING COUNT(*) >= @MinEvents
ORDER BY pct_order_clutter DESC;

-- Company-level rollup variant: GROUP BY cal.CompanyID only
-- (COUNT(DISTINCT cal.CalendarID) AS rep_calendars, same order/total sums).
