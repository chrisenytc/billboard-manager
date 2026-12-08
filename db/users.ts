import { and, count, desc, eq, sql } from "drizzle-orm";
import { connection } from "next/server";
import { cache } from "react";
import { db } from "./index";
import type { UserRole } from "./schema";
import { users } from "./schema";

export type PublicUser = {
  id: string;
  name: string;
  username: string;
  role: UserRole;
};

export type UserListItem = PublicUser;

export type UserCredentials = PublicUser & {
  passwordHash: string;
};

export type UserMutationResult =
  | { ok: true }
  | {
      ok: false;
      error: string;
    };

export const listUsers = cache(async (): Promise<UserListItem[]> => {
  await connection();

  return db
    .select({
      id: users.id,
      name: users.name,
      username: users.username,
      role: users.role,
    })
    .from(users)
    .orderBy(desc(users.createdAt))
    .all();
});

export function findUserById(id: string): PublicUser | null {
  const [user] = db
    .select({
      id: users.id,
      name: users.name,
      username: users.username,
      role: users.role,
    })
    .from(users)
    .where(eq(users.id, id))
    .all();

  return user ?? null;
}

export function findUserCredentials(username: string): UserCredentials | null {
  const [user] = db
    .select({
      id: users.id,
      name: users.name,
      username: users.username,
      role: users.role,
      passwordHash: users.passwordHash,
    })
    .from(users)
    .where(sql`lower(${users.username}) = ${username.trim().toLowerCase()}`)
    .all();

  return user ?? null;
}

export function insertUser(input: {
  name: string;
  username: string;
  passwordHash: string;
  role: UserRole;
}): UserMutationResult {
  if (findUserCredentials(input.username)) {
    return { ok: false, error: "That username is already in use." };
  }

  db.insert(users)
    .values({
      name: input.name,
      username: input.username,
      passwordHash: input.passwordHash,
      role: input.role,
    })
    .run();

  return { ok: true };
}

export function updateUserRecord(
  id: string,
  input: {
    name: string;
    username: string;
    passwordHash?: string;
    role: UserRole;
  },
): UserMutationResult {
  return db.transaction((tx) => {
    const [current] = tx
      .select({
        id: users.id,
        role: users.role,
        passwordHash: users.passwordHash,
      })
      .from(users)
      .where(eq(users.id, id))
      .all();

    if (!current) {
      return { ok: false, error: "This user no longer exists." };
    }

    const [taken] = tx
      .select({ id: users.id })
      .from(users)
      .where(
        sql`lower(${users.username}) = ${input.username.toLowerCase()} and ${users.id} != ${id}`,
      )
      .all();

    if (taken) {
      return { ok: false, error: "That username is already in use." };
    }

    if (current.role === "ADMIN" && input.role === "USER") {
      const [admins] = tx
        .select({ value: count() })
        .from(users)
        .where(eq(users.role, "ADMIN"))
        .all();

      if (Number(admins?.value ?? 0) <= 1) {
        return {
          ok: false,
          error: "The last administrator cannot become a user.",
        };
      }
    }

    tx.update(users)
      .set({
        name: input.name,
        username: input.username,
        passwordHash: input.passwordHash ?? current.passwordHash,
        role: input.role,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .run();

    return { ok: true };
  });
}

export function removeUser(id: string): UserMutationResult {
  return db.transaction((tx) => {
    const [current] = tx
      .select({ role: users.role })
      .from(users)
      .where(eq(users.id, id))
      .all();

    if (!current) {
      return { ok: false, error: "This user no longer exists." };
    }

    if (current.role === "ADMIN") {
      return { ok: false, error: "An administrator cannot be removed." };
    }

    const removed = tx
      .delete(users)
      .where(and(eq(users.id, id), eq(users.role, "USER")))
      .returning({ id: users.id })
      .all();

    if (removed.length === 0) {
      return { ok: false, error: "This user no longer exists." };
    }

    return { ok: true };
  });
}
