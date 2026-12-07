import { RectangleHorizontalIcon } from "lucide-react";
import type { Metadata } from "next";
import {
  BillboardPreview,
  SectionEmptyState,
} from "@/components/section-empty-state";

export const metadata: Metadata = {
  title: "Billboards",
};

export default function BillboardsPage() {
  return (
    <SectionEmptyState
      title="Billboards"
      description="Outdoor spots that pair an image with a website."
      emptyTitle="No billboards yet"
      emptyDescription="When you add one, it will show up here with its location, image, and website."
      icon={RectangleHorizontalIcon}
      tone="violet"
      preview={<BillboardPreview />}
    />
  );
}
