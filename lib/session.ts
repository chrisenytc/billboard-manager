/**
 * Browser session. The cookie has no `Max-Age`, so it ends when the
 * browser closes. The JWT inside it expires after 12 hours.
 *
 * `Secure` follows `x-forwarded-proto`. The Compose app is served over
 * HTTP, and a secure cookie would be dropped, sending the user back to
 * the sign-in page. Vercel sets the forwarded protocol to `https`.
 */
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { findUserById, type PublicUser } from "@/db/users";
import {
  sessionCookieName,
  signSessionToken,
  verifySessionToken,
} from "@/lib/jwt";

/**
 * The signed-in account for this request, or `null`.
 *
 * `connection()` keeps the lookup out of the static shell. A token that
 * verifies but no longer matches a user is also `null`.
 */
export const currentUser = cache(async (): Promise<PublicUser | null> => {
  await connection();
  const store = await cookies();
  const token = store.get(sessionCookieName)?.value;

  if (!token) return null;

  const claims = verifySessionToken(token);

  if (!claims) return null;

  return await findUserById(claims.sub);
});

/**
 * Stores a new session cookie for the account.
 *
 * @param user - Account that just authenticated.
 */
export async function setSession(user: PublicUser) {
  const headerStore = await headers();
  const store = await cookies();
  store.set(
    sessionCookieName,
    signSessionToken({
      sub: user.id,
      name: user.name,
      username: user.username,
      role: user.role,
    }),
    {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: headerStore.get("x-forwarded-proto") === "https",
    },
  );
}

/**
 * Removes the session cookie.
 *
 * Call this from a server action or route handler. Next.js rejects cookie
 * changes during a Server Component render.
 */
export async function clearSession() {
  const store = await cookies();
  store.delete(sessionCookieName);
}
