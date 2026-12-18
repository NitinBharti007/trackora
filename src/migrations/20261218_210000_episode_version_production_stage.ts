import { sql, type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "_episodes_v"
    ADD COLUMN IF NOT EXISTS "version_production_stage"
    varchar DEFAULT 'idea' NOT NULL;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "_episodes_v"
    DROP COLUMN IF EXISTS "version_production_stage";
  `)
}
