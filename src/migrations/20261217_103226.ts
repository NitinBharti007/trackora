import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_publishing_templates_platform" AS ENUM('youtube', 'instagram', 'facebook');
  CREATE TYPE "public"."enum__publishing_templates_v_version_platform" AS ENUM('youtube', 'instagram', 'facebook');
  CREATE TABLE "publishing_templates" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"channel_id" integer NOT NULL,
  	"platform" "enum_publishing_templates_platform" NOT NULL,
  	"name" varchar NOT NULL,
  	"is_active" boolean DEFAULT true,
  	"description_template" varchar,
  	"hashtags" varchar,
  	"tags" varchar,
  	"pinned_comment" varchar,
  	"notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "publishing_templates_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "_publishing_templates_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_channel_id" integer NOT NULL,
  	"version_platform" "enum__publishing_templates_v_version_platform" NOT NULL,
  	"version_name" varchar NOT NULL,
  	"version_is_active" boolean DEFAULT true,
  	"version_description_template" varchar,
  	"version_hashtags" varchar,
  	"version_tags" varchar,
  	"version_pinned_comment" varchar,
  	"version_notes" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_publishing_templates_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "publishing_templates_id" integer;
  ALTER TABLE "publishing_templates" ADD CONSTRAINT "publishing_templates_channel_id_channels_id_fk" FOREIGN KEY ("channel_id") REFERENCES "public"."channels"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "publishing_templates_rels" ADD CONSTRAINT "publishing_templates_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."publishing_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "publishing_templates_rels" ADD CONSTRAINT "publishing_templates_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_publishing_templates_v" ADD CONSTRAINT "_publishing_templates_v_parent_id_publishing_templates_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."publishing_templates"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_publishing_templates_v" ADD CONSTRAINT "_publishing_templates_v_version_channel_id_channels_id_fk" FOREIGN KEY ("version_channel_id") REFERENCES "public"."channels"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_publishing_templates_v_rels" ADD CONSTRAINT "_publishing_templates_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_publishing_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_publishing_templates_v_rels" ADD CONSTRAINT "_publishing_templates_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "publishing_templates_channel_idx" ON "publishing_templates" USING btree ("channel_id");
  CREATE INDEX "publishing_templates_updated_at_idx" ON "publishing_templates" USING btree ("updated_at");
  CREATE INDEX "publishing_templates_created_at_idx" ON "publishing_templates" USING btree ("created_at");
  CREATE INDEX "publishing_templates_rels_order_idx" ON "publishing_templates_rels" USING btree ("order");
  CREATE INDEX "publishing_templates_rels_parent_idx" ON "publishing_templates_rels" USING btree ("parent_id");
  CREATE INDEX "publishing_templates_rels_path_idx" ON "publishing_templates_rels" USING btree ("path");
  CREATE INDEX "publishing_templates_rels_users_id_idx" ON "publishing_templates_rels" USING btree ("users_id");
  CREATE INDEX "_publishing_templates_v_parent_idx" ON "_publishing_templates_v" USING btree ("parent_id");
  CREATE INDEX "_publishing_templates_v_version_version_channel_idx" ON "_publishing_templates_v" USING btree ("version_channel_id");
  CREATE INDEX "_publishing_templates_v_version_version_updated_at_idx" ON "_publishing_templates_v" USING btree ("version_updated_at");
  CREATE INDEX "_publishing_templates_v_version_version_created_at_idx" ON "_publishing_templates_v" USING btree ("version_created_at");
  CREATE INDEX "_publishing_templates_v_created_at_idx" ON "_publishing_templates_v" USING btree ("created_at");
  CREATE INDEX "_publishing_templates_v_updated_at_idx" ON "_publishing_templates_v" USING btree ("updated_at");
  CREATE INDEX "_publishing_templates_v_rels_order_idx" ON "_publishing_templates_v_rels" USING btree ("order");
  CREATE INDEX "_publishing_templates_v_rels_parent_idx" ON "_publishing_templates_v_rels" USING btree ("parent_id");
  CREATE INDEX "_publishing_templates_v_rels_path_idx" ON "_publishing_templates_v_rels" USING btree ("path");
  CREATE INDEX "_publishing_templates_v_rels_users_id_idx" ON "_publishing_templates_v_rels" USING btree ("users_id");
  CREATE UNIQUE INDEX "publishing_templates_one_active_per_platform_idx"
ON "publishing_templates" ("channel_id", "platform")
WHERE "is_active" = true;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_publishing_templates_fk" FOREIGN KEY ("publishing_templates_id") REFERENCES "public"."publishing_templates"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_publishing_templates_id_idx" ON "payload_locked_documents_rels" USING btree ("publishing_templates_id");`);
}

export async function down({
  db,
  payload,
  req,
}: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "publishing_templates" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "publishing_templates_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_publishing_templates_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_publishing_templates_v_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "publishing_templates" CASCADE;
  DROP TABLE "publishing_templates_rels" CASCADE;
  DROP TABLE "_publishing_templates_v" CASCADE;
  DROP TABLE "_publishing_templates_v_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_publishing_templates_fk";
  
  DROP INDEX "payload_locked_documents_rels_publishing_templates_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "publishing_templates_id";
  DROP TYPE "public"."enum_publishing_templates_platform";
  DROP TYPE "public"."enum__publishing_templates_v_version_platform";`);
}
