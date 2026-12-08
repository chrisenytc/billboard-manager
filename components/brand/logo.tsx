import { cn } from "@/lib/utils";

/**
 * The app mark. The file is also `app/icon.svg`, which Next.js serves
 * as the favicon, so the sidebar, sign-in page, and browser tab match.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    // The mark is the shared favicon file, not a content photograph.
    // biome-ignore lint/performance/noImgElement: brand mark is the favicon SVG
    <img
      src="/icon.svg"
      alt=""
      width={32}
      height={32}
      className={cn("size-8 shrink-0", className)}
    />
  );
}

export function BrandLockup({
  className,
  markClassName,
  wordmarkClassName,
}: {
  className?: string;
  markClassName?: string;
  wordmarkClassName?: string;
}) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark className={markClassName} />
      <span
        className={cn(
          "bg-linear-to-r from-violet-200 via-cyan-100 to-emerald-200 bg-clip-text text-sm font-semibold tracking-tight text-transparent",
          wordmarkClassName,
        )}
      >
        Billboard Manager
      </span>
    </span>
  );
}
