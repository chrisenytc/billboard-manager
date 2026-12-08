import { count } from "drizzle-orm";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { hashPassword } from "@/lib/password";
import * as schema from "./schema";

export function seedDatabase(database: BetterSQLite3Database<typeof schema>) {
  const [userCount] = database
    .select({ value: count() })
    .from(schema.users)
    .all();

  if (Number(userCount?.value ?? 0) > 0) return;

  database
    .insert(schema.users)
    .values({
      name: "Administrator",
      username: "admin",
      passwordHash: hashPassword("admin"),
      role: "ADMIN",
    })
    .run();
}
