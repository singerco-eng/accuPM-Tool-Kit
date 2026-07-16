-- 01: Static lookups. Tiny tables, no date window needed.
-- Redash returns one result set per query, so run each SELECT below as its
-- own Redash query and export: 01a-crews.csv, 01b-crew-trades.csv,
-- 01c-trades.csv, 01d-order-statuses.csv, 01e-wf-statuses.csv

-- ---- 01a: crews (scoped to Stone Grove locations) ----
-- NOTE: Mobile Crew App-linked crews have CompanyID = NULL and hang off
-- their subcontractor record instead, so location scoping must go through
-- COALESCE(crew.CompanyID, subcontractor.CompanyID).
SELECT cr.CrewID, cr.CompanyID, cr.Name, cr.BossName, cr.Status,
       cr.SubcontractorID, sub.CompanyID AS SubcontractorCompanyID,
       sub.CompanyName AS SubcontractorName,
       cr.Created, cr.Deleted
FROM dbo.CAT_Crews cr
LEFT JOIN dbo.CAT_Subcontractors sub ON sub.SubcontractorID = cr.SubcontractorID
JOIN dbo.Companies c  ON c.CompanyID = COALESCE(cr.CompanyID, sub.CompanyID)
JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
WHERE pca.AccountNumber = 10748;

-- ---- 01b: crew -> trade mapping ----
SELECT ct.CrewID, ct.TradeID
FROM dbo.CAT_CrewTrades ct
JOIN dbo.CAT_Crews cr ON cr.CrewID = ct.CrewID
LEFT JOIN dbo.CAT_Subcontractors sub ON sub.SubcontractorID = cr.SubcontractorID
JOIN dbo.Companies c  ON c.CompanyID = COALESCE(cr.CompanyID, sub.CompanyID)
JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
WHERE pca.AccountNumber = 10748;

-- ---- 01c: trade names (per-company: trades are customizable per resource
-- library, so scope to Stone Grove's libraries; do NOT pull unscoped) ----
SELECT t.TradeID, t.Type, t.TradeFlexID,
       rl.ResourceLibraryID, rl.CompanyID, rl.IsActive AS LibraryIsActive
FROM dbo.IN_Trades t
JOIN dbo.IN_ResourceLibraries rl ON rl.ResourceLibraryID = t.ResourceLibraryID
JOIN dbo.Companies c ON c.CompanyID = rl.CompanyID
JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
WHERE pca.AccountNumber = 10748;

-- ---- 01d: order status names (global lookup) ----
SELECT OrderStatusID, OrderStatusName, OrderStatusTypeID, Label, SortValue
FROM dbo.PC_OrderStatuses;

-- ---- 01e: workflow status definitions per Stone Grove location ----
SELECT ws.WorkflowStatusId, ws.CompanyId, ws.MilestoneId, ws.Name,
       ws.Sequence, ws.IsDeleted
FROM dbo.WF_Statuses ws
JOIN dbo.Companies c ON c.CompanyID = ws.CompanyId
JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
WHERE pca.AccountNumber = 10748;
