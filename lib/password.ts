/**
 * Password hashes.
 *
 * New hashes are `scrypt$<salt>$<key>` so the same password does not
 * produce the same stored value. Sign-in still accepts a legacy 64-character
 * unsalted SHA-256 hex digest, then the caller replaces it with scrypt.
 * Dropping the legacy check locks out accounts that have not signed in
 * since the change.
 */
import {
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

const scryptPrefix = "scrypt";
const hashLength = 64;

/**
 * Hashes a password with a new random salt.
 *
 * @param password - The password as the user typed it.
 * @returns A scrypt hash safe to store in `users.password_hash`.
 */
export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("base64url");
  const hash = scryptSync(password, salt, hashLength).toString("base64url");

  return `${scryptPrefix}$${salt}$${hash}`;
}

/**
 * Reports whether a stored hash should be rewritten after a successful
 * sign-in.
 *
 * @param passwordHash - Value currently stored on the user.
 */
export function needsPasswordUpgrade(passwordHash: string) {
  return !passwordHash.startsWith(`${scryptPrefix}$`);
}

/**
 * Compares a password with either hash format in constant time.
 *
 * @param password - The password as the user typed it.
 * @param passwordHash - Stored scrypt string or legacy SHA-256 hex.
 * @returns Whether the password matches.
 */
export function passwordsMatch(password: string, passwordHash: string) {
  if (passwordHash.startsWith(`${scryptPrefix}$`)) {
    return scryptMatches(password, passwordHash);
  }

  return legacySha256Matches(password, passwordHash);
}

function scryptMatches(password: string, passwordHash: string) {
  const [, salt, hash] = passwordHash.split("$");

  if (!salt || !hash) return false;

  const actual = scryptSync(password, salt, hashLength);
  const expected = Buffer.from(hash, "base64url");

  if (actual.length !== expected.length) return false;

  return timingSafeEqual(actual, expected);
}

function legacySha256Matches(password: string, passwordHash: string) {
  if (!/^[a-f0-9]{64}$/.test(passwordHash)) return false;

  const actual = createHash("sha256").update(password, "utf8").digest();
  const expected = Buffer.from(passwordHash, "hex");

  return timingSafeEqual(actual, expected);
}
