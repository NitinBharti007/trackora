import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "watcher_events"
      ADD COLUMN "reconciliation_status" varchar DEFAULT 'pending' NOT NULL,
      ADD COLUMN "reconciled_at" timestamp(3) with time zone,
      ADD COLUMN "reconciliation_error" varchar;
    CREATE INDEX "watcher_events_reconciliation_status_idx"
      ON "watcher_events" USING btree ("reconciliation_status");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP INDEX IF EXISTS "watcher_events_reconciliation_status_idx";
    ALTER TABLE "watcher_events"
      DROP COLUMN "reconciliation_error",
      DROP COLUMN "reconciled_at",
      DROP COLUMN "reconciliation_status";
  `)
}
