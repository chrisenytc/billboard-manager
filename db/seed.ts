/**
 * Inserts the first administrator when `users` is empty.
 *
 * The account is `admin` / `admin` so a new database can be opened. It is
 * not recreated later, and existing rows are never overwritten. Change the
 * password after the first sign-in.
 */
import { count } from "drizzle-orm";
import { hashPassword } from "@/lib/password";
import type { AppDatabase } from "./index";
import * as schema from "./schema";

export async function seedDatabase(database: AppDatabase) {
  const [userCount] = await database
    .select({ value: count() })
    .from(schema.users);

  if (Number(userCount?.value ?? 0) > 0) return;

  await database.insert(schema.users).values({
    name: "Administrator",
    username: "admin",
    passwordHash: hashPassword("admin"),
    role: "ADMIN",
  });
}
