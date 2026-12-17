import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE "watcher_events" (
      "id" serial PRIMARY KEY NOT NULL,
      "key" varchar NOT NULL,
      "device_id" varchar NOT NULL,
      "event_id" varchar NOT NULL,
      "path" varchar NOT NULL,
      "size_bytes" numeric NOT NULL,
      "modified_at" timestamp(3) with time zone NOT NULL,
      "sha256" varchar NOT NULL,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    CREATE UNIQUE INDEX "watcher_events_key_idx" ON "watcher_events" USING btree ("key");
    CREATE INDEX "watcher_events_device_id_idx" ON "watcher_events" USING btree ("device_id");
    CREATE INDEX "watcher_events_updated_at_idx" ON "watcher_events" USING btree ("updated_at");
    CREATE INDEX "watcher_events_created_at_idx" ON "watcher_events" USING btree ("created_at");
    CREATE TABLE "watcher_events_rels" (
      "id" serial PRIMARY KEY NOT NULL,
      "order" integer,
      "parent_id" integer NOT NULL,
      "path" varchar NOT NULL,
      "users_id" integer
    );
    ALTER TABLE "watcher_events_rels" ADD CONSTRAINT "watcher_events_rels_parent_fk"
      FOREIGN KEY ("parent_id") REFERENCES "public"."watcher_events"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "watcher_events_rels" ADD CONSTRAINT "watcher_events_rels_users_fk"
      FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
    CREATE INDEX "watcher_events_rels_order_idx" ON "watcher_events_rels" USING btree ("order");
    CREATE INDEX "watcher_events_rels_parent_idx" ON "watcher_events_rels" USING btree ("parent_id");
    CREATE INDEX "watcher_events_rels_path_idx" ON "watcher_events_rels" USING btree ("path");
    CREATE INDEX "watcher_events_rels_users_id_idx" ON "watcher_events_rels" USING btree ("users_id");
    ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "watcher_events_id" integer;
    ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_watcher_events_fk"
      FOREIGN KEY ("watcher_events_id") REFERENCES "public"."watcher_events"("id") ON DELETE cascade ON UPDATE no action;
    CREATE INDEX "payload_locked_documents_rels_watcher_events_id_idx"
      ON "payload_locked_documents_rels" USING btree ("watcher_events_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_watcher_events_fk";
    DROP INDEX "payload_locked_documents_rels_watcher_events_id_idx";
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "watcher_events_id";
    DROP TABLE "watcher_events_rels";
    DROP TABLE "watcher_events";
  `)
}
