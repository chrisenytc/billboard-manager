import type { Metadata } from "next";
import { Suspense } from "react";
import {
  ActiveBillboardsMetric,
  ImagesMetric,
  MetricSkeleton,
  MonthlyVisitsMetric,
  WebsitesMetric,
} from "@/components/dashboard/metrics";
import {
  VisitsGrowth,
  VisitsGrowthSkeleton,
} from "@/components/dashboard/visits-growth";

// The title template lives on the root layout, and that template applies
// only to child routes. This page sets the full title so the tab matches
// the other pages.
export const metadata: Metadata = {
  title: { absolute: "Dashboard · Billboard Manager" },
};

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Manage billboards, images, and websites.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Suspense fallback={<MetricSkeleton tone="violet" />}>
          <ActiveBillboardsMetric />
        </Suspense>
        <Suspense fallback={<MetricSkeleton tone="cyan" />}>
          <MonthlyVisitsMetric />
        </Suspense>
        <Suspense fallback={<MetricSkeleton tone="amber" />}>
          <ImagesMetric />
        </Suspense>
        <Suspense fallback={<MetricSkeleton tone="emerald" />}>
          <WebsitesMetric />
        </Suspense>
      </div>
      <Suspense fallback={<VisitsGrowthSkeleton />}>
        <VisitsGrowth />
      </Suspense>
    </div>
  );
}
