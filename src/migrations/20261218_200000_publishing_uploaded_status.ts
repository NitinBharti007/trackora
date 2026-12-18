import { sql, type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TYPE "public"."enum_publishing_records_status" ADD VALUE IF NOT EXISTS 'uploaded';
    ALTER TYPE "public"."enum__publishing_records_v_version_status" ADD VALUE IF NOT EXISTS 'uploaded';
  `)
}

/** PostgreSQL enum values cannot be safely removed in-place. */
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DO $$ BEGIN
      IF EXISTS (SELECT 1 FROM "publishing_records" WHERE "status" = 'uploaded') OR
         EXISTS (SELECT 1 FROM "_publishing_records_v" WHERE "version_status" = 'uploaded') THEN
        RAISE EXCEPTION 'Cannot roll back: uploaded publishing statuses exist';
      END IF;
    END $$;
  `)
}
