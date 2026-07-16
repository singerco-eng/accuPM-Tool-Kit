-- 14: 2-MONTH-WIDER re-pull. Window pushed back to 2026-03-25 (from 2026-05-25);
-- @end unchanged. ~3.5-month window (was ~44 days). Targets the tightly-clipped
-- EVENT tables where censoring lives (status events, milestones, workflow), plus a
-- tiny Companies onboarding lookup. Messages (09) deliberately SKIPPED (heaviest,
-- lowest current value — Thread D is blocked anyway).
--
-- RUN ORDER = lightest -> heaviest. RUN EACH query's COUNT(*) size-check FIRST and
-- bail if the volume looks scary for Redash. Run each query separately (one result
-- grid per query); export to the filename noted above each.
--
-- All queries carry the SAME DECLARE block; include it whenever you run one alone.

-- ============================================================
-- Q1  ->  14-companies.csv   (TINY, no window) — onboarding dates.
-- Settles new-vs-established cleanly (CreationDate = true onboarding date,
-- unlike the window-confounded first_order we've been guessing from).
-- ============================================================
SELECT c.CompanyID, c.Name AS LocationName, c.CreationDate, c.IsActive, c.IsDeleted, c.DeletedDate
FROM dbo.Companies c
JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
WHERE pca.AccountNumber = 10748;


DECLARE @start datetime  = '2026-03-25';
DECLARE @end   datetime  = '2026-07-08';

-- ============================================================
-- Q2  ->  14-milestones.csv   (small) — supersedes 11-milestones.csv.
-- Wider window = more Prospect->Approved transitions visible => lets us finally
-- see WHERE each company places approval (fixes the anchor-placement problem).
-- ============================================================
SELECT jm.JobMilestoneId, jm.JobId, j.LocationId, jm.MilestoneId, jm.CreatedDate
FROM dbo.JobMilestones jm
JOIN dbo.Jobs j      ON j.JobId = jm.JobId
JOIN dbo.Companies c ON c.CompanyID = j.LocationId
JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
WHERE pca.AccountNumber = 10748
  AND jm.CreatedDate >= @start AND jm.CreatedDate < @end;
-- size-check (run alone): SELECT COUNT(*) FROM dbo.JobMilestones jm JOIN dbo.Jobs j ON j.JobId=jm.JobId
--   JOIN dbo.Companies c ON c.CompanyID=j.LocationId JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID=c.ParentCompanyAccountID
--   WHERE pca.AccountNumber=10748 AND jm.CreatedDate>=@start AND jm.CreatedDate<@end;


-- ============================================================
-- Q3  ->  14-status-events.csv   (moderate) — supersedes 03.csv.
-- More order status events => more completions land inside the window => less
-- right-censoring on order-level cycle-times.
-- ============================================================
SELECT e.OrderStatusEventID, e.OrderID, e.StatusID, e.CreatedDate, e.CreatedBy, e.CustomDate
FROM dbo.OB_OrderStatusEvent e
JOIN dbo.OB_Order o  ON o.OrderID = e.OrderID
JOIN dbo.Jobs j      ON j.JobId = o.JobID
JOIN dbo.Companies c ON c.CompanyID = j.LocationId
JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
WHERE pca.AccountNumber = 10748
  AND e.CreatedDate >= @start AND e.CreatedDate < @end;
-- size-check (run alone): SELECT COUNT(*) FROM dbo.OB_OrderStatusEvent e JOIN dbo.OB_Order o ON o.OrderID=e.OrderID
--   JOIN dbo.Jobs j ON j.JobId=o.JobID JOIN dbo.Companies c ON c.CompanyID=j.LocationId
--   JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID=c.ParentCompanyAccountID
--   WHERE pca.AccountNumber=10748 AND e.CreatedDate>=@start AND e.CreatedDate<@end;


-- ============================================================
-- Q4  ->  14-orders.csv   (moderate) — supersedes 12.csv (vwProductionOrders).
-- Same projection as 12-production-orders.sql, wider window. Captures orders that
-- were active Mar-May (currently invisible) => more representative, less censored.
-- ============================================================
SELECT
    v.OrderID, v.JobID, v.LocationID, c.Name AS LocationName,
    v.Title, v.TradeID, v.TradeManagerName AS TradeName,
    v.HasMaterials, v.HasLabor, v.TotalMaterials, v.TotalLabor,
    v.CrewID, v.SupplierID, v.SupplierName,
    v.CrewStartDate, v.CrewEndDate, v.AllDay, v.NotKnownCrewDates,
    v.SupplierStartDate, v.SupplierEndDate,
    v.LaborAssignedDate, v.LaborCompletedDate,
    v.CurrentMilestone, v.ApprovedMilestoneCreatedDate, v.ApprovedMilestoneAge,
    v.CurrentOverallStatusID,
    v.CurrentMaterialStatusID, v.CurrentMaterialStatusSortValue,
    v.CurrentLaborStatusID,   v.CurrentLaborStatusSortValue,
    v.MaterialOrderedCreatedDate, v.MaterialDeliveredCreatedDate,
    v.LaborAssignedCreatedDate,  v.LaborCompletedCreatedDate,
    v.OrderSpecialStatus, v.HasMoney, v.HasMultipleOrders, v.CompletedOrdersCount
FROM dbo.vwProductionOrders v
JOIN dbo.OB_Order o  ON o.OrderID   = v.OrderID
JOIN dbo.Jobs j      ON j.JobId     = v.JobID
JOIN dbo.Companies c ON c.CompanyID = j.LocationId
JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
WHERE pca.AccountNumber = 10748
  AND (
        (o.CreatedDate        >= @start AND o.CreatedDate        < @end)
     OR (o.LastEdited         >= @start AND o.LastEdited         < @end)
     OR (o.CrewStartDate      >= @start AND o.CrewStartDate      < @end)
     OR (o.LaborCompletedDate >= @start AND o.LaborCompletedDate < @end)
  );
-- size-check (run alone): SELECT COUNT(*) FROM dbo.vwProductionOrders v JOIN dbo.OB_Order o ON o.OrderID=v.OrderID
--   JOIN dbo.Jobs j ON j.JobId=v.JobID JOIN dbo.Companies c ON c.CompanyID=j.LocationId
--   JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID=c.ParentCompanyAccountID
--   WHERE pca.AccountNumber=10748 AND ((o.CreatedDate>=@start AND o.CreatedDate<@end) OR (o.LastEdited>=@start AND o.LastEdited<@end)
--     OR (o.CrewStartDate>=@start AND o.CrewStartDate<@end) OR (o.LaborCompletedDate>=@start AND o.LaborCompletedDate<@end));


-- ============================================================
-- Q5  ->  14-workflow.csv   (HEAVIEST — run size-check FIRST, skip if it complains)
-- supersedes 05.csv. Wider window = better completion (M4) coverage + dwell times.
-- This is the biggest of the five; ~3x the 05.csv volume expected.
-- ============================================================
SELECT s.JobStatusId, s.JobId, j.LocationId, s.StatusId, s.CreatedDate, s.CreatedBy, s.EndDate
FROM dbo.WF_JobStatuses s
JOIN dbo.Jobs j      ON j.JobId = s.JobId
JOIN dbo.Companies c ON c.CompanyID = j.LocationId
JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
WHERE pca.AccountNumber = 10748
  AND s.CreatedDate < @end
  AND (s.EndDate IS NULL OR s.EndDate >= @start);
-- size-check (run alone FIRST): SELECT COUNT(*) FROM dbo.WF_JobStatuses s JOIN dbo.Jobs j ON j.JobId=s.JobId
--   JOIN dbo.Companies c ON c.CompanyID=j.LocationId JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID=c.ParentCompanyAccountID
--   WHERE pca.AccountNumber=10748 AND s.CreatedDate<@end AND (s.EndDate IS NULL OR s.EndDate>=@start);
