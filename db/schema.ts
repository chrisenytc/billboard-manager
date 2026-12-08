import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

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
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`)
      .$onUpdate(() => new Date()),
  };
}

export const users = sqliteTable(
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

export const images = sqliteTable("images", {
  id: idColumn(),
  name: text("name").notNull(),
  imageUrl: text("image_url"),
  ...timestampColumns(),
});

export const websites = sqliteTable("websites", {
  id: idColumn(),
  name: text("name").notNull(),
  domain: text("domain").notNull(),
  ...timestampColumns(),
});

export const billboards = sqliteTable(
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

export const visits = sqliteTable(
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
