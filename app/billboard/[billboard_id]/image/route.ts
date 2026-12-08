import { connection } from "next/server";
import { billboardDownload } from "@/db/billboards";
import { currentUser } from "@/lib/session";
import { readImageObject } from "@/lib/storage";

function fileName(name: string) {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return `${cleaned || "billboard"}.png`;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ billboard_id: string }> },
) {
  await connection();
  const user = await currentUser();

  if (!user) {
    return Response.json({ error: "Sign in required." }, { status: 401 });
  }

  const { billboard_id } = await params;
  const billboard = await billboardDownload(billboard_id);

  if (!billboard?.billboardImageUrl) {
    return Response.json(
      { error: "This billboard has no image." },
      { status: 404 },
    );
  }

  try {
    const bytes = await readImageObject(billboard.billboardImageUrl);

    return new Response(Buffer.from(bytes), {
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": `attachment; filename="${fileName(billboard.name)}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return Response.json(
      { error: "Could not download this image." },
      { status: 502 },
    );
  }
}
