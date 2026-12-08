/**
 * Liveness probe for the container.
 *
 * The response does not read a session or the database. A database outage
 * stays on the requests that need the database, and this route still
 * answers while the process is up.
 */
export function GET() {
  return Response.json(
    { ok: true },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
