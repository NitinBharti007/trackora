# Phase 2 Step 4 — Authentication and offline queue foundations

This PR adds reusable building blocks, **not an enabled network connection**.

- HMAC-SHA256 signs canonical device ID, timestamp, nonce, and exact request body using a device-specific secret.
- Verification checks signatures with constant-time comparison and rejects timestamps outside a five-minute window.
- `NonceGuard` prevents repeated nonces **only inside one running process**. This is not sufficient for production deployments or multiple server instances. Production authentication must check device registration and active/revoked status in PostgreSQL and use an atomic database-backed nonce/idempotency store.
- `WatcherQueue` persists metadata-only events to a local JSON file, deduplicates event IDs, supports acknowledgment and exponential retry backoff. Use one writer per file; do not enqueue secrets or media bytes. Local filesystem durability is best-effort, not a transactional database.
- No API route, device secret provisioning, background polling, or live sync is enabled by this PR. Never send credentials over HTTP; require HTTPS outside localhost.
- Do not commit real device secrets or local queue files. No MP4 uploads or publishing status changes.

Next integration: provision device secrets securely, add a validated authenticated API endpoint with PostgreSQL-backed replay protection and idempotent writes, then wire queue delivery with bounded retries and tests.
