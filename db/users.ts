/**
 * User queries. Role rules are enforced here so a tampered form cannot
 * remove an administrator or demote the last one.
 */
import { and, count, desc, eq, sql } from "drizzle-orm";
import { connection } from "next/server";
import { cache } from "react";
import { prepareDatabase } from "./index";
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
  const database = await prepareDatabase();

  return database
    .select({
      id: users.id,
      name: users.name,
      username: users.username,
      role: users.role,
    })
    .from(users)
    .orderBy(desc(users.createdAt));
});

/**
 * Loads the account behind a session token.
 *
 * A valid token whose user was removed returns `null`. Callers treat that
 * as signed out. They must not redirect `/login` back to `/` on the token
 * alone, or the browser reloads in a loop.
 *
 * @param id - `sub` claim from the session token.
 */
export async function findUserById(id: string): Promise<PublicUser | null> {
  const database = await prepareDatabase();
  const [user] = await database
    .select({
      id: users.id,
      name: users.name,
      username: users.username,
      role: users.role,
    })
    .from(users)
    .where(eq(users.id, id));

  return user ?? null;
}

export async function findUserCredentials(
  username: string,
): Promise<UserCredentials | null> {
  const database = await prepareDatabase();
  const [user] = await database
    .select({
      id: users.id,
      name: users.name,
      username: users.username,
      role: users.role,
      passwordHash: users.passwordHash,
    })
    .from(users)
    .where(sql`lower(${users.username}) = ${username.trim().toLowerCase()}`);

  return user ?? null;
}

/**
 * Replaces a stored password hash after a successful sign-in.
 *
 * Used to upgrade a legacy SHA-256 digest to scrypt. Do not call it for a
 * failed password check.
 *
 * @param id - User primary key.
 * @param passwordHash - New scrypt hash from `hashPassword`.
 */
export async function replacePasswordHash(id: string, passwordHash: string) {
  const database = await prepareDatabase();

  await database
    .update(users)
    .set({ passwordHash, updatedAt: new Date() })
    .where(eq(users.id, id));
}

export async function insertUser(input: {
  name: string;
  username: string;
  passwordHash: string;
  role: UserRole;
}): Promise<UserMutationResult> {
  if (await findUserCredentials(input.username)) {
    return { ok: false, error: "That username is already in use." };
  }

  const database = await prepareDatabase();
  await database.insert(users).values({
    name: input.name,
    username: input.username,
    passwordHash: input.passwordHash,
    role: input.role,
  });

  return { ok: true };
}

/**
 * Updates a user and refuses to demote the last administrator.
 *
 * An omitted password hash keeps the current hash. Usernames are compared
 * case-insensitively, which the unique index does not do by itself.
 *
 * @param id - User primary key.
 * @param input - Replacement profile. `passwordHash` is optional.
 */
export async function updateUserRecord(
  id: string,
  input: {
    name: string;
    username: string;
    passwordHash?: string;
    role: UserRole;
  },
): Promise<UserMutationResult> {
  const database = await prepareDatabase();

  return database.transaction(async (tx) => {
    const [current] = await tx
      .select({
        id: users.id,
        role: users.role,
        passwordHash: users.passwordHash,
      })
      .from(users)
      .where(eq(users.id, id));

    if (!current) {
      return { ok: false, error: "This user no longer exists." };
    }

    const [taken] = await tx
      .select({ id: users.id })
      .from(users)
      .where(
        sql`lower(${users.username}) = ${input.username.toLowerCase()} and ${users.id} != ${id}`,
      );

    if (taken) {
      return { ok: false, error: "That username is already in use." };
    }

    if (current.role === "ADMIN" && input.role === "USER") {
      const [admins] = await tx
        .select({ value: count() })
        .from(users)
        .where(eq(users.role, "ADMIN"));

      if (Number(admins?.value ?? 0) <= 1) {
        return {
          ok: false,
          error: "The last administrator cannot become a user.",
        };
      }
    }

    await tx
      .update(users)
      .set({
        name: input.name,
        username: input.username,
        passwordHash: input.passwordHash ?? current.passwordHash,
        role: input.role,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id));

    return { ok: true };
  });
}

/**
 * Deletes a non-administrator.
 *
 * Every `ADMIN` row is refused, including when more than one remains.
 *
 * @param id - User primary key.
 */
export async function removeUser(id: string): Promise<UserMutationResult> {
  const database = await prepareDatabase();

  return database.transaction(async (tx) => {
    const [current] = await tx
      .select({ role: users.role })
      .from(users)
      .where(eq(users.id, id));

    if (!current) {
      return { ok: false, error: "This user no longer exists." };
    }

    if (current.role === "ADMIN") {
      return { ok: false, error: "An administrator cannot be removed." };
    }

    const removed = await tx
      .delete(users)
      .where(and(eq(users.id, id), eq(users.role, "USER")))
      .returning({ id: users.id });

    if (removed.length === 0) {
      return { ok: false, error: "This user no longer exists." };
    }

    return { ok: true };
  });
}
