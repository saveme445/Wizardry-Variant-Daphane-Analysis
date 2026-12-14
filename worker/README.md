# Free text report receiver (not deployed)

The website works without a receiver. Until report-config.js is populated, Report downloads JSON and explicitly says it was not uploaded.

Use Cloudflare Workers Free + D1 Free only. Do not enable paid plans, Workers AI, R2, paid services or GitHub synchronization. No GPT/API key. Create a D1 database, apply schema.sql, bind it as DB. Deploy index.js as an ES module Worker with ALLOWED_ORIGIN=https://saveme445.github.io and a native Rate Limiting binding named REPORT_LIMITER (e.g. 3 requests per 60 seconds per IP per location). Verify that the binding is available on the Free plan before deployment; otherwise do not enable the endpoint. No runtime secrets are placed on the static website. Disable request-body logging. The API fails closed if required bindings are absent. Do not turn on a paid plan to bypass quota.

Route: POST /api/reports. OPTIONS supports browser CORS. The receiver is append-only and has no public GET/update/delete API. An individual retry ID is idempotent. Reports are cumulative snapshots of a local workspace, not additive events: when producing aggregate statistics use only the latest accepted snapshot per session_id. Data is unverified player-submitted text/numbers. CORS and per-IP limiting reduce abuse but do not authenticate callers; review data and configure additional free abuse protection before public launch. No images, recordings, OCR raw text, account credentials or IP addresses are stored by application code. Browser-provided map names and item names are untrusted text. Review/clear old records in the private D1 dashboard; do not expose D1 credentials to players.

Before setting DAPHNE_REPORT_URL to the deployed HTTPS endpoint:
- Verify invalid JSON, oversized payload, invalid origin, missing binding, repeated UUID and rate-limit responses.
- Verify free-tier usage and quota failure; no automatic paid upgrade.
- Verify real browser POST and error handling on the Pages origin.
- Verify OCR accuracy, session save/clear, recording and local history in actual game capture.
- Export historical GitHub diagnostic records only if necessary; don't send any new player data there. Existing public Issue #1 comments are not deleted by this change.
