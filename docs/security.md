# Trackora V1 security baseline

Trackora is single-owner in V1. Set `TRACKORA_OWNER_EMAIL` (server-only) to the email of the existing Payload administrator before deploying. If unset, owner authorization denies all collection access.

The Users collection must not allow unauthenticated account creation. Existing owner login is retained; user creation is owner-only. Provision the very first administrator through a controlled, local, explicitly reviewed bootstrap procedure with a disposable database; never open public registration.

Owner authorization must be enforced in Payload collection access controls and server routes. Watcher credentials are separate and will be designed in a later phase. Never expose `DATABASE_URI`, `PAYLOAD_SECRET`, or storage service credentials in the browser or watcher.

Before deploying, test login/logout, unauthorized REST and Local API requests, first-user provisioning, and session expiry. Do not treat passing unit tests as proof of production security.
