-- 03: Order status timeline (WOD/AWC-style transitions live here).
-- Join StatusID -> PC_OrderStatuses (pull 01d) locally to get names.
-- Comment column excluded on purpose (nvarchar 4000, can be chatty);
-- add it back if we decide we need the text.

DECLARE @start datetime = '2026-05-25';
DECLARE @end   datetime = '2026-07-08';

SELECT
    e.OrderStatusEventID, e.OrderID, e.StatusID,
    e.CreatedDate, e.CreatedBy, e.CustomDate
FROM dbo.OB_OrderStatusEvent e
JOIN dbo.OB_Order o  ON o.OrderID = e.OrderID
JOIN dbo.Jobs j      ON j.JobId = o.JobID
JOIN dbo.Companies c ON c.CompanyID = j.LocationId
JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
WHERE pca.AccountNumber = 10748
  AND e.CreatedDate >= @start AND e.CreatedDate < @end;
