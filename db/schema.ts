/**
 * Postgres tables shared by local development and Neon.
 *
 * Identifiers are text UUIDs generated in the application. Timestamps are
 * `timestamptz`. Status and role values are also enforced with check
 * constraints so a raw query cannot store a value the app does not handle.
 */
import { sql } from "drizzle-orm";
import { check, index, pgTable, text, timestamp } from "drizzle-orm/pg-core";

/**
 * Legal billboard statuses, in lifecycle order.
 *
 * `created` can only become `active`. `active` can become `paused` or
 * `completed`. `paused` can become `active` or `completed`. `completed`
 * is terminal.
 */
export const billboardStatuses = [
  "created",
  "active",
  "paused",
  "completed",
] as const;

export type BillboardStatus = (typeof billboardStatuses)[number];

export const userRoles = ["ADMIN", "USER"] as const;

export type UserRole = (typeof userRoles)[number];

function idColumn() {
  return text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());
}

function timestampColumns() {
  return {
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  };
}

/**
 * Accounts. `username` is unique as stored. Lookups also compare
 * `lower(username)`, so do not rely on the unique index alone for case.
 *
 * `password_hash` is a scrypt string. Older rows may still be a 64-character
 * SHA-256 hex digest until the next successful sign-in upgrades them.
 */
export const users = pgTable(
  "users",
  {
    id: idColumn(),
    name: text("name").notNull(),
    username: text("username").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    role: text("role", { enum: userRoles }).notNull(),
    ...timestampColumns(),
  },
  (table) => [
    check("users_role_check", sql`${table.role} in ('ADMIN', 'USER')`),
  ],
);

/**
 * Source artwork. `image_url` is the public object URL.
 *
 * Deleting an image clears `billboards.image_id`. It does not delete
 * billboards, visits, or a generated board image.
 */
export const images = pgTable("images", {
  id: idColumn(),
  name: text("name").notNull(),
  imageUrl: text("image_url"),
  ...timestampColumns(),
});

/**
 * Destination used when a QR code is composed.
 *
 * Removing a website is allowed only after every linked billboard is
 * `completed`. Those completed boards, their visits, and their generated
 * images are deleted with the website.
 */
export const websites = pgTable("websites", {
  id: idColumn(),
  name: text("name").notNull(),
  domain: text("domain").notNull(),
  ...timestampColumns(),
});

/**
 * A physical board.
 *
 * `image_id` is the source artwork and may be null after that image is
 * removed. `billboard_image_url` is the composed PNG with the QR code. It
 * is written only when the billboard is created. Do not regenerate it on
 * edit and do not backfill it for older rows.
 */
export const billboards = pgTable(
  "billboards",
  {
    id: idColumn(),
    refId: text("ref_id").notNull(),
    imageId: text("image_id").references(() => images.id),
    websiteId: text("website_id")
      .notNull()
      .references(() => websites.id),
    name: text("name").notNull(),
    location: text("location").notNull(),
    billboardImageUrl: text("billboard_image_url"),
    status: text("status", { enum: billboardStatuses })
      .notNull()
      .default("created"),
    ...timestampColumns(),
  },
  (table) => [
    index("billboards_status_idx").on(table.status),
    check(
      "billboards_status_check",
      sql`${table.status} in ('created', 'active', 'paused', 'completed')`,
    ),
  ],
);

/**
 * One row per successful registration.
 *
 * Rows are inserted only for an `active` billboard. They are deleted only
 * when that billboard is deleted.
 */
export const visits = pgTable(
  "visits",
  {
    id: idColumn(),
    billboardId: text("billboard_id")
      .notNull()
      .references(() => billboards.id),
    ...timestampColumns(),
  },
  (table) => [
    index("visits_billboard_id_idx").on(table.billboardId),
    index("visits_created_at_idx").on(table.createdAt),
  ],
);
