# Trackora Architecture

## Product scope
Trackora is a tracking-only platform. It stores metadata, content lifecycle state, intended publish dates, platform-specific publishing status, optional notes, and published URLs. It does **not** upload, store, host, or automatically publish media in the MVP.

## Architecture
A modular monolith with Next.js App Router and strict TypeScript. Payload CMS provides the application data layer backed by PostgreSQL. UI uses Tailwind CSS and shadcn/ui. Features should own their contracts, validation, data access, and UI. Cross-feature access goes through explicit public interfaces.

## Modules
- Identity and workspaces: authentication, membership, and tenant boundaries.
- Channels: creator brands/channels and enabled publishing platforms.
- Content: content records, production lifecycle, target schedule, notes.
- Publications: one record per content item and platform, with independent status and published URL.
- Dashboard and reports: read models derived from content and publication records.
- Settings: workspace and user preferences.

## Initial data model
- Workspace: id, name, createdAt.
- Membership: workspaceId, userId, role.
- Channel: id, workspaceId, name, slug, enabledPlatforms.
- Content: id, workspaceId, channelId, title, productionStatus, createdAt, plannedAt?, notes?.
- Publication: id, workspaceId, contentId, platform, status, scheduledAt?, publishedAt?, publishedUrl?, errorNote?.

Platform is youtube | instagram | facebook. Publication status is pending | scheduled | published | failed | skipped. A platform not enabled for the channel is shown as **not enabled** in the UI rather than creating a publication record. Exact status transitions and validation will be defined before implementation.

## Security and quality
- Enforce workspace scoping in every server-side query; never rely on UI filters for authorization.
- Validate inputs at module boundaries; use server-side authorization for writes.
- Do not commit credentials or production environment files.
- Use feature branches and PRs; require lint, typecheck, tests, and build before merging.
- Use database migrations and documented rollback plans.

## UI reference
32 Google Stitch screens are design references, not 32 independent implementations. Build shared navigation, typography, form fields, tables, dialogs, and status components.
