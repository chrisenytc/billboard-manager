import { PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { NewBillboardButton } from "@/components/billboards/billboard-dialogs";
import {
  BillboardsList,
  BillboardsListSkeleton,
} from "@/components/billboards/billboards-list";
import { Button } from "@/components/ui/button";
import { listBillboardFormOptions } from "@/db/billboards";

export const metadata: Metadata = {
  title: "Billboards",
};

export default function BillboardsPage() {
  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Billboards</h1>
          <p className="text-muted-foreground">
            Outdoor spots that pair an image with a website.
          </p>
        </div>
        <Suspense fallback={<NewBillboardFallback />}>
          <CreateBillboard />
        </Suspense>
      </div>
      <Suspense fallback={<BillboardsListSkeleton />}>
        <BillboardsList />
      </Suspense>
    </div>
  );
}

async function CreateBillboard() {
  const options = await listBillboardFormOptions();
  return <NewBillboardButton options={options} />;
}

function NewBillboardFallback() {
  return (
    <Button disabled className="bg-violet-400 text-violet-950">
      <PlusIcon />
      New Billboard
    </Button>
  );
}
