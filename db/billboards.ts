import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { connection } from "next/server";
import { cache } from "react";
import {
  canEditBillboard,
  canRemoveBillboard,
  isBillboardStatus,
  nextBillboardStatuses,
  removeBlockedMessage,
  statusChangeError,
} from "@/lib/billboard-form";
import { db } from "./index";
import {
  type BillboardStatus,
  billboards,
  images,
  visits,
  websites,
} from "./schema";

export type BillboardFormOptions = {
  websites: { id: string; name: string; domain: string }[];
  images: { id: string; name: string; imageUrl: string | null }[];
};

export type BillboardListItem = {
  id: string;
  refId: string;
  name: string;
  location: string;
  status: BillboardStatus;
  imageId: string | null;
  imageName: string | null;
  imageUrl: string | null;
  billboardImageUrl: string | null;
  websiteId: string;
  websiteName: string;
  visitCount: number;
};

export type BillboardMutationResult =
  | { ok: true; billboardImageUrl?: string | null }
  | {
      ok: false;
      error: string;
    };

export const listBillboardFormOptions = cache(
  async (): Promise<BillboardFormOptions> => {
    await connection();

    return {
      websites: db
        .select({
          id: websites.id,
          name: websites.name,
          domain: websites.domain,
        })
        .from(websites)
        .orderBy(asc(websites.name))
        .all(),
      images: db
        .select({
          id: images.id,
          name: images.name,
          imageUrl: images.imageUrl,
        })
        .from(images)
        .orderBy(asc(images.name))
        .all(),
    };
  },
);

export const listBillboards = cache(async (): Promise<BillboardListItem[]> => {
  await connection();

  const rows = db
    .select({
      id: billboards.id,
      refId: billboards.refId,
      name: billboards.name,
      location: billboards.location,
      status: billboards.status,
      imageId: billboards.imageId,
      imageName: images.name,
      imageUrl: images.imageUrl,
      billboardImageUrl: billboards.billboardImageUrl,
      websiteId: billboards.websiteId,
      websiteName: websites.name,
      createdAt: billboards.createdAt,
      visitCount: sql<number>`count(${visits.id})`,
    })
    .from(billboards)
    .innerJoin(websites, eq(websites.id, billboards.websiteId))
    .leftJoin(images, eq(images.id, billboards.imageId))
    .leftJoin(visits, eq(visits.billboardId, billboards.id))
    .groupBy(
      billboards.id,
      billboards.refId,
      billboards.name,
      billboards.location,
      billboards.status,
      billboards.imageId,
      images.name,
      images.imageUrl,
      billboards.billboardImageUrl,
      billboards.websiteId,
      websites.name,
      billboards.createdAt,
    )
    .orderBy(desc(billboards.createdAt))
    .all();

  return rows.map((row) => ({
    id: row.id,
    refId: row.refId,
    name: row.name,
    location: row.location,
    status: row.status,
    imageId: row.imageId,
    imageName: row.imageName,
    imageUrl: row.imageUrl,
    billboardImageUrl: row.billboardImageUrl,
    websiteId: row.websiteId,
    websiteName: row.websiteName,
    visitCount: Number(row.visitCount ?? 0),
  }));
});

function linkedRecords(websiteId: string, imageId: string) {
  const [website] = db
    .select({ id: websites.id })
    .from(websites)
    .where(eq(websites.id, websiteId))
    .all();
  const [image] = db
    .select({ id: images.id })
    .from(images)
    .where(eq(images.id, imageId))
    .all();

  if (!website) {
    return "Choose a website that still exists.";
  }

  if (!image) {
    return "Choose an image that still exists.";
  }

  return null;
}

export function registerBillboardVisit(billboardId: string) {
  const id = billboardId.trim();

  if (!id) return false;

  return db.transaction((tx) => {
    const [billboard] = tx
      .select({ id: billboards.id })
      .from(billboards)
      .where(and(eq(billboards.id, id), eq(billboards.status, "active")))
      .all();

    if (!billboard) return false;

    tx.insert(visits).values({ billboardId: billboard.id }).run();

    return true;
  });
}

export function billboardSources(websiteId: string, imageId: string) {
  const [website] = db
    .select({ domain: websites.domain })
    .from(websites)
    .where(eq(websites.id, websiteId))
    .all();
  const [image] = db
    .select({ imageUrl: images.imageUrl })
    .from(images)
    .where(eq(images.id, imageId))
    .all();

  if (!website) {
    return { ok: false as const, error: "Choose a website that still exists." };
  }

  if (!image?.imageUrl) {
    return { ok: false as const, error: "Choose an image that still exists." };
  }

  return {
    ok: true as const,
    domain: website.domain,
    imageUrl: image.imageUrl,
  };
}

