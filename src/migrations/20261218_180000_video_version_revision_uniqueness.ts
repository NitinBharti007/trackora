import { sql, type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

/**
 * A local render path can be reused for a new fingerprint. Keep historical
 * candidate/approved rows intact while preventing duplicate revisions.
 * The existing partial unique index for approved finals remains unchanged.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    DROP INDEX IF EXISTS "video_versions_episode_local_path_unique";
    CREATE UNIQUE INDEX IF NOT EXISTS "video_versions_episode_path_fingerprint_unique"
      ON "video_versions" ("episode_id", "local_path", "fingerprint");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DO $ BEGIN
      IF EXISTS (
        SELECT 1 FROM "video_versions"
        GROUP BY "episode_id", "local_path" HAVING COUNT(*) > 1
      ) THEN
        RAISE EXCEPTION 'Cannot roll back: multiple revisions share an episode and local path';
      END IF;
    END $;
    DROP INDEX IF EXISTS "video_versions_episode_path_fingerprint_unique";
    CREATE UNIQUE INDEX IF NOT EXISTS "video_versions_episode_local_path_unique"
      ON "video_versions" ("episode_id", "local_path");
  `)
}
