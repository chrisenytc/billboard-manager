import { GlobeIcon } from "lucide-react";
import type { Metadata } from "next";
import {
  SectionEmptyState,
  WebsitePreview,
} from "@/components/section-empty-state";

export const metadata: Metadata = {
  title: "Websites",
};

export default function WebsitesPage() {
  return (
    <SectionEmptyState
      title="Websites"
      description="Destinations a billboard can send people to."
      emptyTitle="No websites yet"
      emptyDescription="Websites you add will collect here so a billboard can point to them."
      icon={GlobeIcon}
      tone="emerald"
      preview={<WebsitePreview />}
    />
  );
}
