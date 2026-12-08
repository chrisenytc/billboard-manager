"use server";

import { redirect } from "next/navigation";
import { findUserCredentials, replacePasswordHash } from "@/db/users";
import {
  hashPassword,
  needsPasswordUpgrade,
  passwordsMatch,
} from "@/lib/password";
import { clearSession, setSession } from "@/lib/session";

export type SignInState = {
  ok: boolean;
  noticeId?: string;
  error?: string;
  fieldErrors?: {
    username?: string;
    password?: string;
  };
};

function readText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function readPassword(formData: FormData) {
  const value = formData.get("password");
  return typeof value === "string" ? value : "";
}

/**
 * Checks the password and sets the session cookie.
 *
 * A matching legacy SHA-256 hash is replaced with scrypt first. The return
 * value is `{ ok: true }` with no redirect so the login page can finish the
 * vault animation before navigating.
 *
 * @param _state - Previous form state. Unused.
 * @param formData - `username` and `password` fields.
 */
export async function signIn(
  _state: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const username = readText(formData, "username");
  const password = readPassword(formData);
  const fieldErrors: SignInState["fieldErrors"] = {};

  if (!username) fieldErrors.username = "Enter a username.";
  if (!password) fieldErrors.password = "Enter a password.";

  if (fieldErrors.username || fieldErrors.password) {
    return {
      ok: false,
      noticeId: crypto.randomUUID(),
      fieldErrors,
      error:
        fieldErrors.username && fieldErrors.password
          ? "Enter a username and password."
          : (fieldErrors.username ?? fieldErrors.password),
    };
  }

  const user = await findUserCredentials(username);

  if (!user || !passwordsMatch(password, user.passwordHash)) {
    return {
      ok: false,
      noticeId: crypto.randomUUID(),
      error: "That username or password is incorrect.",
    };
  }

  if (needsPasswordUpgrade(user.passwordHash)) {
    await replacePasswordHash(user.id, hashPassword(password));
  }

  await setSession(user);

  return { ok: true, noticeId: crypto.randomUUID() };
}

export async function signOut() {
  await clearSession();
  redirect("/login");
}
