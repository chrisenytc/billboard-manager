import { GlobeIcon } from "lucide-react";
import {
  SectionEmptyState,
  WebsitePreview,
} from "@/components/section-empty-state";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { listWebsites } from "@/db/websites";
import { WebsitesTable } from "./websites-table";

export async function WebsitesList() {
  const websites = await listWebsites();

  if (websites.length === 0) {
    return (
      <SectionEmptyState
        emptyTitle="No websites yet"
        emptyDescription="Use New Website to add the first destination."
        icon={GlobeIcon}
        tone="emerald"
        preview={<WebsitePreview />}
      />
    );
  }

  return <WebsitesTable websites={websites} />;
}

export function WebsitesListSkeleton() {
  return (
    <Card className="gap-3 py-4 ring-emerald-400/20">
      <Skeleton className="mx-4 h-8 bg-white/10" />
      <Skeleton className="mx-4 h-8 bg-white/10" />
      <Skeleton className="mx-4 h-8 bg-white/10" />
    </Card>
  );
}
