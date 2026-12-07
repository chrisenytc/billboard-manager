import { ImageIcon } from "lucide-react";
import type { Metadata } from "next";
import {
  ImagePreview,
  SectionEmptyState,
} from "@/components/section-empty-state";

export const metadata: Metadata = {
  title: "Images",
};

export default function ImagesPage() {
  return (
    <SectionEmptyState
      title="Images"
      description="Artwork ready to put on a billboard."
      emptyTitle="No images yet"
      emptyDescription="Images you add will collect here, ready to place on a billboard."
      icon={ImageIcon}
      tone="amber"
      preview={<ImagePreview />}
    />
  );
}
