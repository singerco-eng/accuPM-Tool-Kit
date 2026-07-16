-- 05: Workflow status history with REAL timestamps.
-- This replaces the CSV's StatusAppliedDate/StatusEndedDate columns, which
-- were blank on most rows. WF_JobStatuses.CreatedDate is always populated.
-- Join StatusId -> WF_Statuses (pull 01e) locally for names/milestones.
--
-- Window logic: any status row that was OPEN at any point during the window
-- (started before the end, and either still open or ended after the start).

DECLARE @start datetime2 = '2026-05-25';
DECLARE @end   datetime2 = '2026-07-08';

SELECT
    s.JobStatusId, s.JobId, j.LocationId,
    s.StatusId, s.CreatedDate, s.CreatedBy, s.EndDate
FROM dbo.WF_JobStatuses s
JOIN dbo.Jobs j      ON j.JobId = s.JobId
JOIN dbo.Companies c ON c.CompanyID = j.LocationId
JOIN dbo.ParentCompanyAccounts pca ON pca.ParentCompanyAccountID = c.ParentCompanyAccountID
WHERE pca.AccountNumber = 10748
  AND s.CreatedDate < @end
  AND (s.EndDate IS NULL OR s.EndDate >= @start);
