import { RectangleHorizontalIcon } from "lucide-react";
import { BillboardRow } from "@/components/billboards/billboard-dialogs";
import {
  BillboardPreview,
  SectionEmptyState,
} from "@/components/section-empty-state";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { listBillboardFormOptions, listBillboards } from "@/db/billboards";

export async function BillboardsList() {
  const [billboards, options] = await Promise.all([
    listBillboards(),
    listBillboardFormOptions(),
  ]);

  if (billboards.length === 0) {
    return (
      <SectionEmptyState
        emptyTitle="No billboards yet"
        emptyDescription="Use New Billboard to add the first spot."
        icon={RectangleHorizontalIcon}
        tone="violet"
        preview={<BillboardPreview />}
      />
    );
  }

  return (
    <Card className="gap-0 divide-y divide-white/8 bg-[radial-gradient(90%_80%_at_100%_0%,rgba(167,139,250,0.16),transparent_52%)] py-0 ring-violet-400/25">
      {billboards.map((billboard) => (
        <BillboardRow
          key={billboard.id}
          billboard={billboard}
          options={options}
        />
      ))}
    </Card>
  );
}

export function BillboardsListSkeleton() {
  return (
    <Card className="gap-4 py-5 ring-violet-400/20">
      <Skeleton className="mx-4 h-40 bg-white/10" />
      <Skeleton className="mx-4 h-40 bg-white/10" />
    </Card>
  );
}
