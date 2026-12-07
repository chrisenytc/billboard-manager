import type { Metadata } from "next";
import { Suspense } from "react";
import { NewWebsiteButton } from "@/components/websites/website-dialogs";
import {
  WebsitesList,
  WebsitesListSkeleton,
} from "@/components/websites/websites-list";

export const metadata: Metadata = {
  title: "Websites",
};

export default function WebsitesPage() {
  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Websites</h1>
          <p className="text-muted-foreground">
            Destinations a billboard can send people to.
          </p>
        </div>
        <NewWebsiteButton />
      </div>
      <Suspense fallback={<WebsitesListSkeleton />}>
        <WebsitesList />
      </Suspense>
    </div>
  );
}
