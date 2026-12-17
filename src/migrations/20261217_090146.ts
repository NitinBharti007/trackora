import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_episodes_status" AS ENUM('detected', 'in_review', 'ready', 'archived');
  CREATE TYPE "public"."enum_episodes_source" AS ENUM('watcher', 'historical_import', 'manual');
  CREATE TYPE "public"."enum__episodes_v_version_status" AS ENUM('detected', 'in_review', 'ready', 'archived');
  CREATE TYPE "public"."enum__episodes_v_version_source" AS ENUM('watcher', 'historical_import', 'manual');
  CREATE TABLE "episodes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"channel_id" integer NOT NULL,
  	"folder_key" varchar NOT NULL,
  	"title" varchar NOT NULL,
  	"status" "enum_episodes_status" DEFAULT 'detected' NOT NULL,
  	"source" "enum_episodes_source" DEFAULT 'watcher' NOT NULL,
  	"first_detected_at" timestamp(3) with time zone,
  	"notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "episodes_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "_episodes_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_channel_id" integer NOT NULL,
  	"version_folder_key" varchar NOT NULL,
  	"version_title" varchar NOT NULL,
  	"version_status" "enum__episodes_v_version_status" DEFAULT 'detected' NOT NULL,
  	"version_source" "enum__episodes_v_version_source" DEFAULT 'watcher' NOT NULL,
  	"version_first_detected_at" timestamp(3) with time zone,
  	"version_notes" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_episodes_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "episodes_id" integer;
  ALTER TABLE "episodes" ADD CONSTRAINT "episodes_channel_id_channels_id_fk" FOREIGN KEY ("channel_id") REFERENCES "public"."channels"("id") ON DELETE restrict ON UPDATE no action;
  ALTER TABLE "episodes_rels" ADD CONSTRAINT "episodes_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."episodes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "episodes_rels" ADD CONSTRAINT "episodes_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_episodes_v" ADD CONSTRAINT "_episodes_v_parent_id_episodes_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."episodes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_episodes_v" ADD CONSTRAINT "_episodes_v_version_channel_id_channels_id_fk" FOREIGN KEY ("version_channel_id") REFERENCES "public"."channels"("id") ON DELETE restrict ON UPDATE no action;
  ALTER TABLE "_episodes_v_rels" ADD CONSTRAINT "_episodes_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_episodes_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_episodes_v_rels" ADD CONSTRAINT "_episodes_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "episodes_channel_idx" ON "episodes" USING btree ("channel_id");
  CREATE INDEX "episodes_folder_key_idx" ON "episodes" USING btree ("folder_key");
  CREATE UNIQUE INDEX "episodes_channel_folder_key_unique"
ON "episodes" USING btree ("channel_id", "folder_key");
  CREATE INDEX "episodes_updated_at_idx" ON "episodes" USING btree ("updated_at");
  CREATE INDEX "episodes_created_at_idx" ON "episodes" USING btree ("created_at");
  CREATE INDEX "episodes_rels_order_idx" ON "episodes_rels" USING btree ("order");
  CREATE INDEX "episodes_rels_parent_idx" ON "episodes_rels" USING btree ("parent_id");
  CREATE INDEX "episodes_rels_path_idx" ON "episodes_rels" USING btree ("path");
  CREATE INDEX "episodes_rels_users_id_idx" ON "episodes_rels" USING btree ("users_id");
  CREATE INDEX "_episodes_v_parent_idx" ON "_episodes_v" USING btree ("parent_id");
  CREATE INDEX "_episodes_v_version_version_channel_idx" ON "_episodes_v" USING btree ("version_channel_id");
  CREATE INDEX "_episodes_v_version_version_folder_key_idx" ON "_episodes_v" USING btree ("version_folder_key");
  CREATE INDEX "_episodes_v_version_version_updated_at_idx" ON "_episodes_v" USING btree ("version_updated_at");
  CREATE INDEX "_episodes_v_version_version_created_at_idx" ON "_episodes_v" USING btree ("version_created_at");
  CREATE INDEX "_episodes_v_created_at_idx" ON "_episodes_v" USING btree ("created_at");
  CREATE INDEX "_episodes_v_updated_at_idx" ON "_episodes_v" USING btree ("updated_at");
  CREATE INDEX "_episodes_v_rels_order_idx" ON "_episodes_v_rels" USING btree ("order");
  CREATE INDEX "_episodes_v_rels_parent_idx" ON "_episodes_v_rels" USING btree ("parent_id");
  CREATE INDEX "_episodes_v_rels_path_idx" ON "_episodes_v_rels" USING btree ("path");
  CREATE INDEX "_episodes_v_rels_users_id_idx" ON "_episodes_v_rels" USING btree ("users_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_episodes_fk" FOREIGN KEY ("episodes_id") REFERENCES "public"."episodes"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_episodes_id_idx" ON "payload_locked_documents_rels" USING btree ("episodes_id");`);
}

export async function down({
  db,
  payload,
  req,
}: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "payload_locked_documents_rels"
DROP CONSTRAINT "payload_locked_documents_rels_episodes_fk";

DROP INDEX "payload_locked_documents_rels_episodes_id_idx";
   ALTER TABLE "episodes" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "episodes_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_episodes_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_episodes_v_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "episodes" CASCADE;
  DROP TABLE "episodes_rels" CASCADE;
  DROP TABLE "_episodes_v" CASCADE;
  DROP TABLE "_episodes_v_rels" CASCADE;

  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "episodes_id";
  DROP TYPE "public"."enum_episodes_status";
  DROP TYPE "public"."enum_episodes_source";
  DROP TYPE "public"."enum__episodes_v_version_status";
  DROP TYPE "public"."enum__episodes_v_version_source";`);
}
