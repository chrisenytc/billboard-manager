import { and, count, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { connection } from "next/server";
import { cache } from "react";
import { db } from "./index";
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

  const blockingBillboardCount = sql<number>`coalesce(sum(case when ${billboards.id} is not null and ${billboards.status} != 'completed' then 1 else 0 end), 0)`;
  const completedBillboardCount = sql<number>`coalesce(sum(case when ${billboards.status} = 'completed' then 1 else 0 end), 0)`;

  const rows = db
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
    .orderBy(desc(websites.createdAt))
    .all();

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

export function insertWebsite(input: { name: string; domain: string }) {
  db.insert(websites).values(input).run();
}

export function updateWebsiteRecord(
  id: string,
  input: { name: string; domain: string },
) {
  const updated = db
    .update(websites)
    .set({
      name: input.name,
      domain: input.domain,
      updatedAt: new Date(),
    })
    .where(eq(websites.id, id))
    .returning({ id: websites.id })
    .all();

  return updated.length > 0;
}

export function removeWebsite(id: string): RemoveWebsiteResult {
  return db.transaction((tx) => {
    const [blocking] = tx
      .select({ value: count() })
      .from(billboards)
      .where(
        and(eq(billboards.websiteId, id), ne(billboards.status, "completed")),
      )
      .all();

    if (Number(blocking?.value ?? 0) > 0) {
      return { ok: false, error: blockedWebsiteMessage };
    }

    const linked = tx
      .select({
        id: billboards.id,
        billboardImageUrl: billboards.billboardImageUrl,
      })
      .from(billboards)
      .where(eq(billboards.websiteId, id))
      .all();
    const billboardIds = linked.map((row) => row.id);

    if (billboardIds.length > 0) {
      tx.delete(visits).where(inArray(visits.billboardId, billboardIds)).run();
      tx.delete(billboards).where(inArray(billboards.id, billboardIds)).run();
    }

    const removed = tx
      .delete(websites)
      .where(eq(websites.id, id))
      .returning({ id: websites.id })
      .all();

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
