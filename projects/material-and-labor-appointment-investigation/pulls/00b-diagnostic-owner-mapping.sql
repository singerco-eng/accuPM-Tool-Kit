-- =============================================================
-- 00b: DIAGNOSTIC — how does the NEW system map an event to "whose
--      calendar"? (dbo.Calendars join returned 0, so CalendarID is
--      not a dbo.Calendars key.)
--
-- Tests candidate owner mappings over enterprise June ORDER events
-- (material+labor). CalEvents' owner-ish columns are CalendarID and
-- CreatedBY. Candidates:
--   * CalendarID IS a CompanyUser id (CompanyUserID or UserID)
--   * CalendarID lives in dbo.CalSettings (new-system per-user calendars)
--   * CalendarID == the job's PrimarySalesPersonID  <-- also CONFIRMS the bug
--   * CreatedBY  == the job's PrimarySalesPersonID  (fallback signal)
--
-- NOTE: SQL Server forbids a subquery inside an aggregate, so the
-- EXISTS() flags are computed per-row in `jce` and merely SUMmed here.
-- Aggregate-only, one output row.
-- =============================================================
DECLARE @TopN int  = 100;
DECLARE @s    date = '2026-06-01';
DECLARE @e    date = '2026-07-01';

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
    SELECT SupplierEventID AS EID FROM dbo.OB_Order WHERE IsDeleted = 0 AND SupplierEventID IS NOT NULL
    UNION
    SELECT CrewEventID          FROM dbo.OB_Order WHERE IsDeleted = 0 AND CrewEventID     IS NOT NULL
),
jce AS (   -- enterprise June order events + per-row candidate flags
    SELECT
        ce.EventID,
        ce.CalendarID,
        jr.PrimarySalesPersonID,
        CASE WHEN EXISTS (SELECT 1 FROM dbo.CompanyUsers cu WHERE cu.CompanyUserID = ce.CalendarID) THEN 1 ELSE 0 END AS f_calid_cu,
        CASE WHEN EXISTS (SELECT 1 FROM dbo.CompanyUsers cu WHERE cu.UserID        = ce.CalendarID) THEN 1 ELSE 0 END AS f_calid_uid,
        CASE WHEN EXISTS (SELECT 1 FROM dbo.CalSettings  cs WHERE cs.CalendarID     = ce.CalendarID) THEN 1 ELSE 0 END AS f_calid_cs,
        CASE WHEN ce.CalendarID = jr.PrimarySalesPersonID THEN 1 ELSE 0 END AS f_calid_eq_pr,
        CASE WHEN ce.CreatedBY  = jr.PrimarySalesPersonID THEN 1 ELSE 0 END AS f_createdby_eq_pr,
        CASE WHEN jr.PrimarySalesPersonID IS NULL THEN 1 ELSE 0 END          AS f_no_rep
    FROM oe
    JOIN dbo.CalEvents ce ON ce.EventID = oe.EID AND ce.Deleted = 0
    JOIN ent ON ent.CompanyID = ce.CompanyID
    JOIN dbo.CalEventDateTimes dt ON dt.EventID = ce.EventID
         AND dt.[Start] >= @s AND dt.[Start] < @e
    LEFT JOIN dbo.vwJobSalesReps jr ON jr.JobId = ce.JobID
)
SELECT
    COUNT(*)                              AS order_events,
    COUNT(DISTINCT CalendarID)           AS distinct_calendars,
    COUNT(DISTINCT PrimarySalesPersonID) AS distinct_primary_reps,
    SUM(f_calid_cu)                      AS calid_is_companyuserid,
    SUM(f_calid_uid)                     AS calid_is_userid,
    SUM(f_calid_cs)                      AS calid_in_calsettings,
    SUM(f_calid_eq_pr)                   AS calid_eq_primaryrep,
    SUM(f_createdby_eq_pr)               AS createdby_eq_primaryrep,
    SUM(f_no_rep)                        AS no_job_rep
FROM jce;
