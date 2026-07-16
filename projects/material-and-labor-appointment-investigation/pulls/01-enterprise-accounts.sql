-- =============================================================
-- 01: Enterprise account universe (the scoping spine).
--
-- "Enterprise" here = the TOP-N active parent accounts by MRR
-- (default 100). Billing is parent-account level
-- (dbo.vwPCAMRRBillingSummary = one row per parent account;
-- lastBillAmount ~ current monthly MRR). Multi-location accounts
-- share one bill, so we rank parent accounts and expand to the
-- child CompanyIDs those locations use.
--
-- Block (a) is context (the MRR-band shape of the whole book);
-- block (b) is the top-N enterprise list the other pulls reuse via
-- the inlined `ent` CTE (TOP (@TopN) ... ORDER BY MRR DESC).
--
-- Reference-only T-SQL (SQL Server dialect). Aggregate/bounded.
-- =============================================================
DECLARE @TopN int = 100;   -- enterprise = top-N active parent accounts by MRR

-- (a) MRR-band histogram of ACTIVE accounts — book-shape context.
--     (As of the 2026-07-16 pull: top 100 ~ the $10k+/mo band.)
SELECT
    CASE
      WHEN m.lastBillAmount >= 20000 THEN '6: $20k+'
      WHEN m.lastBillAmount >= 10000 THEN '5: $10k-20k'
      WHEN m.lastBillAmount >=  7500 THEN '4: $7.5k-10k'
      WHEN m.lastBillAmount >=  5000 THEN '3: $5k-7.5k'
      WHEN m.lastBillAmount >=  2500 THEN '2: $2.5k-5k'
      ELSE                                '1: <$2.5k'
    END                                 AS mrr_band,
    COUNT(*)                            AS accounts,
    SUM(m.lastBillAmount)               AS mrr_sum,
    AVG(CAST(m.maxUsers AS float))      AS avg_seats
FROM dbo.vwPCAMRRBillingSummary m
WHERE m.CurrentStatus = 'Active'
GROUP BY
    CASE
      WHEN m.lastBillAmount >= 20000 THEN '6: $20k+'
      WHEN m.lastBillAmount >= 10000 THEN '5: $10k-20k'
      WHEN m.lastBillAmount >=  7500 THEN '4: $7.5k-10k'
      WHEN m.lastBillAmount >=  5000 THEN '3: $5k-7.5k'
      WHEN m.lastBillAmount >=  2500 THEN '2: $2.5k-5k'
      ELSE                                '1: <$2.5k'
    END
ORDER BY mrr_band;

-- (b) Enterprise list = TOP @TopN active parent accounts by MRR.
--     This is exactly the `ent` scope used in pulls 02-06. Run it to
--     get the account names + the implied MRR floor of the top-N cut.
-- SELECT TOP (@TopN)
--     m.ParentCompanyAccountID,
--     m.AccountNumber,
--     m.lastBillAmount                                  AS MRR,
--     m.maxUsers                                        AS Seats,
--     m.CustomerStartDate,
--     DATEDIFF(MONTH, m.CustomerStartDate, GETDATE())   AS TenureMonths
-- FROM dbo.vwPCAMRRBillingSummary m
-- WHERE m.CurrentStatus = 'Active'
-- ORDER BY m.lastBillAmount DESC;

-- Implied MRR floor of the top-N cut (what the smallest enterprise account bills):
-- SELECT MIN(MRR) AS topN_mrr_floor FROM (
--   SELECT TOP (@TopN) m.lastBillAmount AS MRR
--   FROM dbo.vwPCAMRRBillingSummary m
--   WHERE m.CurrentStatus='Active' ORDER BY m.lastBillAmount DESC) z;
