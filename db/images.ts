/**
 * Image queries. A removed image nulls `billboards.image_id` and does not
 * delete billboards, visits, or generated board images.
 */
import { and, count, desc, eq, ne, sql } from "drizzle-orm";
import { connection } from "next/server";
import { cache } from "react";
import { prepareDatabase } from "./index";
import { billboards, images } from "./schema";

export type ImageListItem = {
  id: string;
  name: string;
  imageUrl: string | null;
  canRemove: boolean;
  completedBillboardCount: number;
};

export type RemoveImageResult =
  | { ok: true; imageUrl: string | null }
  | {
      ok: false;
      error: string;
    };

const blockedImageMessage =
  "This image is used by a billboard that is not completed.";

export const listImages = cache(async (): Promise<ImageListItem[]> => {
  await connection();
  const database = await prepareDatabase();

  const blockingBillboardCount = sql<number>`coalesce(sum(case when ${billboards.id} is not null and ${billboards.status} != 'completed' then 1 else 0 end), 0)`;
  const completedBillboardCount = sql<number>`coalesce(sum(case when ${billboards.status} = 'completed' then 1 else 0 end), 0)`;

  const rows = await database
    .select({
      id: images.id,
      name: images.name,
      imageUrl: images.imageUrl,
      createdAt: images.createdAt,
      blockingBillboardCount,
      completedBillboardCount,
    })
    .from(images)
    .leftJoin(billboards, eq(billboards.imageId, images.id))
    .groupBy(images.id, images.name, images.imageUrl, images.createdAt)
    .orderBy(desc(images.createdAt));

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    imageUrl: row.imageUrl,
    canRemove: Number(row.blockingBillboardCount ?? 0) === 0,
    completedBillboardCount: Number(row.completedBillboardCount ?? 0),
  }));
});

export async function insertImage(input: { name: string; imageUrl: string }) {
  const database = await prepareDatabase();
  await database.insert(images).values(input);
}

/**
 * Deletes the source image when no in-progress billboard still uses it.
 *
 * Completed billboards keep their rows. Their `image_id` becomes null.
 * The returned `imageUrl` is the source object, not `billboard_image_url`.
 *
 * @param id - Image primary key.
 */
export async function removeImageRecord(
  id: string,
): Promise<RemoveImageResult> {
  const database = await prepareDatabase();

  return database.transaction(async (tx) => {
    const [blocking] = await tx
      .select({ value: count() })
      .from(billboards)
      .where(
        and(eq(billboards.imageId, id), ne(billboards.status, "completed")),
      );

    if (Number(blocking?.value ?? 0) > 0) {
      return { ok: false, error: blockedImageMessage };
    }

    const [image] = await tx
      .select({ imageUrl: images.imageUrl })
      .from(images)
      .where(eq(images.id, id));

    if (!image) {
      return { ok: false, error: "This image no longer exists." };
    }

    await tx
      .update(billboards)
      .set({ imageId: null, updatedAt: new Date() })
      .where(eq(billboards.imageId, id));

    const removed = await tx
      .delete(images)
      .where(eq(images.id, id))
      .returning({ id: images.id });

    if (removed.length === 0) {
      return { ok: false, error: "This image no longer exists." };
    }

    return { ok: true, imageUrl: image.imageUrl };
  });
}
