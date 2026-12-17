import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "public"."enum_publishing_records_platform"
      AS ENUM('youtube', 'instagram', 'facebook');

    CREATE TYPE "public"."enum_publishing_records_status"
      AS ENUM('unknown', 'pending', 'planned', 'scheduled', 'published', 'skipped');

    CREATE TYPE "public"."enum__publishing_records_v_version_platform"
      AS ENUM('youtube', 'instagram', 'facebook');

    CREATE TYPE "public"."enum__publishing_records_v_version_status"
      AS ENUM('unknown', 'pending', 'planned', 'scheduled', 'published', 'skipped');

    CREATE TABLE "publishing_records" (
      "id" serial PRIMARY KEY NOT NULL,
      "episode_id" integer NOT NULL,
      "platform" "enum_publishing_records_platform" NOT NULL,
      "status" "enum_publishing_records_status" DEFAULT 'pending' NOT NULL,
      "title" varchar NOT NULL,
      "description" varchar,
      "hashtags" varchar,
      "tags" varchar,
      "pinned_comment" varchar,
      "scheduled_at" timestamp(3) with time zone,
      "published_at" timestamp(3) with time zone,
      "published_url" varchar,
      "notes" varchar,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE TABLE "publishing_records_rels" (
      "id" serial PRIMARY KEY NOT NULL,
      "order" integer,
      "parent_id" integer NOT NULL,
      "path" varchar NOT NULL,
      "users_id" integer
    );

    CREATE TABLE "_publishing_records_v" (
      "id" serial PRIMARY KEY NOT NULL,
      "parent_id" integer,
      "version_episode_id" integer NOT NULL,
      "version_platform" "enum__publishing_records_v_version_platform" NOT NULL,
      "version_status" "enum__publishing_records_v_version_status" DEFAULT 'pending' NOT NULL,
      "version_title" varchar NOT NULL,
      "version_description" varchar,
      "version_hashtags" varchar,
      "version_tags" varchar,
      "version_pinned_comment" varchar,
      "version_scheduled_at" timestamp(3) with time zone,
      "version_published_at" timestamp(3) with time zone,
      "version_published_url" varchar,
      "version_notes" varchar,
      "version_updated_at" timestamp(3) with time zone,
      "version_created_at" timestamp(3) with time zone,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE TABLE "_publishing_records_v_rels" (
      "id" serial PRIMARY KEY NOT NULL,
      "order" integer,
      "parent_id" integer NOT NULL,
      "path" varchar NOT NULL,
      "users_id" integer
    );

    ALTER TABLE "payload_locked_documents_rels"
      ADD COLUMN "publishing_records_id" integer;

    -- Protect episode history from accidental deletion.
    ALTER TABLE "publishing_records"
      ADD CONSTRAINT "publishing_records_episode_id_episodes_id_fk"
      FOREIGN KEY ("episode_id")
      REFERENCES "public"."episodes"("id")
      ON DELETE restrict ON UPDATE no action;

    ALTER TABLE "publishing_records_rels"
      ADD CONSTRAINT "publishing_records_rels_parent_fk"
      FOREIGN KEY ("parent_id")
      REFERENCES "public"."publishing_records"("id")
      ON DELETE cascade ON UPDATE no action;

    ALTER TABLE "publishing_records_rels"
      ADD CONSTRAINT "publishing_records_rels_users_fk"
      FOREIGN KEY ("users_id")
      REFERENCES "public"."users"("id")
      ON DELETE cascade ON UPDATE no action;

    ALTER TABLE "_publishing_records_v"
      ADD CONSTRAINT "_publishing_records_v_parent_id_publishing_records_id_fk"
      FOREIGN KEY ("parent_id")
      REFERENCES "public"."publishing_records"("id")
      ON DELETE set null ON UPDATE no action;

    ALTER TABLE "_publishing_records_v"
      ADD CONSTRAINT "_publishing_records_v_version_episode_id_episodes_id_fk"
      FOREIGN KEY ("version_episode_id")
      REFERENCES "public"."episodes"("id")
      ON DELETE restrict ON UPDATE no action;

    ALTER TABLE "_publishing_records_v_rels"
      ADD CONSTRAINT "_publishing_records_v_rels_parent_fk"
      FOREIGN KEY ("parent_id")
      REFERENCES "public"."_publishing_records_v"("id")
      ON DELETE cascade ON UPDATE no action;

    ALTER TABLE "_publishing_records_v_rels"
      ADD CONSTRAINT "_publishing_records_v_rels_users_fk"
      FOREIGN KEY ("users_id")
      REFERENCES "public"."users"("id")
      ON DELETE cascade ON UPDATE no action;

    -- One publishing record per episode per platform.
    CREATE UNIQUE INDEX "publishing_records_episode_platform_unique"
      ON "publishing_records" USING btree ("episode_id", "platform");

    CREATE INDEX "publishing_records_episode_idx"
      ON "publishing_records" USING btree ("episode_id");

    CREATE INDEX "publishing_records_updated_at_idx"
      ON "publishing_records" USING btree ("updated_at");

    CREATE INDEX "publishing_records_created_at_idx"
      ON "publishing_records" USING btree ("created_at");

    CREATE INDEX "publishing_records_rels_order_idx"
      ON "publishing_records_rels" USING btree ("order");

    CREATE INDEX "publishing_records_rels_parent_idx"
      ON "publishing_records_rels" USING btree ("parent_id");

    CREATE INDEX "publishing_records_rels_path_idx"
      ON "publishing_records_rels" USING btree ("path");

    CREATE INDEX "publishing_records_rels_users_id_idx"
      ON "publishing_records_rels" USING btree ("users_id");

    CREATE INDEX "_publishing_records_v_parent_idx"
      ON "_publishing_records_v" USING btree ("parent_id");

    CREATE INDEX "_publishing_records_v_version_version_episode_idx"
      ON "_publishing_records_v" USING btree ("version_episode_id");

    CREATE INDEX "_publishing_records_v_version_version_updated_at_idx"
      ON "_publishing_records_v" USING btree ("version_updated_at");

    CREATE INDEX "_publishing_records_v_version_version_created_at_idx"
      ON "_publishing_records_v" USING btree ("version_created_at");

    CREATE INDEX "_publishing_records_v_created_at_idx"
      ON "_publishing_records_v" USING btree ("created_at");

    CREATE INDEX "_publishing_records_v_updated_at_idx"
      ON "_publishing_records_v" USING btree ("updated_at");

    CREATE INDEX "_publishing_records_v_rels_order_idx"
      ON "_publishing_records_v_rels" USING btree ("order");

    CREATE INDEX "_publishing_records_v_rels_parent_idx"
      ON "_publishing_records_v_rels" USING btree ("parent_id");

    CREATE INDEX "_publishing_records_v_rels_path_idx"
      ON "_publishing_records_v_rels" USING btree ("path");

    CREATE INDEX "_publishing_records_v_rels_users_id_idx"
      ON "_publishing_records_v_rels" USING btree ("users_id");

    ALTER TABLE "payload_locked_documents_rels"
      ADD CONSTRAINT "payload_locked_documents_rels_publishing_records_fk"
      FOREIGN KEY ("publishing_records_id")
      REFERENCES "public"."publishing_records"("id")
      ON DELETE cascade ON UPDATE no action;

    CREATE INDEX "payload_locked_documents_rels_publishing_records_id_idx"
      ON "payload_locked_documents_rels"
      USING btree ("publishing_records_id");
  `);
}

export async function down({
  db,
  payload,
  req,
}: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    -- Remove external dependencies first.
    ALTER TABLE "payload_locked_documents_rels"
      DROP CONSTRAINT "payload_locked_documents_rels_publishing_records_fk";

    DROP INDEX "payload_locked_documents_rels_publishing_records_id_idx";

    ALTER TABLE "payload_locked_documents_rels"
      DROP COLUMN "publishing_records_id";

    -- Disable RLS before dropping collection tables.
    ALTER TABLE "publishing_records"
      DISABLE ROW LEVEL SECURITY;

    ALTER TABLE "publishing_records_rels"
      DISABLE ROW LEVEL SECURITY;

    ALTER TABLE "_publishing_records_v"
      DISABLE ROW LEVEL SECURITY;

    ALTER TABLE "_publishing_records_v_rels"
      DISABLE ROW LEVEL SECURITY;

    -- Drop child tables before parent tables.
    DROP TABLE "_publishing_records_v_rels";
    DROP TABLE "publishing_records_rels";
    DROP TABLE "_publishing_records_v";
    DROP TABLE "publishing_records";

    -- Drop enum types after dependent tables.
    DROP TYPE "public"."enum_publishing_records_platform";
    DROP TYPE "public"."enum_publishing_records_status";
    DROP TYPE "public"."enum__publishing_records_v_version_platform";
    DROP TYPE "public"."enum__publishing_records_v_version_status";
  `);
}