export function billboardDownload(id: string) {
  const [billboard] = db
    .select({
      name: billboards.name,
      billboardImageUrl: billboards.billboardImageUrl,
    })
    .from(billboards)
    .where(eq(billboards.id, id))
    .all();

  return billboard ?? null;
}

export function insertBillboard(input: {
  id: string;
  name: string;
  location: string;
  refId: string;
  websiteId: string;
  imageId: string;
  billboardImageUrl: string;
}): BillboardMutationResult {
  const refId = input.refId.trim();
  const missing = linkedRecords(input.websiteId, input.imageId);

  if (!refId) {
    return { ok: false, error: "Enter a reference ID." };
  }

  if (missing) {
    return { ok: false, error: missing };
  }

  db.insert(billboards)
    .values({
      id: input.id,
      refId,
      name: input.name,
      location: input.location,
      websiteId: input.websiteId,
      imageId: input.imageId,
      billboardImageUrl: input.billboardImageUrl,
      status: "created",
    })
    .run();

  return { ok: true };
}

export function updateBillboardRecord(
  id: string,
  input: {
    name: string;
    location: string;
    refId: string;
    websiteId: string;
    imageId: string;
  },
): BillboardMutationResult {
  const refId = input.refId.trim();
  const missing = linkedRecords(input.websiteId, input.imageId);

  if (!refId) {
    return { ok: false, error: "Enter a reference ID." };
  }

  if (missing) {
    return { ok: false, error: missing };
  }

  return db.transaction((tx) => {
    const [current] = tx
      .select({ status: billboards.status })
      .from(billboards)
      .where(eq(billboards.id, id))
      .all();

    if (!current) {
      return { ok: false, error: "This billboard no longer exists." };
    }

    if (!canEditBillboard(current.status)) {
      return {
        ok: false,
        error:
          current.status === "completed"
            ? "A completed billboard cannot be changed."
            : "A billboard can only be edited while it is created or paused.",
      };
    }

    const updated = tx
      .update(billboards)
      .set({
        name: input.name,
        location: input.location,
        refId,
        websiteId: input.websiteId,
        imageId: input.imageId,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(billboards.id, id),
          inArray(billboards.status, ["created", "paused"]),
        ),
      )
      .returning({ id: billboards.id })
      .all();

    if (updated.length === 0) {
      return { ok: false, error: "This billboard no longer exists." };
    }

    return { ok: true };
  });
}

export function changeBillboardStatus(
  id: string,
  next: string,
): BillboardMutationResult {
  if (!isBillboardStatus(next)) {
    return { ok: false, error: "Choose a valid status." };
  }

  return db.transaction((tx) => {
    const [current] = tx
      .select({ status: billboards.status })
      .from(billboards)
      .where(eq(billboards.id, id))
      .all();

    if (!current) {
      return { ok: false, error: "This billboard no longer exists." };
    }

    if (!nextBillboardStatuses(current.status).includes(next)) {
      return { ok: false, error: statusChangeError(current.status, next) };
    }

    const updated = tx
      .update(billboards)
      .set({ status: next, updatedAt: new Date() })
      .where(and(eq(billboards.id, id), eq(billboards.status, current.status)))
      .returning({ id: billboards.id })
      .all();

    if (updated.length === 0) {
      return {
        ok: false,
        error: "This billboard changed. Refresh and try again.",
      };
    }

    return { ok: true };
  });
}

export function removeBillboard(id: string): BillboardMutationResult {
  return db.transaction((tx) => {
    const [current] = tx
      .select({
        status: billboards.status,
        billboardImageUrl: billboards.billboardImageUrl,
      })
      .from(billboards)
      .where(eq(billboards.id, id))
      .all();

    if (!current) {
      return { ok: false, error: "This billboard no longer exists." };
    }

    if (!canRemoveBillboard(current.status)) {
      return { ok: false, error: removeBlockedMessage(current.status) };
    }

    tx.delete(visits).where(eq(visits.billboardId, id)).run();

    const removed = tx
      .delete(billboards)
      .where(and(eq(billboards.id, id), eq(billboards.status, "created")))
      .returning({ id: billboards.id })
      .all();

    if (removed.length === 0) {
      return { ok: false, error: "This billboard no longer exists." };
    }

    return { ok: true, billboardImageUrl: current.billboardImageUrl };
  });
}
