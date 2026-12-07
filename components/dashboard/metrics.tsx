import type { LucideIcon } from "lucide-react";
import {
  EyeIcon,
  GlobeIcon,
  ImageIcon,
  RectangleHorizontalIcon,
} from "lucide-react";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getDashboardMetrics } from "@/db/metrics";
import { cn } from "@/lib/utils";

const tones = {
  violet: {
    surface:
      "bg-[radial-gradient(120%_140%_at_100%_0%,rgba(167,139,250,0.34),transparent_52%),linear-gradient(165deg,rgba(139,92,246,0.16),transparent_42%)] ring-violet-400/35",
    icon: "bg-violet-400/15 text-violet-200 ring-violet-300/30",
    glow: "bg-violet-400/30",
  },
  cyan: {
    surface:
      "bg-[radial-gradient(120%_140%_at_100%_0%,rgba(34,211,238,0.32),transparent_52%),linear-gradient(165deg,rgba(34,211,238,0.14),transparent_42%)] ring-cyan-400/35",
    icon: "bg-cyan-400/15 text-cyan-200 ring-cyan-300/30",
    glow: "bg-cyan-400/30",
  },
  amber: {
    surface:
      "bg-[radial-gradient(120%_140%_at_100%_0%,rgba(251,191,36,0.3),transparent_52%),linear-gradient(165deg,rgba(245,158,11,0.14),transparent_42%)] ring-amber-400/35",
    icon: "bg-amber-400/15 text-amber-200 ring-amber-300/30",
    glow: "bg-amber-400/30",
  },
  emerald: {
    surface:
      "bg-[radial-gradient(120%_140%_at_100%_0%,rgba(52,211,153,0.3),transparent_52%),linear-gradient(165deg,rgba(16,185,129,0.14),transparent_42%)] ring-emerald-400/35",
    icon: "bg-emerald-400/15 text-emerald-200 ring-emerald-300/30",
    glow: "bg-emerald-400/30",
  },
} as const;

function MetricCard({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  tone: keyof typeof tones;
}) {
  const colors = tones[tone];

  return (
    <Card className={cn("relative", colors.surface)}>
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -top-10 -right-8 size-28 rounded-full blur-2xl",
          colors.glow,
        )}
      />
      <CardHeader className="relative">
        <div className="flex items-start justify-between gap-3">
          <CardDescription className="text-foreground/70">
            {label}
          </CardDescription>
          <div
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-xl ring-1",
              colors.icon,
            )}
          >
            <Icon className="size-4" />
          </div>
        </div>
        <CardTitle className="text-4xl font-semibold tracking-tight tabular-nums">
          {value.toLocaleString("en-US")}
        </CardTitle>
      </CardHeader>
    </Card>
  );
}

export async function ActiveBillboardsMetric() {
  const metrics = await getDashboardMetrics();

  return (
    <MetricCard
      label="Active billboards"
      value={metrics.activeBillboards}
      icon={RectangleHorizontalIcon}
      tone="violet"
    />
  );
}

export async function MonthlyVisitsMetric() {
  const metrics = await getDashboardMetrics();

  return (
    <MetricCard
      label={
        metrics.monthlyVisits === 1 ? "Visit this month" : "Visits this month"
      }
      value={metrics.monthlyVisits}
      icon={EyeIcon}
      tone="cyan"
    />
  );
}

export async function ImagesMetric() {
  const metrics = await getDashboardMetrics();

  return (
    <MetricCard
      label="Images"
      value={metrics.images}
      icon={ImageIcon}
      tone="amber"
    />
  );
}

export async function WebsitesMetric() {
  const metrics = await getDashboardMetrics();

  return (
    <MetricCard
      label="Websites"
      value={metrics.websites}
      icon={GlobeIcon}
      tone="emerald"
    />
  );
}

export function MetricSkeleton({ tone }: { tone: keyof typeof tones }) {
  const colors = tones[tone];

  return (
    <Card className={cn("relative", colors.surface)}>
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -top-10 -right-8 size-28 rounded-full blur-2xl",
          colors.glow,
        )}
      />
      <CardHeader className="relative">
        <div className="flex items-start justify-between">
          <Skeleton className="h-4 w-28 bg-white/10" />
          <Skeleton className={cn("size-9 rounded-xl ring-1", colors.icon)} />
        </div>
        <Skeleton className="h-10 w-16 bg-white/10" />
      </CardHeader>
    </Card>
  );
}
