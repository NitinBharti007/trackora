# Phase 2 Step 4B — Authenticated heartbeat

This PR introduces an authenticated heartbeat API, but **does not enable automatic video sync or queue delivery**.

## Setup (local development)

1. Create an owner-managed Watcher Device in Payload with a stable `deviceId` (8–100 allowed characters) and set its status to `active`.
2. Generate a random secret in PowerShell: `$secret = node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
3. Set the server environment variable `WATCHER_DEVICE_SECRETS` to a JSON object mapping the device ID to the secret. Example format: `{"windows-pc-01":"<64-character-secret>"}`. Keep this in untracked local environment configuration, never commit it.
4. Set the client process variable `WATCHER_DEVICE_SECRET` to the same secret.
5. **Database prerequisite:** `watcher-nonces` is a new Payload collection, requiring a schema migration applied to the **existing** PostgreSQL database before using the endpoint. This project has `push: false`; do not assume the table is created automatically. Follow the repository's established migration workflow and back up the database first.
6. Start the Next.js server and run `pnpm watcher:heartbeat -- http://localhost:3000 windows-pc-01`.

## Security properties and limits

- HMAC-SHA256 signs the exact body, device ID, timestamp and nonce.
- Timestamp skew is capped at five minutes. Nonce keys are stored in PostgreSQL with a unique constraint to prevent concurrent replay across server processes.
- Revoked/inactive devices are rejected. Credentials are read from server environment, not stored in Payload or responses.
- Use HTTPS outside localhost. A reverse proxy should impose request size and rate limits.
- Failed heartbeat updates consume a nonce; a retry must generate a new nonce.
- The nonce table needs periodic cleanup of expired entries; do **not** remove unexpired keys.
- **No automatic queue sender, secret provisioning UI, migration file or video metadata sync is included yet.** This PR must not be merged until the schema migration and integration test are verified.
