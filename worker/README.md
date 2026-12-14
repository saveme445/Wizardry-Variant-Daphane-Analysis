# Free text report receiver (not deployed)

The website works independently. Until report-config.js contains a verified endpoint, consented reports are queued locally and explicitly marked not sent. The user's current working history is still empty on every visit. Pending reports are bounded (20 capture sessions, 7-day expiry checked on later page activity), are retried only after consented live capture starts, and can be removed by opting out. No offline-video data or loaded history is reported. The consent checkbox is off until chosen.

Use Cloudflare Workers Free + D1 Free only. Do not enable paid plans, Workers AI, R2, paid services or GitHub synchronization. Create a D1 database, apply schema.sql, bind as DB. Deploy index.js as an ES module Worker with ALLOWED_ORIGIN=https://saveme445.github.io and a native Rate Limiting binding REPORT_LIMITER (suggest 20 requests per 60 seconds per IP per location, allowing 10-second clients and retries while shared IPs may be throttled). Verify binding availability in the Free account first; otherwise keep endpoint disabled. Disable request-body logging. The API fails closed without bindings. No secret on the public static website. Do not enable billing to bypass quota.

POST /api/reports accepts JSON serialized as text/plain (no CORS preflight for unload beacon) or application/json, validates a strict schema, requires origin and a rate limiter. OPTIONS supports CORS. No public GET/update/delete. Each live capture has a fresh random session ID; the database holds only its highest revision, so retries and out-of-order requests cannot double count or overwrite newer results. Different capture sessions can be aggregated independently. Browser consent and data are unverified; CORS is not authentication; client-controlled IDs are not proof of identity. Do not expose D1 credentials or treat these data as authoritative. No video, screenshots, raw OCR, credentials, or IP addresses are stored by application code. Item and map text are untrusted. Review private D1 data and free abuse controls before enabling the endpoint.

Reporting stages the initial capture and changed results locally, flushes at the selected 10, 60, or 180-second interval (180 default), sends on stop, and attempts sendBeacon or keepalive on visibilitychange/pagehide. Unconfirmed exit submissions stay pending; an abrupt process kill, browser storage denial, quota exhaustion or no future consented session can still lose/delay reports. Withdrawal clears pending snapshots and prevents further sends; already transmitted data cannot be recalled.

Browser: desktop Edge and Chrome support a native directory picker when permitted; other browsers use standard downloads. Live capture requires getDisplayMedia and a verified window surface. If unavailable, use supported desktop browser or local video replay. Browser-specific actual game capture must be tested.

Before enabling:
- Create and bind D1 on Free, apply schema; configure rate limiter; verify quotas and no paid upgrade.
- Test correct/invalid origin, malformed JSON, text/plain, oversized payload, invalid schema, retry and out-of-order revisions; confirm no public reads.
- Test actual Edge/Chrome/Firefox/Safari capture capability, recording permission, download fallback, OCR and local archive isolation; test browser close and pending retry.
- Set DAPHNE_REPORT_URL to actual deployed HTTPS /api/reports URL only after validation.
- Existing public Issue #1 comments and legacy local logs are not deleted by this change.

Chest origin is reserved as `origin: unknown` in local exports; trap-confirmed is not evidence of a map-native or battle-spawned chest. Do not classify origin until validated game footage and event sequences are available. OCR uses both passes at >=80 confidence and exact parsed name/quantity agreement; known bitmap templates retain stricter matching thresholds. Confidence is not measured accuracy.
