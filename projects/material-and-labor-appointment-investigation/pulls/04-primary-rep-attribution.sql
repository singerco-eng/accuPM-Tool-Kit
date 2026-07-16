-- =============================================================
-- 04: CONFIRM THE BUG — do order-created appointments land on the
--     PRIMARY SALES REP's calendar? Enterprise (top-100), June 2026.
--
-- OWNER MAPPING (confirmed, diagnostic 00b): CalEvents.CalendarID =
-- dbo.CompanyUsers.UserID (scoped by CompanyID). The job's roles come
-- from dbo.vwJobSalesReps and are CompanyUserIDs, so we resolve the
-- calendar owner's CompanyUserID and compare it to:
--   PrimarySalesPersonID = primary sales rep
--   SoSalesPersonID      = sales owner
--   ArSalesPersonID      = A/R owner
--
-- Grain: one row per {material|labor}. Aggregate-only.
-- Headline = pct_on_primary_sales_rep. Roles can overlap (one person
-- may hold more than one), so the columns are not mutually exclusive;
-- on_other_user counts owners that are none of the three roles.
-- Reference-only T-SQL (SQL Server).
-- =============================================================
DECLARE @TopN  int            = 100;
DECLARE @start datetimeoffset = '2026-06-01 00:00:00 +00:00';
DECLARE @end   datetimeoffset = '2026-07-01 00:00:00 +00:00';
DECLARE @empty uniqueidentifier = '00000000-0000-0000-0000-000000000000';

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
    SELECT SupplierEventID AS EventID, 'material' AS kind FROM dbo.OB_Order WHERE IsDeleted = 0 AND SupplierEventID IS NOT NULL
    UNION ALL
    SELECT CrewEventID, 'labor' FROM dbo.OB_Order WHERE IsDeleted = 0 AND CrewEventID IS NOT NULL
),
evx AS (   -- enterprise June order events: resolve owner CompanyUserID + job roles
    SELECT
        oe.kind,
        ce.EventID,
        own.CompanyUserID AS owner_cu,
        jr.PrimarySalesPersonID,
        jr.SoSalesPersonID,
        jr.ArSalesPersonID
    FROM oe
    JOIN dbo.CalEvents ce ON ce.EventID = oe.EventID AND ce.Deleted = 0
    JOIN ent ON ent.CompanyID = ce.CompanyID
    OUTER APPLY (
        SELECT TOP 1 cu.CompanyUserID
        FROM dbo.CompanyUsers cu
        WHERE cu.UserID = ce.CalendarID AND cu.CompanyID = ce.CompanyID
        ORDER BY (CASE WHEN cu.Deleted = 1 THEN 1 ELSE 0 END), cu.CreationDate
    ) own
    LEFT JOIN dbo.vwJobSalesReps jr ON jr.JobId = ce.JobID
    WHERE EXISTS (SELECT 1 FROM dbo.CalEventDateTimes dt
                    WHERE dt.EventID = ce.EventID AND dt.[Start] >= @start AND dt.[Start] < @end)
)
SELECT
    kind,
    COUNT(*)                                                                     AS order_events,
    SUM(CASE WHEN owner_cu = PrimarySalesPersonID THEN 1 ELSE 0 END)             AS on_primary_sales_rep,
    SUM(CASE WHEN owner_cu = SoSalesPersonID      THEN 1 ELSE 0 END)             AS on_sales_owner,
    SUM(CASE WHEN owner_cu = ArSalesPersonID      THEN 1 ELSE 0 END)             AS on_ar_owner,
    SUM(CASE WHEN owner_cu IS NOT NULL
              AND owner_cu <> ISNULL(PrimarySalesPersonID, @empty)
              AND owner_cu <> ISNULL(SoSalesPersonID,      @empty)
              AND owner_cu <> ISNULL(ArSalesPersonID,      @empty) THEN 1 ELSE 0 END) AS on_other_user,
    SUM(CASE WHEN PrimarySalesPersonID IS NULL THEN 1 ELSE 0 END)                AS job_had_no_rep_row,
    CAST(100.0 * SUM(CASE WHEN owner_cu = PrimarySalesPersonID THEN 1 ELSE 0 END)
         / NULLIF(COUNT(*),0) AS decimal(5,1))                                   AS pct_on_primary_sales_rep
FROM evx
GROUP BY kind;
