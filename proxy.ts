/**
 * Request gate. It runs before the page and does not query the database.
 *
 * Only `/login`, `/health`, and `/billboard/:id/register` are public.
 * A verified token is enough to pass. If the account was deleted, the page
 * still has to treat the user as signed out. Redirecting `/login` to `/`
 * from here
 * causes a reload loop for that stale cookie.
 *
 * `x-pathname` is forwarded so the root layout can render the login page
 * without the sidebar. Layouts cannot read the URL on their own while
 * cache components are enabled.
 */
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { sessionCookieName, verifySessionToken } from "@/lib/jwt";

/**
 * Routes that do not require a session.
 *
 * @param pathname - Path without the query string.
 */
export function isPublicPath(pathname: string) {
  if (pathname === "/login" || pathname === "/health") return true;

  return /^\/billboard\/[^/]+\/register\/?$/.test(pathname);
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(sessionCookieName)?.value;
  const session = token ? verifySessionToken(token) : null;

  if (!isPublicPath(pathname) && !session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const headers = new Headers(request.headers);
  headers.set("x-pathname", pathname);

  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico)$).*)",
  ],
};
