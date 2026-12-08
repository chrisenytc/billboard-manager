/**
 * Session tokens. The cookie name is stable. The value is an HS256 JWT
 * that expires after 12 hours.
 *
 * Production, including the Docker image used for local Compose, requires
 * `AUTH_JWT_SECRET` to be at least 32 characters. A shorter secret throws
 * instead of signing with a shared default.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import type { UserRole } from "@/db/schema";

const sessionHours = 12;

/** Cookie that carries {@link signSessionToken}. It has no `Max-Age`. */
export const sessionCookieName = "billboard_session";

export type SessionClaims = {
  sub: string;
  name: string;
  username: string;
  role: UserRole;
};

const minimumSecretLength = 32;
const localSecret = "billboard-manager-dev-session-local-only";

function jwtSecret() {
  const secret = process.env.AUTH_JWT_SECRET;

  if (secret && secret.length >= minimumSecretLength) return secret;

  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_JWT_SECRET must be set to at least 32 characters.");
  }

  return localSecret;
}

function encode(value: unknown) {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function sign(payload: Record<string, unknown>) {
  const header = encode({ alg: "HS256", typ: "JWT" });
  const body = encode(payload);
  const data = `${header}.${body}`;
  const signature = createHmac("sha256", jwtSecret())
    .update(data)
    .digest("base64url");

  return `${data}.${signature}`;
}

/**
 * Signs the claims the sidebar and route guard need.
 *
 * @param claims - Account id, display name, username, and role.
 * @returns A compact JWT. `exp` is 12 hours after the call.
 */
export function signSessionToken(claims: SessionClaims) {
  const issuedAt = Math.floor(Date.now() / 1000);

  return sign({
    ...claims,
    iat: issuedAt,
    exp: issuedAt + sessionHours * 60 * 60,
  });
}

/**
 * Verifies the signature, algorithm, expiry, and claim types.
 *
 * A token for a deleted user still verifies. The caller must load the
 * user before treating the request as signed in.
 *
 * @param token - Raw cookie value.
 * @returns The claims, or `null` when the token cannot be trusted.
 */
export function verifySessionToken(token: string): SessionClaims | null {
  const [header, body, signature, extra] = token.split(".");

  if (!header || !body || !signature || extra) return null;

  let headerJson: { alg?: string };
  try {
    headerJson = JSON.parse(Buffer.from(header, "base64url").toString("utf8"));
  } catch {
    return null;
  }

  if (headerJson.alg !== "HS256") return null;

  const expected = createHmac("sha256", jwtSecret())
    .update(`${header}.${body}`)
    .digest("base64url");
  const actual = Buffer.from(signature);
  const wanted = Buffer.from(expected);

  if (actual.length !== wanted.length || !timingSafeEqual(actual, wanted)) {
    return null;
  }

  let payload: {
    sub?: unknown;
    name?: unknown;
    username?: unknown;
    role?: unknown;
    exp?: unknown;
  };

  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }

  if (
    typeof payload.sub !== "string" ||
    typeof payload.name !== "string" ||
    typeof payload.username !== "string" ||
    (payload.role !== "ADMIN" && payload.role !== "USER") ||
    typeof payload.exp !== "number" ||
    payload.exp <= Math.floor(Date.now() / 1000)
  ) {
    return null;
  }

  return {
    sub: payload.sub,
    name: payload.name,
    username: payload.username,
    role: payload.role,
  };
}
