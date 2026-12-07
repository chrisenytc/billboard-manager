import { ImageIcon } from "lucide-react";
import { ImageFrame, ImageRowActions } from "@/components/images/image-dialogs";
import {
  ImagePreview,
  SectionEmptyState,
} from "@/components/section-empty-state";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { type ImageListItem, listImages } from "@/db/images";
import { cn } from "@/lib/utils";

export async function ImagesList() {
  const images = await listImages();

  if (images.length === 0) {
    return (
      <SectionEmptyState
        emptyTitle="No images yet"
        emptyDescription="Use New Image to add the first artwork."
        icon={ImageIcon}
        tone="amber"
        preview={<ImagePreview />}
      />
    );
  }

  return <ImagesTable images={images} />;
}

function ImagesTable({ images }: { images: ImageListItem[] }) {
  return (
    <Card className="gap-0 overflow-hidden bg-[radial-gradient(90%_80%_at_100%_0%,rgba(251,191,36,0.16),transparent_52%)] py-0 ring-amber-400/25">
      <Table className="table-fixed">
        <TableHeader>
          <TableRow>
            <TableHead className="w-20 px-3">Image</TableHead>
            <TableHead className="px-3">Name</TableHead>
            <TableHead className="hidden w-[42%] px-4 sm:table-cell">
              URL
            </TableHead>
            <TableHead className="w-14 px-2 text-right sm:w-28 sm:px-4">
              <span className="sr-only sm:not-sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {images.map((image) => (
            <TableRow key={image.id}>
              <TableCell className="px-3">
                <ImageFrame src={image.imageUrl} alt={image.name} />
              </TableCell>
              <TableCell className="px-3 font-medium whitespace-normal">
                <div className="truncate">{image.name}</div>
                <ImageUrl url={image.imageUrl} className="mt-1 sm:hidden" />
              </TableCell>
              <TableCell className="hidden px-4 sm:table-cell">
                <ImageUrl url={image.imageUrl} />
              </TableCell>
              <TableCell className="px-2 sm:px-4">
                <ImageRowActions image={image} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

function ImageUrl({
  url,
  className,
}: {
  url: string | null;
  className?: string;
}) {
  if (!url) {
    return (
      <span className={cn("text-xs text-muted-foreground", className)}>
        No file
      </span>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className={cn(
        "block truncate font-mono text-xs text-amber-100/80 underline-offset-4 hover:underline",
        className,
      )}
    >
      {url}
    </a>
  );
}

export function ImagesListSkeleton() {
  return (
    <Card className="gap-3 py-4 ring-amber-400/20">
      <Skeleton className="mx-4 h-12 bg-white/10" />
      <Skeleton className="mx-4 h-12 bg-white/10" />
      <Skeleton className="mx-4 h-12 bg-white/10" />
    </Card>
  );
}
