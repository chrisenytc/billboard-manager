/**
 * User field checks shared by create and update.
 *
 * Create still ignores the submitted role. See `createUser`.
 */
import { type UserRole, userRoles } from "@/db/schema";

export const userNameMaxLength = 80;
export const usernameMaxLength = 40;
export const userPasswordMaxLength = 128;

const usernamePattern = /^[a-zA-Z0-9._-]+$/;

export type UserFieldErrors = {
  name?: string;
  username?: string;
  password?: string;
  role?: string;
};

export function userFieldErrors(
  input: {
    name: string;
    username: string;
    password: string;
    role: string;
  },
  mode: "create" | "edit",
): UserFieldErrors {
  const name = input.name.trim();
  const username = input.username.trim();
  const fieldErrors: UserFieldErrors = {};

  if (name.length === 0) {
    fieldErrors.name = "Enter a name.";
  } else if (name.length > userNameMaxLength) {
    fieldErrors.name = "Use 80 characters or fewer.";
  }

  if (username.length === 0) {
    fieldErrors.username = "Enter a username.";
  } else if (username.length > usernameMaxLength) {
    fieldErrors.username = "Use 40 characters or fewer.";
  } else if (!usernamePattern.test(username)) {
    fieldErrors.username =
      "Use letters, numbers, dots, hyphens, or underscores.";
  }

  if (mode === "create" && input.password.length === 0) {
    fieldErrors.password = "Enter a password.";
  } else if (input.password.length > userPasswordMaxLength) {
    fieldErrors.password = "Use 128 characters or fewer.";
  }

  if (mode === "edit" && !userRoles.includes(input.role as UserRole)) {
    fieldErrors.role = "Choose a role.";
  }

  return fieldErrors;
}

export function userFormMessage(fieldErrors: UserFieldErrors) {
  const messages = [
    fieldErrors.name,
    fieldErrors.username,
    fieldErrors.password,
    fieldErrors.role,
  ].filter((message): message is string => Boolean(message));

  if (messages.length > 1) {
    return fieldErrors.role
      ? "Check the name, username, password, and role."
      : "Check the name, username, and password.";
  }

  return messages[0] ?? "Check the form and try again.";
}

export const userRoleLabel: Record<UserRole, string> = {
  ADMIN: "Admin",
  USER: "User",
};
