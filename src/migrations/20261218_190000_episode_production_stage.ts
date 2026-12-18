import { sql, type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

/** Existing episodes start at idea because earlier production steps are unknown. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "episodes" ADD COLUMN IF NOT EXISTS "production_stage" varchar DEFAULT 'idea' NOT NULL;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "episodes" DROP COLUMN IF EXISTS "production_stage";
  `)
}
