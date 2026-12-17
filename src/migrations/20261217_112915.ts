import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_watcher_devices_status" AS ENUM('inactive', 'active', 'revoked');
  CREATE TYPE "public"."enum__watcher_devices_v_version_status" AS ENUM('inactive', 'active', 'revoked');
  CREATE TYPE "public"."enum_activity_logs_event_type" AS ENUM('device_registered', 'device_revoked', 'watcher_connected', 'watcher_disconnected', 'video_discovered', 'video_updated', 'watcher_error');
  CREATE TYPE "public"."enum_activity_logs_severity" AS ENUM('info', 'warning', 'error');
  CREATE TYPE "public"."enum__activity_logs_v_version_event_type" AS ENUM('device_registered', 'device_revoked', 'watcher_connected', 'watcher_disconnected', 'video_discovered', 'video_updated', 'watcher_error');
  CREATE TYPE "public"."enum__activity_logs_v_version_severity" AS ENUM('info', 'warning', 'error');
  CREATE TABLE "watcher_devices" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"device_id" varchar NOT NULL,
  	"status" "enum_watcher_devices_status" DEFAULT 'inactive' NOT NULL,
  	"last_seen_at" timestamp(3) with time zone,
  	"notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "watcher_devices_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "_watcher_devices_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name" varchar NOT NULL,
  	"version_device_id" varchar NOT NULL,
  	"version_status" "enum__watcher_devices_v_version_status" DEFAULT 'inactive' NOT NULL,
  	"version_last_seen_at" timestamp(3) with time zone,
  	"version_notes" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_watcher_devices_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "activity_logs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"event_type" "enum_activity_logs_event_type" NOT NULL,
  	"severity" "enum_activity_logs_severity" DEFAULT 'info' NOT NULL,
  	"message" varchar NOT NULL,
  	"device_id" integer,
  	"episode_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "activity_logs_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "_activity_logs_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_event_type" "enum__activity_logs_v_version_event_type" NOT NULL,
  	"version_severity" "enum__activity_logs_v_version_severity" DEFAULT 'info' NOT NULL,
  	"version_message" varchar NOT NULL,
  	"version_device_id" integer,
  	"version_episode_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_activity_logs_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "watcher_devices_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "activity_logs_id" integer;
  ALTER TABLE "watcher_devices_rels" ADD CONSTRAINT "watcher_devices_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."watcher_devices"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "watcher_devices_rels" ADD CONSTRAINT "watcher_devices_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_watcher_devices_v" ADD CONSTRAINT "_watcher_devices_v_parent_id_watcher_devices_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."watcher_devices"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_watcher_devices_v_rels" ADD CONSTRAINT "_watcher_devices_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_watcher_devices_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_watcher_devices_v_rels" ADD CONSTRAINT "_watcher_devices_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_device_id_watcher_devices_id_fk" FOREIGN KEY ("device_id") REFERENCES "public"."watcher_devices"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_episode_id_episodes_id_fk" FOREIGN KEY ("episode_id") REFERENCES "public"."episodes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "activity_logs_rels" ADD CONSTRAINT "activity_logs_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."activity_logs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "activity_logs_rels" ADD CONSTRAINT "activity_logs_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_activity_logs_v" ADD CONSTRAINT "_activity_logs_v_parent_id_activity_logs_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."activity_logs"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_activity_logs_v" ADD CONSTRAINT "_activity_logs_v_version_device_id_watcher_devices_id_fk" FOREIGN KEY ("version_device_id") REFERENCES "public"."watcher_devices"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_activity_logs_v" ADD CONSTRAINT "_activity_logs_v_version_episode_id_episodes_id_fk" FOREIGN KEY ("version_episode_id") REFERENCES "public"."episodes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_activity_logs_v_rels" ADD CONSTRAINT "_activity_logs_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_activity_logs_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_activity_logs_v_rels" ADD CONSTRAINT "_activity_logs_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "watcher_devices_device_id_idx" ON "watcher_devices" USING btree ("device_id");
  CREATE INDEX "watcher_devices_last_seen_at_idx" ON "watcher_devices" USING btree ("last_seen_at");
  CREATE INDEX "watcher_devices_updated_at_idx" ON "watcher_devices" USING btree ("updated_at");
  CREATE INDEX "watcher_devices_created_at_idx" ON "watcher_devices" USING btree ("created_at");
  CREATE INDEX "watcher_devices_rels_order_idx" ON "watcher_devices_rels" USING btree ("order");
  CREATE INDEX "watcher_devices_rels_parent_idx" ON "watcher_devices_rels" USING btree ("parent_id");
  CREATE INDEX "watcher_devices_rels_path_idx" ON "watcher_devices_rels" USING btree ("path");
  CREATE INDEX "watcher_devices_rels_users_id_idx" ON "watcher_devices_rels" USING btree ("users_id");
  CREATE INDEX "_watcher_devices_v_parent_idx" ON "_watcher_devices_v" USING btree ("parent_id");
  CREATE INDEX "_watcher_devices_v_version_version_device_id_idx" ON "_watcher_devices_v" USING btree ("version_device_id");
  CREATE INDEX "_watcher_devices_v_version_version_last_seen_at_idx" ON "_watcher_devices_v" USING btree ("version_last_seen_at");
  CREATE INDEX "_watcher_devices_v_version_version_updated_at_idx" ON "_watcher_devices_v" USING btree ("version_updated_at");
  CREATE INDEX "_watcher_devices_v_version_version_created_at_idx" ON "_watcher_devices_v" USING btree ("version_created_at");
  CREATE INDEX "_watcher_devices_v_created_at_idx" ON "_watcher_devices_v" USING btree ("created_at");
  CREATE INDEX "_watcher_devices_v_updated_at_idx" ON "_watcher_devices_v" USING btree ("updated_at");
  CREATE INDEX "_watcher_devices_v_rels_order_idx" ON "_watcher_devices_v_rels" USING btree ("order");
  CREATE INDEX "_watcher_devices_v_rels_parent_idx" ON "_watcher_devices_v_rels" USING btree ("parent_id");
  CREATE INDEX "_watcher_devices_v_rels_path_idx" ON "_watcher_devices_v_rels" USING btree ("path");
  CREATE INDEX "_watcher_devices_v_rels_users_id_idx" ON "_watcher_devices_v_rels" USING btree ("users_id");
  CREATE INDEX "activity_logs_event_type_idx" ON "activity_logs" USING btree ("event_type");
  CREATE INDEX "activity_logs_device_idx" ON "activity_logs" USING btree ("device_id");
  CREATE INDEX "activity_logs_episode_idx" ON "activity_logs" USING btree ("episode_id");
  CREATE INDEX "activity_logs_updated_at_idx" ON "activity_logs" USING btree ("updated_at");
  CREATE INDEX "activity_logs_created_at_idx" ON "activity_logs" USING btree ("created_at");
  CREATE INDEX "activity_logs_rels_order_idx" ON "activity_logs_rels" USING btree ("order");
  CREATE INDEX "activity_logs_rels_parent_idx" ON "activity_logs_rels" USING btree ("parent_id");
  CREATE INDEX "activity_logs_rels_path_idx" ON "activity_logs_rels" USING btree ("path");
  CREATE INDEX "activity_logs_rels_users_id_idx" ON "activity_logs_rels" USING btree ("users_id");
  CREATE INDEX "_activity_logs_v_parent_idx" ON "_activity_logs_v" USING btree ("parent_id");
  CREATE INDEX "_activity_logs_v_version_version_event_type_idx" ON "_activity_logs_v" USING btree ("version_event_type");
  CREATE INDEX "_activity_logs_v_version_version_device_idx" ON "_activity_logs_v" USING btree ("version_device_id");
  CREATE INDEX "_activity_logs_v_version_version_episode_idx" ON "_activity_logs_v" USING btree ("version_episode_id");
  CREATE INDEX "_activity_logs_v_version_version_updated_at_idx" ON "_activity_logs_v" USING btree ("version_updated_at");
  CREATE INDEX "_activity_logs_v_version_version_created_at_idx" ON "_activity_logs_v" USING btree ("version_created_at");
  CREATE INDEX "_activity_logs_v_created_at_idx" ON "_activity_logs_v" USING btree ("created_at");
  CREATE INDEX "_activity_logs_v_updated_at_idx" ON "_activity_logs_v" USING btree ("updated_at");
  CREATE INDEX "_activity_logs_v_rels_order_idx" ON "_activity_logs_v_rels" USING btree ("order");
  CREATE INDEX "_activity_logs_v_rels_parent_idx" ON "_activity_logs_v_rels" USING btree ("parent_id");
  CREATE INDEX "_activity_logs_v_rels_path_idx" ON "_activity_logs_v_rels" USING btree ("path");
  CREATE INDEX "_activity_logs_v_rels_users_id_idx" ON "_activity_logs_v_rels" USING btree ("users_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_watcher_devices_fk" FOREIGN KEY ("watcher_devices_id") REFERENCES "public"."watcher_devices"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_activity_logs_fk" FOREIGN KEY ("activity_logs_id") REFERENCES "public"."activity_logs"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_watcher_devices_id_idx" ON "payload_locked_documents_rels" USING btree ("watcher_devices_id");
  CREATE INDEX "payload_locked_documents_rels_activity_logs_id_idx" ON "payload_locked_documents_rels" USING btree ("activity_logs_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "watcher_devices" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "watcher_devices_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_watcher_devices_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_watcher_devices_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "activity_logs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "activity_logs_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_activity_logs_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_activity_logs_v_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "watcher_devices" CASCADE;
  DROP TABLE "watcher_devices_rels" CASCADE;
  DROP TABLE "_watcher_devices_v" CASCADE;
  DROP TABLE "_watcher_devices_v_rels" CASCADE;
  DROP TABLE "activity_logs" CASCADE;
  DROP TABLE "activity_logs_rels" CASCADE;
  DROP TABLE "_activity_logs_v" CASCADE;
  DROP TABLE "_activity_logs_v_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_watcher_devices_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_activity_logs_fk";
  
  DROP INDEX "payload_locked_documents_rels_watcher_devices_id_idx";
  DROP INDEX "payload_locked_documents_rels_activity_logs_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "watcher_devices_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "activity_logs_id";
  DROP TYPE "public"."enum_watcher_devices_status";
  DROP TYPE "public"."enum__watcher_devices_v_version_status";
  DROP TYPE "public"."enum_activity_logs_event_type";
  DROP TYPE "public"."enum_activity_logs_severity";
  DROP TYPE "public"."enum__activity_logs_v_version_event_type";
  DROP TYPE "public"."enum__activity_logs_v_version_severity";`)
}
