# Public reporting — proposed deployment contract (not active)

Goal: a player opts in and submits only allowed structured data. No GitHub account, PAT, repo write permission, or service-role secret in browser. Keep GitHub Pages URL unchanged. Existing GitHub issue comment relay remains a private developer option; manual issue reporting remains usable until public intake is deployed.

Recommended free-tier deployment: Supabase Edge Function + PostgreSQL (alternatively Cloudflare Worker + database). Connect a dedicated project, confirm free plan and limits. No paid tier or billing activation without explicit approval.

- POST diagnostics endpoint: accept only a schema-versioned batch of allowlisted numeric/status events with bounded batch size, body bytes, timestamp, UUID idempotency keys. Reject unknown fields, raw OCR, images, account names, arbitrary free text, credentials. Separate player consent and deletion/retention policy.
- Use anonymous/session authentication or anti-bot challenge, server-side per-session and global rate limits, and total quota/retention caps. CORS is not authentication. Test unauthorized writes and replay/idempotency.
- Private database with RLS, no direct public read/update/delete of raw diagnostic rows. The intake service can append validated records only. Developer reads via authenticated console/connector; public statistics are separate read-only aggregates. Never make server secrets public. 
- In the future add separate validated loot endpoint: pseudonymous session/run/chest event ID, map/floor, game version, item ID/name and quantity, observation completeness, capture provenance and recognition version. Exclude offline replay and unvalidated OCR from public stats, deduplicate corrections and retry batches. Do not collect until chest acceptance gate.
- Browser recording is strictly local and opt-in. No video is sent to public intake. Public player log uploads must not include private recording metadata, filenames or OCR raw text.
- Before enabling public endpoint: validate input, spoof/spam resistance, denied UPDATE/DELETE, idempotency, quotas, failure/retry, consent, privacy notice. No deployment or public ingestion currently active.
