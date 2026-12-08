"use server";

import { redirect } from "next/navigation";
import { findUserCredentials } from "@/db/users";
import { passwordsMatch } from "@/lib/password";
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

  const user = findUserCredentials(username);

  if (!user || !passwordsMatch(password, user.passwordHash)) {
    return {
      ok: false,
      noticeId: crypto.randomUUID(),
      error: "That username or password is incorrect.",
    };
  }

  await setSession(user);

  return { ok: true, noticeId: crypto.randomUUID() };
}

export async function signOut() {
  await clearSession();
  redirect("/login");
}
