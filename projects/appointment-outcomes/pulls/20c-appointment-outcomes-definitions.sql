-- ============================================================
-- 20c — APPOINTMENT OUTCOMES: the outcome DEFINITIONS (custom vs standard)
-- Answers Q3 at the definition grain and VALIDATES the classification used
-- in 20a/20b. Run block 1 first: it should show the three shipped outcomes
-- (Completed / Rescheduled / Cancelled) as CompanyId IS NULL (global). If the
-- product instead SEEDS per-company copies, they'll appear here with a
-- CompanyId but the shipped names — the CASE in 20a/20b already handles both.
--
-- See 20a header for the full data model.
-- ============================================================


-- 1. THE GLOBAL / STANDARD OUTCOMES (should be the shipped set).
--    Eyeball this to confirm what "standard" actually is.
SELECT OutcomeId, Name, Deleted, CreatedDate
FROM dbo.CalOutcomes
WHERE CompanyId IS NULL
ORDER BY Name;


-- 2. DEFINITIONS SUMMARY — custom vs standard counts + how many companies
--    have authored a custom outcome (configuration-level adoption).
SELECT
    SUM(CASE WHEN CompanyId IS NULL THEN 1 ELSE 0 END)      AS standard_defs_global,
    SUM(CASE WHEN CompanyId IS NOT NULL THEN 1 ELSE 0 END)  AS custom_defs_total,
    SUM(CASE WHEN CompanyId IS NOT NULL AND Deleted = 0 THEN 1 ELSE 0 END)
                                                            AS custom_defs_active,
    COUNT(DISTINCT CASE WHEN CompanyId IS NOT NULL THEN CompanyId END)
                                                            AS companies_with_custom_defs
FROM dbo.CalOutcomes;


-- 3. EVERY DISTINCT OUTCOME + how much it is actually used, ranked.
--    Names normalized (trim/upper) so "Completed" vs "completed " collapse.
--    kind: 'standard' if global def or a shipped name, else 'custom'.
SELECT
    UPPER(LTRIM(RTRIM(o.Name)))                    AS outcome_name,
    CASE WHEN o.CompanyId IS NULL
          OR o.Name IN ('Completed','Rescheduled','Cancelled')
         THEN 'standard' ELSE 'custom' END         AS kind,
    COUNT(DISTINCT o.OutcomeId)                    AS def_rows,      -- >1 => seeded per company
    COUNT(DISTINCT o.CompanyId)                    AS companies_defining,
    COUNT(eo.CalEventOutcomeId)                    AS uses,
    COUNT(DISTINCT ev.CompanyID)                   AS companies_using
FROM dbo.CalOutcomes o
LEFT JOIN dbo.CalEventOutcomes eo ON eo.OutcomeId = o.OutcomeId
                                 AND eo.CreatedDate >= '2026-03-01'
LEFT JOIN dbo.CalEvents        ev ON ev.EventID   = eo.EventId
GROUP BY
    UPPER(LTRIM(RTRIM(o.Name))),
    CASE WHEN o.CompanyId IS NULL
          OR o.Name IN ('Completed','Rescheduled','Cancelled')
         THEN 'standard' ELSE 'custom' END
ORDER BY uses DESC;
