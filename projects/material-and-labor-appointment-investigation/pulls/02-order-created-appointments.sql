-- =============================================================
-- 02: Volume of ORDER-CREATED calendar appointments (material vs
--     labor), enterprise accounts, June 2026.
--
-- Authoritative isolation: an order (dbo.OB_Order) writes the id of
-- the calendar event it auto-creates directly onto the order row:
--   SupplierEventID -> the MATERIAL delivery appointment
--   CrewEventID     -> the LABOR / crew appointment
-- Both point at dbo.CalEvents.EventID. We do NOT guess EventType
-- codes here (pull 05 profiles those) — the order->event id link is
-- exact.
--
-- Grain: one row per {material|labor}. Aggregate-only.
-- Window: appointment date (CalEventDateTimes.Start) in June 2026 —
--   i.e. events that SIT on calendars in June, regardless of when the
--   order was created. (Do not date-filter OB_Order: a May order can
--   carry a June delivery/labor date.)
-- Reference-only T-SQL (SQL Server). New calendar system (CalEvents),
--   never legacy dbo.CalendarEvents.
-- =============================================================
DECLARE @TopN   int            = 100;   -- enterprise = top-N active parent accounts by MRR
DECLARE @start  datetimeoffset = '2026-06-01 00:00:00 +00:00';
DECLARE @end    datetimeoffset = '2026-07-01 00:00:00 +00:00';

WITH ent AS (   -- child companies of the top-N MRR parent accounts (see pull 01)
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
oe AS (         -- order-created calendar events, tagged material/labor
    SELECT o.SupplierEventID AS EventID, 'material' AS kind
      FROM dbo.OB_Order o
      WHERE o.IsDeleted = 0 AND o.SupplierEventID IS NOT NULL
    UNION ALL
    SELECT o.CrewEventID, 'labor'
      FROM dbo.OB_Order o
      WHERE o.IsDeleted = 0 AND o.CrewEventID IS NOT NULL
)
SELECT
    oe.kind,
    COUNT(DISTINCT ce.EventID)     AS order_events,
    COUNT(DISTINCT ce.CompanyID)   AS companies_hit,
    COUNT(DISTINCT ce.CalendarID)  AS calendars_hit,
    COUNT(DISTINCT ce.JobID)       AS jobs
FROM oe
JOIN dbo.CalEvents ce
      ON ce.EventID = oe.EventID
     AND ce.Deleted = 0
JOIN ent
      ON ent.CompanyID = ce.CompanyID
JOIN dbo.CalEventDateTimes dt
      ON dt.EventID = ce.EventID
     AND dt.[Start] >= @start
     AND dt.[Start] <  @end
GROUP BY oe.kind;

-- Sanity check (raw June order-event count before grouping):
-- SELECT COUNT(*) FROM oe
--   JOIN dbo.CalEvents ce ON ce.EventID=oe.EventID AND ce.Deleted=0
--   JOIN ent ON ent.CompanyID=ce.CompanyID
--   JOIN dbo.CalEventDateTimes dt ON dt.EventID=ce.EventID
--        AND dt.[Start]>=@start AND dt.[Start]<@end;
