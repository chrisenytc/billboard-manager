import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "./schema";
import { seedDatabase } from "./seed";

const dataDirectory = path.join(process.cwd(), "data");
const databasePath = path.join(dataDirectory, "billboard.sqlite");

fs.mkdirSync(dataDirectory, { recursive: true });

const globalForDatabase = globalThis as unknown as {
  sqlite?: Database.Database;
};

const sqlite = globalForDatabase.sqlite ?? new Database(databasePath);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

if (process.env.NODE_ENV !== "production") {
  globalForDatabase.sqlite = sqlite;
}

export const db = drizzle(sqlite, { schema });

migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
seedDatabase(db);
