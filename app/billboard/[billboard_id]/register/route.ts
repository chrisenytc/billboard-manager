/**
 * Public visit registration used by the QR code.
 *
 * The response is `{ registered: true }` only when a visit row was
 * inserted. `Cache-Control: no-store` keeps a scan from being cached as
 * a failed or successful registration.
 */
import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { registerBillboardVisit } from "@/db/billboards";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ billboard_id: string }> },
) {
  await connection();
  const { billboard_id } = await params;
  const registered = await registerBillboardVisit(billboard_id);

  if (registered) {
    revalidatePath("/billboards");
    revalidatePath("/");
  }

  return Response.json(
    { registered },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
