# uservoice — the UserVoice snapshot source project

Org-wide UserVoice corpus, loaded from a manual admin export (UserVoice has no API/MCP for us —
this is the **snapshot connector** pattern, see context/AGENT-CONTRACT.md). Doctrine pointer:
read `context/AGENT-CONTRACT.md` before working here.

**Grain:** the raw export is one row per idea × feedback-record (19,343 rows, 2026-07-16
snapshot). Derived tables: `uv__ideas` (4,638 unique ideas — votes, labels, status) and
`uv__feedback` (4,508 captured feedback verbatims with user/account names).

**Scrub policy (owner-locked 2026-07-16):** all email-address columns and Account Revenue are
dropped at intake. Names + account names carry identity; revenue comes from the source DB
(`vwPCAMRRBillingSummary`), never from UserVoice.

**Refresh ritual:** new export lands in Downloads → `node tools/load-uservoice.mjs <export.csv>`
→ new dated snapshot under `connectors/uservoice/`, `uv-*.csv` rebuilt → register the new
connectors[] entry (mark the old one `trust.stale`), bump the dataset grain notes → run
"Sync project" in the app. A votes-delta between snapshots (idea velocity) is a valuable
derived artifact — build it when a second snapshot exists.

**Serving other projects:** PM projects take DERIVED SLICES (filter `uv__ideas`/`uv__feedback`
by Labels/Category/keyword, write a small CSV into that project's `analysis-outputs/` with
provenance naming this snapshot date). Never copy the full corpus into another project.
