/**
 * Website queries. Removal is blocked while any linked billboard is not
 * `completed`. Completed boards are deleted with the website.
 */
import { and, count, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { connection } from "next/server";
import { cache } from "react";
import { prepareDatabase } from "./index";
import { billboards, visits, websites } from "./schema";

export type WebsiteListItem = {
  id: string;
  name: string;
  domain: string;
  canRemove: boolean;
  completedBillboardCount: number;
};

export type RemoveWebsiteResult =
  | { ok: true; billboardImageUrls: string[] }
  | {
      ok: false;
      error: string;
    };

const blockedWebsiteMessage =
  "This website is linked to a billboard that is not completed.";

export const listWebsites = cache(async (): Promise<WebsiteListItem[]> => {
  await connection();
  const database = await prepareDatabase();

  const blockingBillboardCount = sql<number>`coalesce(sum(case when ${billboards.id} is not null and ${billboards.status} != 'completed' then 1 else 0 end), 0)`;
  const completedBillboardCount = sql<number>`coalesce(sum(case when ${billboards.status} = 'completed' then 1 else 0 end), 0)`;

  const rows = await database
    .select({
      id: websites.id,
      name: websites.name,
      domain: websites.domain,
      createdAt: websites.createdAt,
      blockingBillboardCount,
      completedBillboardCount,
    })
    .from(websites)
    .leftJoin(billboards, eq(billboards.websiteId, websites.id))
    .groupBy(websites.id, websites.name, websites.domain, websites.createdAt)
    .orderBy(desc(websites.createdAt));

  return rows.map((row) => {
    const blocking = Number(row.blockingBillboardCount ?? 0);
    const completed = Number(row.completedBillboardCount ?? 0);

    return {
      id: row.id,
      name: row.name,
      domain: row.domain,
      canRemove: blocking === 0,
      completedBillboardCount: completed,
    };
  });
});

export async function insertWebsite(input: { name: string; domain: string }) {
  const database = await prepareDatabase();
  await database.insert(websites).values(input);
}

export async function updateWebsiteRecord(
  id: string,
  input: { name: string; domain: string },
) {
  const database = await prepareDatabase();
  const updated = await database
    .update(websites)
    .set({
      name: input.name,
      domain: input.domain,
      updatedAt: new Date(),
    })
    .where(eq(websites.id, id))
    .returning({ id: websites.id });

  return updated.length > 0;
}

/**
 * Deletes a website and the completed billboards that still point at it.
 *
 * Visits for those billboards are deleted first. The returned image URLs
 * are the generated board images the caller must remove from object storage.
 * In-progress billboards block the whole delete.
 *
 * @param id - Website primary key.
 */
export async function removeWebsite(id: string): Promise<RemoveWebsiteResult> {
  const database = await prepareDatabase();

  return database.transaction(async (tx) => {
    const [blocking] = await tx
      .select({ value: count() })
      .from(billboards)
      .where(
        and(eq(billboards.websiteId, id), ne(billboards.status, "completed")),
      );

    if (Number(blocking?.value ?? 0) > 0) {
      return { ok: false, error: blockedWebsiteMessage };
    }

    const linked = await tx
      .select({
        id: billboards.id,
        billboardImageUrl: billboards.billboardImageUrl,
      })
      .from(billboards)
      .where(eq(billboards.websiteId, id));
    const billboardIds = linked.map((row) => row.id);

    if (billboardIds.length > 0) {
      await tx.delete(visits).where(inArray(visits.billboardId, billboardIds));
      await tx.delete(billboards).where(inArray(billboards.id, billboardIds));
    }

    const removed = await tx
      .delete(websites)
      .where(eq(websites.id, id))
      .returning({ id: websites.id });

    if (removed.length === 0) {
      return { ok: false, error: "This website no longer exists." };
    }

    return {
      ok: true,
      billboardImageUrls: linked.flatMap((row) =>
        row.billboardImageUrl ? [row.billboardImageUrl] : [],
      ),
    };
  });
}
