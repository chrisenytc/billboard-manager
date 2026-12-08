"use server";

import { revalidatePath } from "next/cache";
import type { UserRole } from "@/db/schema";
import { insertUser, removeUser, updateUserRecord } from "@/db/users";
import { hashPassword } from "@/lib/password";
import { currentUser } from "@/lib/session";
import { type UserFieldErrors, userFieldErrors } from "@/lib/user-form";

export type UserFormState = {
  ok: boolean;
  noticeId?: string;
  error?: string;
  fieldErrors?: UserFieldErrors;
};

export type DeleteUserState = {
  ok: boolean;
  noticeId?: string;
  error?: string;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function readPassword(formData: FormData) {
  const value = formData.get("password");
  return typeof value === "string" ? value : "";
}

function formNotice(state: Omit<UserFormState, "noticeId">): UserFormState {
  return { ...state, noticeId: crypto.randomUUID() };
}

function deleteNotice(
  state: Omit<DeleteUserState, "noticeId">,
): DeleteUserState {
  return { ...state, noticeId: crypto.randomUUID() };
}

function refreshUserViews() {
  revalidatePath("/", "layout");
}

async function requireAdmin() {
  const user = await currentUser();

  if (user?.role !== "ADMIN") {
    return null;
  }

  return user;
}

function readUserFields(formData: FormData, mode: "create" | "edit") {
  const name = readText(formData, "name");
  const username = readText(formData, "username");
  const password = readPassword(formData);
  const role = readText(formData, "role");

  return {
    name,
    username,
    password,
    role,
    fieldErrors: userFieldErrors({ name, username, password, role }, mode),
  };
}

/**
 * Creates an account. The role is always `USER`.
 *
 * The form may submit a role, but this action does not pass it through.
 * Promotion happens on update, and the last administrator cannot be
 * demoted there.
 *
 * @param _state - Previous form state. Unused.
 * @param formData - Name, username, and password.
 */
export async function createUser(
  _state: UserFormState,
  formData: FormData,
): Promise<UserFormState> {
  if (!(await requireAdmin())) {
    return formNotice({
      ok: false,
      error: "Only an administrator can add a user.",
    });
  }

  const fields = readUserFields(formData, "create");

  if (
    fields.fieldErrors.name ||
    fields.fieldErrors.username ||
    fields.fieldErrors.password
  ) {
    return formNotice({ ok: false, fieldErrors: fields.fieldErrors });
  }

  const result = await insertUser({
    name: fields.name,
    username: fields.username,
    passwordHash: hashPassword(fields.password),
    role: "USER",
  });

  if (!result.ok) {
    return formNotice({ ok: false, error: result.error });
  }

  refreshUserViews();

  return formNotice({ ok: true });
}

export async function updateUser(
  _state: UserFormState,
  formData: FormData,
): Promise<UserFormState> {
  if (!(await requireAdmin())) {
    return formNotice({
      ok: false,
      error: "Only an administrator can edit a user.",
    });
  }

  const id = readText(formData, "id");
  const fields = readUserFields(formData, "edit");

  if (!uuidPattern.test(id)) {
    return formNotice({
      ok: false,
      error: "This user no longer exists.",
      fieldErrors: fields.fieldErrors,
    });
  }

  if (
    fields.fieldErrors.name ||
    fields.fieldErrors.username ||
    fields.fieldErrors.password ||
    fields.fieldErrors.role
  ) {
    return formNotice({ ok: false, fieldErrors: fields.fieldErrors });
  }

  const result = await updateUserRecord(id, {
    name: fields.name,
    username: fields.username,
    passwordHash: fields.password ? hashPassword(fields.password) : undefined,
    role: fields.role as UserRole,
  });

  if (!result.ok) {
    return formNotice({ ok: false, error: result.error });
  }

  refreshUserViews();

  return formNotice({ ok: true });
}

export async function deleteUser(
  _state: DeleteUserState,
  formData: FormData,
): Promise<DeleteUserState> {
  if (!(await requireAdmin())) {
    return deleteNotice({
      ok: false,
      error: "Only an administrator can remove a user.",
    });
  }

  const id = readText(formData, "id");

  if (!uuidPattern.test(id)) {
    return deleteNotice({
      ok: false,
      error: "This user no longer exists.",
    });
  }

  const result = await removeUser(id);

  if (!result.ok) {
    return deleteNotice({ ok: false, error: result.error });
  }

  refreshUserViews();

  return deleteNotice({ ok: true });
}
