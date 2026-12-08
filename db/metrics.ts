/**
 * Dashboard aggregates. Counts from Postgres may arrive as strings, so
 * every total is passed through `Number`.
 *
 * The chart groups visit months in UTC. Changing that timezone changes
 * which month a visit near midnight is counted in.
 */
import { and, count, eq, gte, lt, sql } from "drizzle-orm";
import { connection } from "next/server";
import { cache } from "react";
import { prepareDatabase } from "./index";
import { billboards, images, visits, websites } from "./schema";

export type DashboardMetrics = {
  activeBillboards: number;
  monthlyVisits: number;
  images: number;
  websites: number;
};

export type VisitPoint = {
  month: string;
  visits: number;
};

export type YearlyVisits = {
  points: VisitPoint[];
  total: number;
};

function currentMonthRange() {
  const start = new Date();
  start.setDate(1);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setMonth(end.getMonth() + 1);

  return { start, end };
}

function readCount(
  rows: {
    value: number;
  }[],
) {
  return Number(rows[0]?.value ?? 0);
}

/**
 * The four dashboard figures: active boards, visits this month, images,
 * and websites. Do not add a fifth figure without a product change.
 */
export const getDashboardMetrics = cache(
  async (): Promise<DashboardMetrics> => {
    await connection();

    const database = await prepareDatabase();
    const { start, end } = currentMonthRange();

    const [activeBillboards, monthlyVisits, imageCount, websiteCount] =
      await Promise.all([
        database
          .select({ value: count() })
          .from(billboards)
          .where(eq(billboards.status, "active")),
        database
          .select({ value: count() })
          .from(visits)
          .where(and(gte(visits.createdAt, start), lt(visits.createdAt, end))),
        database.select({ value: count() }).from(images),
        database.select({ value: count() }).from(websites),
      ]);

    return {
      activeBillboards: readCount(activeBillboards),
      monthlyVisits: readCount(monthlyVisits),
      images: readCount(imageCount),
      websites: readCount(websiteCount),
    };
  },
);

function lastTwelveMonths(now = new Date()) {
  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  return Array.from({ length: 12 }, (_, index) => {
    const start = new Date(startOfThisMonth);
    start.setMonth(start.getMonth() - (11 - index));
    const key = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}`;

    return {
      key,
      label: start.toLocaleDateString("en-US", { month: "short" }),
      start,
    };
  });
}

/**
 * Visit totals for the last twelve months, including months with zero.
 *
 * Month keys use `to_char(... AT TIME ZONE 'UTC', 'YYYY-MM')`. The labels
 * shown on the chart are separate from those keys.
 */
export const getYearlyVisits = cache(async (): Promise<YearlyVisits> => {
  await connection();

  const database = await prepareDatabase();
  const months = lastTwelveMonths();
  const start = months[0]?.start ?? new Date();
  const end = new Date(months.at(-1)?.start ?? start);
  end.setMonth(end.getMonth() + 1);

  const monthKey = sql<string>`to_char(${visits.createdAt} AT TIME ZONE 'UTC', 'YYYY-MM')`;
  const rows = await database
    .select({
      month: monthKey,
      visits: count(),
    })
    .from(visits)
    .where(and(gte(visits.createdAt, start), lt(visits.createdAt, end)))
    .groupBy(monthKey);

  const visitsByMonth = new Map(rows.map((row) => [row.month, row.visits]));
  const points = months.map((month) => ({
    month: month.label,
    visits: Number(visitsByMonth.get(month.key) ?? 0),
  }));

  return {
    points,
    total: points.reduce((sum, point) => sum + point.visits, 0),
  };
});
