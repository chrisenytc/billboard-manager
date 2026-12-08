/**
 * Billboard queries. Status changes and deletion are checked again here,
 * not only in the form, because a stale page can submit an illegal move.
 */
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
import { prepareDatabase } from "./index";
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
    const database = await prepareDatabase();

    const [websiteRows, imageRows] = await Promise.all([
      database
        .select({
          id: websites.id,
          name: websites.name,
          domain: websites.domain,
        })
        .from(websites)
        .orderBy(asc(websites.name)),
      database
        .select({
          id: images.id,
          name: images.name,
          imageUrl: images.imageUrl,
        })
        .from(images)
        .orderBy(asc(images.name)),
    ]);

    return {
      websites: websiteRows,
      images: imageRows,
    };
  },
);

export const listBillboards = cache(async (): Promise<BillboardListItem[]> => {
  await connection();
  const database = await prepareDatabase();

  const rows = await database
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
    .orderBy(desc(billboards.createdAt));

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

async function linkedRecords(websiteId: string, imageId: string) {
  const database = await prepareDatabase();
  const [website] = await database
    .select({ id: websites.id })
    .from(websites)
    .where(eq(websites.id, websiteId));
  const [image] = await database
    .select({ id: images.id })
    .from(images)
    .where(eq(images.id, imageId));

  if (!website) {
    return "Choose a website that still exists.";
  }

  if (!image) {
    return "Choose an image that still exists.";
  }

  return null;
}

/**
 * Records one visit when the billboard exists and is `active`.
 *
 * Missing ids and every other status return `false` and write nothing.
 * This is the public QR endpoint, so it must not require a session.
 *
 * @param billboardId - Billboard primary key from the URL.
 * @returns Whether a visit row was inserted.
 */
export async function registerBillboardVisit(billboardId: string) {
  const id = billboardId.trim();

  if (!id) return false;

  const database = await prepareDatabase();

  return database.transaction(async (tx) => {
    const [billboard] = await tx
      .select({ id: billboards.id })
      .from(billboards)
      .where(and(eq(billboards.id, id), eq(billboards.status, "active")));

    if (!billboard) return false;

    await tx.insert(visits).values({ billboardId: billboard.id });

    return true;
  });
}

export async function billboardSources(websiteId: string, imageId: string) {
  const database = await prepareDatabase();
  const [website] = await database
    .select({ domain: websites.domain })
    .from(websites)
    .where(eq(websites.id, websiteId));
  const [image] = await database
    .select({ imageUrl: images.imageUrl })
    .from(images)
    .where(eq(images.id, imageId));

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

export async function billboardDownload(id: string) {
  const database = await prepareDatabase();
  const [billboard] = await database
    .select({
      name: billboards.name,
      billboardImageUrl: billboards.billboardImageUrl,
    })
    .from(billboards)
    .where(eq(billboards.id, id));

  return billboard ?? null;
}

/**
 * Inserts a billboard that was already composed.
 *
 * The caller generates the id, builds the QR image, and uploads it before
 * this insert. The row always starts as `created`. Passing a new
 * `billboardImageUrl` later is not this function's job.
 *
 * @param input - Fields for the new row, including the stored image URL.
 */
export async function insertBillboard(input: {
  id: string;
  name: string;
  location: string;
  refId: string;
  websiteId: string;
  imageId: string;
  billboardImageUrl: string;
}): Promise<BillboardMutationResult> {
  const refId = input.refId.trim();
  const missing = await linkedRecords(input.websiteId, input.imageId);

  if (!refId) {
    return { ok: false, error: "Enter a reference ID." };
  }

  if (missing) {
    return { ok: false, error: missing };
  }

  const database = await prepareDatabase();
  await database.insert(billboards).values({
    id: input.id,
    refId,
    name: input.name,
    location: input.location,
    websiteId: input.websiteId,
    imageId: input.imageId,
    billboardImageUrl: input.billboardImageUrl,
    status: "created",
  });

  return { ok: true };
}

/**
 * Updates the board fields without touching the composed image.
 *
 * Allowed only while the status is `created` or `paused`. The generated
 * QR image stays as it was on create, even if the website or source image
 * changes.
 *
 * @param id - Billboard primary key.
 * @param input - Replacement name, location, reference, website, and image.
 */
export async function updateBillboardRecord(
  id: string,
  input: {
    name: string;
    location: string;
    refId: string;
    websiteId: string;
    imageId: string;
  },
): Promise<BillboardMutationResult> {
  const refId = input.refId.trim();
  const missing = await linkedRecords(input.websiteId, input.imageId);

  if (!refId) {
    return { ok: false, error: "Enter a reference ID." };
  }

  if (missing) {
    return { ok: false, error: missing };
  }

  const database = await prepareDatabase();

  return database.transaction(async (tx) => {
    const [current] = await tx
      .select({ status: billboards.status })
      .from(billboards)
      .where(eq(billboards.id, id));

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

    const updated = await tx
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
      .returning({ id: billboards.id });

    if (updated.length === 0) {
      return { ok: false, error: "This billboard no longer exists." };
    }

    return { ok: true };
  });
}

/**
 * Moves a billboard to the next legal status.
 *
 * The update matches the status read in the same transaction. Two
 * overlapping requests cannot both apply a move from the same status.
 *
 * @param id - Billboard primary key.
 * @param next - Requested status. Unknown values are rejected.
 */
export async function changeBillboardStatus(
  id: string,
  next: string,
): Promise<BillboardMutationResult> {
  if (!isBillboardStatus(next)) {
    return { ok: false, error: "Choose a valid status." };
  }

  const database = await prepareDatabase();

  return database.transaction(async (tx) => {
    const [current] = await tx
      .select({ status: billboards.status })
      .from(billboards)
      .where(eq(billboards.id, id));

    if (!current) {
      return { ok: false, error: "This billboard no longer exists." };
    }

    if (!nextBillboardStatuses(current.status).includes(next)) {
      return { ok: false, error: statusChangeError(current.status, next) };
    }

    const updated = await tx
      .update(billboards)
      .set({ status: next, updatedAt: new Date() })
      .where(and(eq(billboards.id, id), eq(billboards.status, current.status)))
      .returning({ id: billboards.id });

    if (updated.length === 0) {
      return {
        ok: false,
        error: "This billboard changed. Refresh and try again.",
      };
    }

    return { ok: true };
  });
}

/**
 * Deletes a `created` billboard, its visits, and returns the generated
 * image URL so the caller can remove that object.
 *
 * Active, paused, and completed boards are refused. Visits are not deleted
 * by any other billboard operation.
 *
 * @param id - Billboard primary key.
 */
export async function removeBillboard(
  id: string,
): Promise<BillboardMutationResult> {
  const database = await prepareDatabase();

  return database.transaction(async (tx) => {
    const [current] = await tx
      .select({
        status: billboards.status,
        billboardImageUrl: billboards.billboardImageUrl,
      })
      .from(billboards)
      .where(eq(billboards.id, id));

    if (!current) {
      return { ok: false, error: "This billboard no longer exists." };
    }

    if (!canRemoveBillboard(current.status)) {
      return { ok: false, error: removeBlockedMessage(current.status) };
    }

    await tx.delete(visits).where(eq(visits.billboardId, id));

    const removed = await tx
      .delete(billboards)
      .where(and(eq(billboards.id, id), eq(billboards.status, "created")))
      .returning({ id: billboards.id });

    if (removed.length === 0) {
      return { ok: false, error: "This billboard no longer exists." };
    }

    return { ok: true, billboardImageUrl: current.billboardImageUrl };
  });
}
