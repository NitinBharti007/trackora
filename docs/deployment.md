# Trackora deployment and staging plan

- Local: Docker PostgreSQL 16.
- Preview: Vercel Preview and one isolated shared staging PostgreSQL database.
- Production: separate Vercel production environment and separate Supabase production database.
- Preview credentials must never target production.
- Apply schema migrations to staging serially; only one schema-changing PR at a time.
- Back up and test restoring staging before migrations.
- Do not enable automatic production migrations or deploy without explicit authorization.
- Verify Payload 4 beta, Next.js 16, Node runtime, PostgreSQL pooling, Payload admin routes, and authentication in a real staging preview.
- Store thumbnails in private storage with signed access; never upload full MP4s.
