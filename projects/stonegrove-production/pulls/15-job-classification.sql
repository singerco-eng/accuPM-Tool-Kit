-- 15: Job classification — Category (Residential/Commercial) + Work Type (Insurance/Retail).
-- MISSED in the original pull pack (not the user's fault — it wasn't in the README set).
-- Clean lookup + bridge structure; small tables, no date window needed (job attributes, not events).
-- Many-to-many: a job can have MULTIPLE categories and work types. Lookups are per-company custom
-- (CompanyID) OR global (IsGlobal=1) — scope with (IsGlobal OR tenant), like the Milestones lookup.
-- Run each query separately; export to the filename noted above it. No DECLARE needed.

-- ============================================================
-- Q1 -> 15a-categories.csv   (lookup, tiny) — CategoryID -> Name (Residential/Commercial/...)
-- ============================================================
SELECT jc.CategoryID, jc.Name, jc.IsGlobal, jc.CompanyID
FROM dbo.JobCategories jc
LEFT JOIN dbo.Companies c ON c.CompanyID = jc.CompanyID
LEFT JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
WHERE jc.IsGlobal = 1 OR pca.AccountNumber = 10748;

-- ============================================================
-- Q2 -> 15b-worktypes.csv   (lookup, tiny) — WorkTypeID -> Name (Insurance/Retail/...)
-- ============================================================
SELECT wt.WorkTypeID, wt.Name, wt.IsGlobal, wt.CompanyID
FROM dbo.WorkTypes wt
LEFT JOIN dbo.Companies c ON c.CompanyID = wt.CompanyID
LEFT JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
WHERE wt.IsGlobal = 1 OR pca.AccountNumber = 10748;

-- ============================================================
-- Q3 -> 15c-job-categories.csv   (bridge) — JobID -> CategoryID (join Q1 for names)
-- ============================================================
SELECT jjc.JobID, jjc.CategoryID, j.LocationId
FROM dbo.JobJobCategories jjc
JOIN dbo.Jobs j      ON j.JobId = jjc.JobID
JOIN dbo.Companies c ON c.CompanyID = j.LocationId
JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
WHERE pca.AccountNumber = 10748;
-- size-check (run alone): SELECT COUNT(*) FROM dbo.JobJobCategories jjc JOIN dbo.Jobs j ON j.JobId=jjc.JobID
--   JOIN dbo.Companies c ON c.CompanyID=j.LocationId JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID=c.ParentCompanyAccountID
--   WHERE pca.AccountNumber=10748;

-- ============================================================
-- Q4 -> 15d-job-worktypes.csv   (bridge) — JobID -> WorkTypeID (join Q2 for names)
-- ============================================================
SELECT jwt.JobID, jwt.WorkTypeID, j.LocationId
FROM dbo.JobWorkTypes jwt
JOIN dbo.Jobs j      ON j.JobId = jwt.JobID
JOIN dbo.Companies c ON c.CompanyID = j.LocationId
JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
WHERE pca.AccountNumber = 10748;
-- size-check (run alone): SELECT COUNT(*) FROM dbo.JobWorkTypes jwt JOIN dbo.Jobs j ON j.JobId=jwt.JobID
--   JOIN dbo.Companies c ON c.CompanyID=j.LocationId JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID=c.ParentCompanyAccountID
--   WHERE pca.AccountNumber=10748;
