import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/** Add Payload's required relationship table omitted by the initial nonce migration. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE "watcher_nonces_rels" (
      "id" serial PRIMARY KEY NOT NULL,
      "order" integer,
      "parent_id" integer NOT NULL,
      "path" varchar NOT NULL,
      "users_id" integer
    );
    ALTER TABLE "watcher_nonces_rels"
      ADD CONSTRAINT "watcher_nonces_rels_parent_fk"
      FOREIGN KEY ("parent_id") REFERENCES "public"."watcher_nonces"("id")
      ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "watcher_nonces_rels"
      ADD CONSTRAINT "watcher_nonces_rels_users_fk"
      FOREIGN KEY ("users_id") REFERENCES "public"."users"("id")
      ON DELETE cascade ON UPDATE no action;
    CREATE INDEX "watcher_nonces_rels_order_idx" ON "watcher_nonces_rels" USING btree ("order");
    CREATE INDEX "watcher_nonces_rels_parent_idx" ON "watcher_nonces_rels" USING btree ("parent_id");
    CREATE INDEX "watcher_nonces_rels_path_idx" ON "watcher_nonces_rels" USING btree ("path");
    CREATE INDEX "watcher_nonces_rels_users_id_idx" ON "watcher_nonces_rels" USING btree ("users_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE "watcher_nonces_rels";
  `)
}
