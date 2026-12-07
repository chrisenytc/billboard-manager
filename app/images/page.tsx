import type { Metadata } from "next";
import { Suspense } from "react";
import { NewImageButton } from "@/components/images/image-dialogs";
import {
  ImagesList,
  ImagesListSkeleton,
} from "@/components/images/images-list";

export const metadata: Metadata = {
  title: "Images",
};

export default function ImagesPage() {
  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Images</h1>
          <p className="text-muted-foreground">
            Artwork ready to put on a billboard.
          </p>
        </div>
        <NewImageButton />
      </div>
      <Suspense fallback={<ImagesListSkeleton />}>
        <ImagesList />
      </Suspense>
    </div>
  );
}
