# Payload 4 beta migration safety checklist

Trackora's Payload 4 upgrade is experimental. Do not run it against the existing local PostgreSQL volume until a backup and a tested migration path are available.

## Current branches

- `chore/project-foundation`: working Payload 3 baseline.
- `chore/payload-4-beta`: isolated Payload 4 beta integration; draft PR #2.

## Back up the local database (PowerShell)

From the machine running Docker Desktop, while the `trackora-postgres` container is running:

```powershell
New-Item -ItemType Directory -Force .\backups | Out-Null
docker exec trackora-postgres pg_dump -U postgres -d trackora -Fc -f /tmp/trackora-before-payload4.dump
docker cp trackora-postgres:/tmp/trackora-before-payload4.dump .\backups\trackora-before-payload4.dump
Get-Item .\backups\trackora-before-payload4.dump
```

Keep backup files out of Git. Verify restore on a **separate** database/container before using the upgrade branch.

## Required gates before merging

1. Resolve dependency and framework compatibility; pass lint, typecheck, tests and build.
2. Review official Payload 3-to-4 migration instructions for the exact installed versions.
3. Test migration and rollback using a disposable PostgreSQL database restored from backup.
4. Verify first-user login, admin forms and application pages locally.
5. Only then merge PR #2 and switch the primary development branch.

Never drop the original database or reuse the production secret in CI.
