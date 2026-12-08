/**
 * Shared Postgres connection for development and production.
 *
 * The pool is created on the first query, then the SQL in `drizzle/` is
 * applied and the administrator is seeded. Keeping this lazy lets
 * `next build` succeed without a running database. Neon is reached with
 * the same `pg` driver. Only `DATABASE_URL` changes.
 */
import path from "node:path";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import * as schema from "./schema";
import { seedDatabase } from "./seed";

export type AppDatabase = NodePgDatabase<typeof schema>;

const globalForDatabase = globalThis as unknown as {
  databaseReady?: Promise<AppDatabase>;
};

function openDatabase() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not set.");
  }

  const database = drizzle({
    client: new Pool({ connectionString: databaseUrl }),
    schema,
  });

  return migrate(database, {
    migrationsFolder: path.join(process.cwd(), "drizzle"),
  }).then(async () => {
    await seedDatabase(database);
    return database;
  });
}

/**
 * Returns the migrated database, reusing one promise for the process.
 *
 * Do not call this at module scope. A request, action, or route should
 * call it immediately before the query.
 */
export function prepareDatabase() {
  globalForDatabase.databaseReady ??= openDatabase();
  return globalForDatabase.databaseReady;
}
