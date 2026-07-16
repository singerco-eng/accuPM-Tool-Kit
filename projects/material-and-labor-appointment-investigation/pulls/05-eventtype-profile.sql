-- =============================================================
-- 05: DIAGNOSTIC — EventType profile. Learn/verify the CalEvents
--     .EventType integer codes for material, labor, and (real) sales
--     appointments. Enterprise, June 2026.
--
-- Pulls 02-04 isolate order events via the exact order->event id link,
-- so they never depend on EventType. This pull reverse-maps the codes:
--   (a) EventType distribution AMONG order-created events (should
--       cluster into a "material delivery" code and a "labor" code).
--   (b) EventType distribution across ALL enterprise June events
--       (reveals which code is the real sales appointment — the thing
--       reps actually want on their calendar).
-- Use the (a)/(b) contrast to size "signal vs. noise" by event type.
--
-- Grain: one row per {EventType[, kind]}. Aggregate-only.
-- Reference-only T-SQL (SQL Server).
-- =============================================================
DECLARE @TopN   int            = 100;   -- enterprise = top-N active parent accounts by MRR
DECLARE @start  datetimeoffset = '2026-06-01 00:00:00 +00:00';
DECLARE @end    datetimeoffset = '2026-07-01 00:00:00 +00:00';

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
    SELECT o.SupplierEventID AS EventID, 'material' AS kind FROM dbo.OB_Order o
      WHERE o.IsDeleted = 0 AND o.SupplierEventID IS NOT NULL
    UNION ALL
    SELECT o.CrewEventID, 'labor' FROM dbo.OB_Order o
      WHERE o.IsDeleted = 0 AND o.CrewEventID IS NOT NULL
)
-- (a) EventType among ORDER-created events
SELECT
    ce.EventType,
    oe.kind,
    COUNT(DISTINCT ce.EventID) AS events
FROM oe
JOIN dbo.CalEvents ce ON ce.EventID = oe.EventID AND ce.Deleted = 0
JOIN ent ON ent.CompanyID = ce.CompanyID
JOIN dbo.CalEventDateTimes dt
      ON dt.EventID = ce.EventID
     AND dt.[Start] >= @start AND dt.[Start] < @end
GROUP BY ce.EventType, oe.kind
ORDER BY events DESC;

-- (b) EventType across ALL enterprise June events (run separately):
-- SELECT ce.EventType,
--        COUNT(*) AS events,
--        SUM(CASE WHEN oe.EventID IS NOT NULL THEN 1 ELSE 0 END) AS order_events
-- FROM dbo.CalEvents ce
-- JOIN ent ON ent.CompanyID = ce.CompanyID
-- JOIN dbo.CalEventDateTimes dt ON dt.EventID=ce.EventID
--      AND dt.[Start]>=@start AND dt.[Start]<@end
-- LEFT JOIN oe ON oe.EventID = ce.EventID
-- WHERE ce.Deleted = 0
-- GROUP BY ce.EventType ORDER BY events DESC;
