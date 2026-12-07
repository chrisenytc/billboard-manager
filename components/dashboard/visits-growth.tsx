import { TrendingUpIcon } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { getYearlyVisits } from "@/db/metrics";
import { VisitsChart } from "./visits-chart";

const ghostBars = ["28%", "46%", "38%", "62%", "54%", "78%", "48%", "70%"];

export async function VisitsGrowth() {
  const yearlyVisits = await getYearlyVisits();

  return (
    <Card className="bg-[radial-gradient(90%_80%_at_100%_0%,rgba(139,92,246,0.16),transparent_50%),radial-gradient(70%_80%_at_0%_100%,rgba(34,211,238,0.12),transparent_46%)] ring-cyan-400/20">
      <CardHeader>
        <CardTitle>Visit growth</CardTitle>
        <CardDescription>
          Ups and downs across every billboard over the past year.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {yearlyVisits.total === 0 ? (
          <VisitsEmptyState />
        ) : (
          <VisitsChart data={yearlyVisits.points} />
        )}
      </CardContent>
    </Card>
  );
}

function VisitsEmptyState() {
  return (
    <Empty className="min-h-72 justify-between border border-white/10 bg-white/2 py-8">
      <EmptyHeader>
        <EmptyMedia className="size-12 rounded-2xl bg-linear-to-br from-cyan-400/25 to-violet-500/35 text-cyan-100 ring-1 ring-cyan-300/40">
          <TrendingUpIcon className="size-5" />
        </EmptyMedia>
        <EmptyTitle className="text-base">No visits yet</EmptyTitle>
        <EmptyDescription>
          A year of billboard visits will chart here once people start arriving.
        </EmptyDescription>
      </EmptyHeader>
      <div aria-hidden="true" className="flex h-16 w-full items-end gap-2 px-2">
        {ghostBars.map((height) => (
          <div
            key={height}
            className="flex-1 rounded-t-md bg-linear-to-t from-cyan-400/10 to-violet-400/60"
            style={{ height }}
          />
        ))}
      </div>
    </Empty>
  );
}

export function VisitsGrowthSkeleton() {
  return (
    <Card className="bg-[radial-gradient(90%_80%_at_100%_0%,rgba(139,92,246,0.16),transparent_50%),radial-gradient(70%_80%_at_0%_100%,rgba(34,211,238,0.12),transparent_46%)] ring-cyan-400/20">
      <CardHeader>
        <Skeleton className="h-5 w-36 bg-white/10" />
        <Skeleton className="h-4 w-72 bg-white/10" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-72 w-full" />
      </CardContent>
    </Card>
  );
}
