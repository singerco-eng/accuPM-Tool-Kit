-- 02: Orders for Stone Grove with 30-day activity window.
-- Order = source of truth for the calendar, so this one pull covers crew
-- assignment, trade, scheduled window, ACTUAL completion, and dollars.
-- Blob columns (ProductionNote, Comments, CrewInstructions, ...) deliberately
-- excluded to keep the extract light.
--
-- "Activity window": include an order if it was created, edited, scheduled,
-- or completed inside the window - catches backfilled/rescheduled orders too.

DECLARE @start datetime = '2026-05-25';
DECLARE @end   datetime = '2026-07-08';

SELECT
    o.OrderID, o.JobID, j.LocationId, c.Name AS LocationName,
    o.OrderTypeID, o.Title, o.PoNumber,
    o.TradeID, o.CrewID, o.CrewName,
    o.SupplierID, o.SupplierName, o.SupplierBranch,
    o.CrewStartDate, o.CrewEndDate, o.AllDay, o.NotKnownCrewDates,
    o.SupplierStartDate, o.SupplierEndDate,
    o.LaborAssignedDate, o.LaborCompletedDate,   -- actual completion timestamp
    o.HasMaterials, o.HasLabor,
    o.TotalMaterials, o.TotalLabor,               -- dollars per order
    o.CurrentOverallStatusEventID, o.CurrentMaterialStatusEventID,
    o.CurrentLaborStatusEventID,
    o.CreatedDate, o.CreatedBy, o.LastEdited, o.EditedBy, o.IsDeleted
FROM dbo.OB_Order o
JOIN dbo.Jobs j      ON j.JobId = o.JobID
JOIN dbo.Companies c ON c.CompanyID = j.LocationId
JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
WHERE pca.AccountNumber = 10748
  AND (
        (o.CreatedDate        >= @start AND o.CreatedDate        < @end)
     OR (o.LastEdited         >= @start AND o.LastEdited         < @end)
     OR (o.CrewStartDate      >= @start AND o.CrewStartDate      < @end)
     OR (o.LaborCompletedDate >= @start AND o.LaborCompletedDate < @end)
  );

-- Size check first (run alone):
-- SELECT COUNT(*) FROM dbo.OB_Order o
-- JOIN dbo.Jobs j ON j.JobId = o.JobID
-- JOIN dbo.Companies c ON c.CompanyID = j.LocationId
-- JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
-- WHERE pca.AccountNumber = 10748;
