import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE "watcher_nonces" (
      "id" serial PRIMARY KEY NOT NULL,
      "key" varchar NOT NULL,
      "expires_at" timestamp(3) with time zone NOT NULL,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    CREATE UNIQUE INDEX "watcher_nonces_key_idx" ON "watcher_nonces" USING btree ("key");
    CREATE INDEX "watcher_nonces_expires_at_idx" ON "watcher_nonces" USING btree ("expires_at");
    CREATE INDEX "watcher_nonces_updated_at_idx" ON "watcher_nonces" USING btree ("updated_at");
    CREATE INDEX "watcher_nonces_created_at_idx" ON "watcher_nonces" USING btree ("created_at");
    ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "watcher_nonces_id" integer;
    ALTER TABLE "payload_locked_documents_rels"
      ADD CONSTRAINT "payload_locked_documents_rels_watcher_nonces_fk"
      FOREIGN KEY ("watcher_nonces_id") REFERENCES "public"."watcher_nonces"("id")
      ON DELETE cascade ON UPDATE no action;
    CREATE INDEX "payload_locked_documents_rels_watcher_nonces_id_idx"
      ON "payload_locked_documents_rels" USING btree ("watcher_nonces_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_watcher_nonces_fk";
    DROP INDEX "payload_locked_documents_rels_watcher_nonces_id_idx";
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "watcher_nonces_id";
    DROP TABLE "watcher_nonces";
  `)
}
