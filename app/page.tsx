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

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <div
        className="vault-piece flex flex-col gap-2"
        style={{ animationDelay: "90ms" }}
      >
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Manage billboards, images, and websites.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="vault-piece" style={{ animationDelay: "180ms" }}>
          <Suspense fallback={<MetricSkeleton tone="violet" />}>
            <ActiveBillboardsMetric />
          </Suspense>
        </div>
        <div className="vault-piece" style={{ animationDelay: "270ms" }}>
          <Suspense fallback={<MetricSkeleton tone="cyan" />}>
            <MonthlyVisitsMetric />
          </Suspense>
        </div>
        <div className="vault-piece" style={{ animationDelay: "360ms" }}>
          <Suspense fallback={<MetricSkeleton tone="amber" />}>
            <ImagesMetric />
          </Suspense>
        </div>
        <div className="vault-piece" style={{ animationDelay: "450ms" }}>
          <Suspense fallback={<MetricSkeleton tone="emerald" />}>
            <WebsitesMetric />
          </Suspense>
        </div>
      </div>
      <div className="vault-piece" style={{ animationDelay: "560ms" }}>
        <Suspense fallback={<VisitsGrowthSkeleton />}>
          <VisitsGrowth />
        </Suspense>
      </div>
    </div>
  );
}
