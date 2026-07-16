-- =============================================================
-- 00: DIAGNOSTIC — which calendar system is authoritative here?
--
-- Pull 03 returned no rows. AccuLynx has TWO calendar systems:
--   NEW    dbo.CalEvents        (EventID; date in CalEventDateTimes.Start; EventType)
--   LEGACY dbo.CalendarEvents   (CalendarEventID; DateFrom/DateTo; IsProductionEvent,
--                                IsInitialAppointment, GoogleEventID, Type)
-- Both reference dbo.Calendars(CalendarID -> OwnerID). Order events
-- (OB_Order.SupplierEventID / CrewEventID) live in ONE of them.
--
-- This single row tells us where to point pulls 02-06:
--   * enterprise June volume in each system
--   * whether the Calendars join survives in each system
--   * where the order event ids resolve (new vs legacy)
--   * whether legacy IsProductionEvent is populated (the clean isolator)
--
-- Aggregate-only, one output row. Reference / one-off.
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
sup AS ( SELECT SupplierEventID AS EID FROM dbo.OB_Order WHERE IsDeleted = 0 AND SupplierEventID IS NOT NULL ),
crw AS ( SELECT CrewEventID     AS EID FROM dbo.OB_Order WHERE IsDeleted = 0 AND CrewEventID     IS NOT NULL )
SELECT
    (SELECT COUNT(*) FROM ent) AS ent_companies,

    -- NEW system (CalEvents), enterprise, June
    (SELECT COUNT(*) FROM dbo.CalEvents ce
       JOIN ent ON ent.CompanyID = ce.CompanyID
       JOIN dbo.CalEventDateTimes dt ON dt.EventID = ce.EventID
       WHERE ce.Deleted = 0 AND dt.[Start] >= @s AND dt.[Start] < @e)                      AS new_june,
    (SELECT COUNT(*) FROM dbo.CalEvents ce
       JOIN ent ON ent.CompanyID = ce.CompanyID
       JOIN dbo.CalEventDateTimes dt ON dt.EventID = ce.EventID
       JOIN dbo.Calendars ca ON ca.CalendarID = ce.CalendarID
       WHERE ce.Deleted = 0 AND dt.[Start] >= @s AND dt.[Start] < @e)                      AS new_june_joincal,

    -- LEGACY system (CalendarEvents), enterprise, June
    (SELECT COUNT(*) FROM dbo.CalendarEvents le
       JOIN ent ON ent.CompanyID = le.CompanyID
       WHERE (le.IsDeleted IS NULL OR le.IsDeleted = 0) AND le.DateFrom >= @s AND le.DateFrom < @e) AS legacy_june,
    (SELECT COUNT(*) FROM dbo.CalendarEvents le
       JOIN ent ON ent.CompanyID = le.CompanyID
       WHERE (le.IsDeleted IS NULL OR le.IsDeleted = 0) AND le.DateFrom >= @s AND le.DateFrom < @e
         AND le.IsProductionEvent = 1)                                                     AS legacy_production_june,
    (SELECT COUNT(*) FROM dbo.CalendarEvents le
       JOIN ent ON ent.CompanyID = le.CompanyID
       JOIN dbo.Calendars ca ON ca.CalendarID = le.CalendarID
       WHERE (le.IsDeleted IS NULL OR le.IsDeleted = 0) AND le.DateFrom >= @s AND le.DateFrom < @e) AS legacy_june_joincal,

    -- Where do the ORDER event ids resolve?
    (SELECT COUNT(*) FROM sup JOIN dbo.CalEvents      ce ON ce.EventID          = sup.EID) AS supplier_in_new,
    (SELECT COUNT(*) FROM sup JOIN dbo.CalendarEvents le ON le.CalendarEventID   = sup.EID) AS supplier_in_legacy,
    (SELECT COUNT(*) FROM crw JOIN dbo.CalEvents      ce ON ce.EventID          = crw.EID) AS crew_in_new,
    (SELECT COUNT(*) FROM crw JOIN dbo.CalendarEvents le ON le.CalendarEventID   = crw.EID) AS crew_in_legacy;
