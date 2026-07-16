-- =============================================================
-- 07: Production load PER REP, by account size — within the top-100.
--     Feeds the "level of disruption, at scale" slide.
--
-- Our whole universe is enterprise (top-100 accounts by MRR are all
-- large — roughly $10k+/mo, tens to hundreds of seats). So we can't
-- show small-vs-large; instead we band the top-100 into SEAT QUARTILES
-- and show that even inside the enterprise tier, the biggest accounts
-- pile more production events onto each rep. The seat range of each
-- tier is returned so the slide labels are true to the data.
--
-- Grain: one row per seat tier. prod_events_per_rep = production events
-- / distinct rep calendars that received any (the disruption level for
-- an affected rep). Aggregate-only. Reference T-SQL (SQL Server).
-- =============================================================
DECLARE @TopN  int            = 100;
DECLARE @start datetimeoffset = '2026-06-01 00:00:00 +00:00';
DECLARE @end   datetimeoffset = '2026-07-01 00:00:00 +00:00';

WITH topacct AS (
    SELECT TOP (@TopN) m.ParentCompanyAccountID, m.maxUsers AS Seats, m.lastBillAmount AS MRR
    FROM dbo.vwPCAMRRBillingSummary m
    WHERE m.CurrentStatus = 'Active'
    ORDER BY m.lastBillAmount DESC
),
banded AS (
    SELECT ParentCompanyAccountID, Seats, MRR, NTILE(4) OVER (ORDER BY Seats) AS seat_tier
    FROM topacct
),
ent AS (
    SELECT c.CompanyID, b.seat_tier
    FROM dbo.Companies c
    JOIN banded b ON b.ParentCompanyAccountID = c.ParentCompanyAccountID
    WHERE (c.IsDeleted IS NULL OR c.IsDeleted = 0)
),
oe AS (
    SELECT SupplierEventID AS EventID FROM dbo.OB_Order WHERE IsDeleted = 0 AND SupplierEventID IS NOT NULL
    UNION
    SELECT CrewEventID          FROM dbo.OB_Order WHERE IsDeleted = 0 AND CrewEventID     IS NOT NULL
),
ev AS (   -- enterprise June production events tagged by account seat tier + owner
    SELECT ent.seat_tier, ce.EventID, ce.CalendarID
    FROM oe
    JOIN dbo.CalEvents ce ON ce.EventID = oe.EventID AND ce.Deleted = 0
    JOIN ent ON ent.CompanyID = ce.CompanyID
    WHERE EXISTS (SELECT 1 FROM dbo.CalEventDateTimes dt
                    WHERE dt.EventID = ce.EventID AND dt.[Start] >= @start AND dt.[Start] < @end)
      AND EXISTS (SELECT 1 FROM dbo.CompanyUsers cu
                    WHERE cu.UserID = ce.CalendarID AND cu.CompanyID = ce.CompanyID)
),
acct AS (
    SELECT seat_tier, COUNT(*) AS accounts, MIN(Seats) AS min_seats, MAX(Seats) AS max_seats,
           CAST(AVG(CAST(Seats AS float)) AS int) AS avg_seats
    FROM banded GROUP BY seat_tier
),
evs AS (
    SELECT seat_tier, COUNT(DISTINCT EventID) AS production_events, COUNT(DISTINCT CalendarID) AS reps_hit
    FROM ev GROUP BY seat_tier
)
SELECT
    a.seat_tier,
    a.accounts,
    a.min_seats,
    a.max_seats,
    a.avg_seats,
    ISNULL(e.production_events, 0)                                                        AS production_events,
    ISNULL(e.reps_hit, 0)                                                                 AS reps_hit,
    CAST(1.0 * ISNULL(e.production_events, 0) / NULLIF(e.reps_hit, 0) AS decimal(6, 1))   AS prod_events_per_rep
FROM acct a
LEFT JOIN evs e ON e.seat_tier = a.seat_tier
ORDER BY a.seat_tier;
