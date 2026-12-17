import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "public"."enum_video_versions_file_status"
      AS ENUM('available', 'missing');

    CREATE TYPE "public"."enum_video_versions_approval_status"
      AS ENUM('candidate', 'approved', 'reapproval_required');

    CREATE TYPE "public"."enum__video_versions_v_version_file_status"
      AS ENUM('available', 'missing');

    CREATE TYPE "public"."enum__video_versions_v_version_approval_status"
      AS ENUM('candidate', 'approved', 'reapproval_required');

    CREATE TABLE "video_versions" (
      "id" serial PRIMARY KEY NOT NULL,
      "episode_id" integer NOT NULL,
      "file_name" varchar NOT NULL,
      "local_path" varchar NOT NULL,
      "fingerprint" varchar NOT NULL,
      "file_size_bytes" numeric,
      "duration_seconds" numeric,
      "width" numeric,
      "height" numeric,
      "file_status" "enum_video_versions_file_status" DEFAULT 'available' NOT NULL,
      "approval_status" "enum_video_versions_approval_status" DEFAULT 'candidate' NOT NULL,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE TABLE "video_versions_rels" (
      "id" serial PRIMARY KEY NOT NULL,
      "order" integer,
      "parent_id" integer NOT NULL,
      "path" varchar NOT NULL,
      "users_id" integer
    );

    CREATE TABLE "_video_versions_v" (
      "id" serial PRIMARY KEY NOT NULL,
      "parent_id" integer,
      "version_episode_id" integer NOT NULL,
      "version_file_name" varchar NOT NULL,
      "version_local_path" varchar NOT NULL,
      "version_fingerprint" varchar NOT NULL,
      "version_file_size_bytes" numeric,
      "version_duration_seconds" numeric,
      "version_width" numeric,
      "version_height" numeric,
      "version_file_status" "enum__video_versions_v_version_file_status" DEFAULT 'available' NOT NULL,
      "version_approval_status" "enum__video_versions_v_version_approval_status" DEFAULT 'candidate' NOT NULL,
      "version_updated_at" timestamp(3) with time zone,
      "version_created_at" timestamp(3) with time zone,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE TABLE "_video_versions_v_rels" (
      "id" serial PRIMARY KEY NOT NULL,
      "order" integer,
      "parent_id" integer NOT NULL,
      "path" varchar NOT NULL,
      "users_id" integer
    );

    ALTER TABLE "payload_locked_documents_rels"
      ADD COLUMN "video_versions_id" integer;

    -- Required episode relationships must not become NULL.
    ALTER TABLE "video_versions"
      ADD CONSTRAINT "video_versions_episode_id_episodes_id_fk"
      FOREIGN KEY ("episode_id")
      REFERENCES "public"."episodes"("id")
      ON DELETE restrict ON UPDATE no action;

    ALTER TABLE "video_versions_rels"
      ADD CONSTRAINT "video_versions_rels_parent_fk"
      FOREIGN KEY ("parent_id")
      REFERENCES "public"."video_versions"("id")
      ON DELETE cascade ON UPDATE no action;

    ALTER TABLE "video_versions_rels"
      ADD CONSTRAINT "video_versions_rels_users_fk"
      FOREIGN KEY ("users_id")
      REFERENCES "public"."users"("id")
      ON DELETE cascade ON UPDATE no action;

    ALTER TABLE "_video_versions_v"
      ADD CONSTRAINT "_video_versions_v_parent_id_video_versions_id_fk"
      FOREIGN KEY ("parent_id")
      REFERENCES "public"."video_versions"("id")
      ON DELETE set null ON UPDATE no action;

    ALTER TABLE "_video_versions_v"
      ADD CONSTRAINT "_video_versions_v_version_episode_id_episodes_id_fk"
      FOREIGN KEY ("version_episode_id")
      REFERENCES "public"."episodes"("id")
      ON DELETE restrict ON UPDATE no action;

    ALTER TABLE "_video_versions_v_rels"
      ADD CONSTRAINT "_video_versions_v_rels_parent_fk"
      FOREIGN KEY ("parent_id")
      REFERENCES "public"."_video_versions_v"("id")
      ON DELETE cascade ON UPDATE no action;

    ALTER TABLE "_video_versions_v_rels"
      ADD CONSTRAINT "_video_versions_v_rels_users_fk"
      FOREIGN KEY ("users_id")
      REFERENCES "public"."users"("id")
      ON DELETE cascade ON UPDATE no action;

    -- Standard indexes.
    CREATE INDEX "video_versions_episode_idx"
      ON "video_versions" USING btree ("episode_id");

    CREATE INDEX "video_versions_fingerprint_idx"
      ON "video_versions" USING btree ("fingerprint");

    -- Prevent duplicate file paths within an episode.
    CREATE UNIQUE INDEX "video_versions_episode_local_path_unique"
      ON "video_versions" ("episode_id", "local_path");

    -- Enforce one approved final version per episode.
    CREATE UNIQUE INDEX "video_versions_one_approved_per_episode"
      ON "video_versions" ("episode_id")
      WHERE "approval_status" = 'approved';

    CREATE INDEX "video_versions_updated_at_idx"
      ON "video_versions" USING btree ("updated_at");

    CREATE INDEX "video_versions_created_at_idx"
      ON "video_versions" USING btree ("created_at");

    CREATE INDEX "video_versions_rels_order_idx"
      ON "video_versions_rels" USING btree ("order");

    CREATE INDEX "video_versions_rels_parent_idx"
      ON "video_versions_rels" USING btree ("parent_id");

    CREATE INDEX "video_versions_rels_path_idx"
      ON "video_versions_rels" USING btree ("path");

    CREATE INDEX "video_versions_rels_users_id_idx"
      ON "video_versions_rels" USING btree ("users_id");

    CREATE INDEX "_video_versions_v_parent_idx"
      ON "_video_versions_v" USING btree ("parent_id");

    CREATE INDEX "_video_versions_v_version_version_episode_idx"
      ON "_video_versions_v" USING btree ("version_episode_id");

    CREATE INDEX "_video_versions_v_version_version_fingerprint_idx"
      ON "_video_versions_v" USING btree ("version_fingerprint");

    CREATE INDEX "_video_versions_v_version_version_updated_at_idx"
      ON "_video_versions_v" USING btree ("version_updated_at");

    CREATE INDEX "_video_versions_v_version_version_created_at_idx"
      ON "_video_versions_v" USING btree ("version_created_at");

    CREATE INDEX "_video_versions_v_created_at_idx"
      ON "_video_versions_v" USING btree ("created_at");

    CREATE INDEX "_video_versions_v_updated_at_idx"
      ON "_video_versions_v" USING btree ("updated_at");

    CREATE INDEX "_video_versions_v_rels_order_idx"
      ON "_video_versions_v_rels" USING btree ("order");

    CREATE INDEX "_video_versions_v_rels_parent_idx"
      ON "_video_versions_v_rels" USING btree ("parent_id");

    CREATE INDEX "_video_versions_v_rels_path_idx"
      ON "_video_versions_v_rels" USING btree ("path");

    CREATE INDEX "_video_versions_v_rels_users_id_idx"
      ON "_video_versions_v_rels" USING btree ("users_id");

    ALTER TABLE "payload_locked_documents_rels"
      ADD CONSTRAINT "payload_locked_documents_rels_video_versions_fk"
      FOREIGN KEY ("video_versions_id")
      REFERENCES "public"."video_versions"("id")
      ON DELETE cascade ON UPDATE no action;

    CREATE INDEX "payload_locked_documents_rels_video_versions_id_idx"
      ON "payload_locked_documents_rels" USING btree ("video_versions_id");
  `);
}

export async function down({
  db,
  payload,
  req,
}: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    -- Remove external dependencies before dropping video tables.
    ALTER TABLE "payload_locked_documents_rels"
      DROP CONSTRAINT "payload_locked_documents_rels_video_versions_fk";

    DROP INDEX "payload_locked_documents_rels_video_versions_id_idx";

    ALTER TABLE "payload_locked_documents_rels"
      DROP COLUMN "video_versions_id";

    ALTER TABLE "video_versions"
      DISABLE ROW LEVEL SECURITY;

    ALTER TABLE "video_versions_rels"
      DISABLE ROW LEVEL SECURITY;

    ALTER TABLE "_video_versions_v"
      DISABLE ROW LEVEL SECURITY;

    ALTER TABLE "_video_versions_v_rels"
      DISABLE ROW LEVEL SECURITY;

    DROP TABLE "video_versions_rels";
    DROP TABLE "_video_versions_v_rels";
    DROP TABLE "_video_versions_v";
    DROP TABLE "video_versions";

    DROP TYPE "public"."enum_video_versions_file_status";
    DROP TYPE "public"."enum_video_versions_approval_status";
    DROP TYPE "public"."enum__video_versions_v_version_file_status";
    DROP TYPE "public"."enum__video_versions_v_version_approval_status";
  `);
}
