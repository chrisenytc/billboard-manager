import { createHash, timingSafeEqual } from "node:crypto";

export function hashPassword(password: string) {
  return createHash("sha256").update(password, "utf8").digest("hex");
}

export function passwordsMatch(password: string, passwordHash: string) {
  const next = Buffer.from(hashPassword(password), "utf8");
  const current = Buffer.from(passwordHash, "utf8");

  if (next.length !== current.length) return false;

  return timingSafeEqual(next, current);
}
