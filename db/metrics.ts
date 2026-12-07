import { and, count, eq, gte, lt, sql } from "drizzle-orm";
import { connection } from "next/server";
import { cache } from "react";
import { db } from "./index";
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
  return rows[0]?.value ?? 0;
}

export const getDashboardMetrics = cache(
  async (): Promise<DashboardMetrics> => {
    await connection();

    const { start, end } = currentMonthRange();

    const [activeBillboards, monthlyVisits, imageCount, websiteCount] =
      await Promise.all([
        db
          .select({ value: count() })
          .from(billboards)
          .where(eq(billboards.status, "active")),
        db
          .select({ value: count() })
          .from(visits)
          .where(and(gte(visits.createdAt, start), lt(visits.createdAt, end))),
        db.select({ value: count() }).from(images),
        db.select({ value: count() }).from(websites),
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

export const getYearlyVisits = cache(async (): Promise<YearlyVisits> => {
  await connection();

  const months = lastTwelveMonths();
  const start = months[0]?.start ?? new Date();
  const end = new Date(months.at(-1)?.start ?? start);
  end.setMonth(end.getMonth() + 1);

  const monthKey = sql<string>`strftime('%Y-%m', ${visits.createdAt}, 'unixepoch', 'localtime')`;
  const rows = await db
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
    visits: visitsByMonth.get(month.key) ?? 0,
  }));

  return {
    points,
    total: points.reduce((sum, point) => sum + point.visits, 0),
  };
});
