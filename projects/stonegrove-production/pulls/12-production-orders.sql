-- 12: dbo.vwProductionOrders — AccuLynx's own production-order view, one row per
-- order, with the trade name and all status timestamps PRE-RESOLVED. This collapses
-- what we were assembling from 02 (orders) + 03 (status events) + 01g (trade) into a
-- single clean extract, and adds an order-level approved-milestone anchor.
--
-- SCOPE/WINDOW: joined to dbo.OB_Order purely to reuse CreatedDate/LastEdited so this
-- pull returns the SAME order set as 02-orders.csv (identical 44-day activity window,
-- OR-logic on Created/Edited/CrewStart/LaborCompleted). Tenant-scoped via Jobs->Companies.
--
-- EXCLUDED on purpose (load-safety): nvarchar(max) blobs (ProductionNote, CrewName,
-- SupplierInstructions, CrewInstructions, SpecialInstructionDescription) and all
-- Address*/Contact*/Sales* PII columns the view also carries.
--
-- TradeManagerName = the trade label (OB_Order.TradeID -> dbo.TradeManagers.Name; see 01g).
-- ApprovedMilestoneCreatedDate = order-level approved-milestone anchor; cross-check vs the
-- job-level MilestoneApprovedDate in 08.

DECLARE @start datetime = '2026-05-25';
DECLARE @end   datetime = '2026-07-08';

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

-- Size check first (run alone) — should be close to 02orders' 4,213:
-- SELECT COUNT(*) FROM dbo.vwProductionOrders v
-- JOIN dbo.OB_Order o  ON o.OrderID   = v.OrderID
-- JOIN dbo.Jobs j      ON j.JobId     = v.JobID
-- JOIN dbo.Companies c ON c.CompanyID = j.LocationId
-- JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
-- WHERE pca.AccountNumber = 10748
--   AND ( (o.CreatedDate >= @start AND o.CreatedDate < @end)
--      OR (o.LastEdited >= @start AND o.LastEdited < @end)
--      OR (o.CrewStartDate >= @start AND o.CrewStartDate < @end)
--      OR (o.LaborCompletedDate >= @start AND o.LaborCompletedDate < @end) );
