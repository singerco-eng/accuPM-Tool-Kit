# Session log — uservoice

## 2026-07-16 — Project created; first snapshot loaded
- Scaffolded the source project per the snapshot-connector pattern (AGENT-CONTRACT).
- Loaded 2026-07-16 admin export via tools/load-uservoice.mjs: 19,343 rows → 4,638 ideas,
  4,508 feedback records; 4 email columns + Account Revenue scrubbed at intake.
- Registered snapshot in connectors[] (60d freshness) and both derived datasets.
