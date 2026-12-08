import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { cn } from "@/lib/utils";

const tones = {
  violet: {
    card: "bg-[radial-gradient(90%_70%_at_100%_0%,rgba(167,139,250,0.22),transparent_52%),radial-gradient(70%_80%_at_0%_100%,rgba(139,92,246,0.16),transparent_48%)] ring-violet-400/30",
    glow: "bg-violet-400/30",
    media:
      "bg-linear-to-br from-violet-400/35 to-fuchsia-500/20 text-violet-100 ring-violet-300/40",
  },
  amber: {
    card: "bg-[radial-gradient(90%_70%_at_100%_0%,rgba(251,191,36,0.2),transparent_52%),radial-gradient(70%_80%_at_0%_100%,rgba(245,158,11,0.14),transparent_48%)] ring-amber-400/30",
    glow: "bg-amber-400/25",
    media:
      "bg-linear-to-br from-amber-300/40 to-orange-500/20 text-amber-50 ring-amber-200/40",
  },
  emerald: {
    card: "bg-[radial-gradient(90%_70%_at_100%_0%,rgba(52,211,153,0.2),transparent_52%),radial-gradient(70%_80%_at_0%_100%,rgba(16,185,129,0.14),transparent_48%)] ring-emerald-400/30",
    glow: "bg-emerald-400/25",
    media:
      "bg-linear-to-br from-emerald-300/35 to-teal-500/20 text-emerald-50 ring-emerald-200/40",
  },
  cyan: {
    card: "bg-[radial-gradient(90%_70%_at_100%_0%,rgba(34,211,238,0.2),transparent_52%),radial-gradient(70%_80%_at_0%_100%,rgba(6,182,212,0.14),transparent_48%)] ring-cyan-400/30",
    glow: "bg-cyan-400/25",
    media:
      "bg-linear-to-br from-cyan-300/35 to-sky-500/20 text-cyan-50 ring-cyan-200/40",
  },
} as const;

export function SectionEmptyState({
  title,
  description,
  emptyTitle,
  emptyDescription,
  icon: Icon,
  tone,
  preview,
  action,
}: {
  title?: string;
  description?: string;
  emptyTitle: string;
  emptyDescription: string;
  icon: LucideIcon;
  tone: keyof typeof tones;
  preview: ReactNode;
  action?: ReactNode;
}) {
  const colors = tones[tone];

  return (
    <div className="flex flex-1 flex-col gap-6">
      {title ? (
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="text-muted-foreground">{description}</p>
        </div>
      ) : null}
      <Card className={cn("relative min-h-[32rem] flex-1", colors.card)}>
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -top-16 -right-10 size-48 rounded-full blur-3xl",
            colors.glow,
          )}
        />
        <Empty className="relative flex-1 px-6 py-12">
          <EmptyHeader className="max-w-md">
            <EmptyMedia
              className={cn(
                "size-12 rounded-2xl ring-1 [&_svg]:size-5",
                colors.media,
              )}
            >
              <Icon />
            </EmptyMedia>
            <EmptyTitle className="text-base">{emptyTitle}</EmptyTitle>
            <EmptyDescription>{emptyDescription}</EmptyDescription>
          </EmptyHeader>
          {action}
          {preview}
        </Empty>
      </Card>
    </div>
  );
}

export function BillboardPreview() {
  return (
    <div aria-hidden="true" className="mt-10 w-full max-w-sm">
      <div className="rounded-2xl border border-violet-300/25 bg-white/4 p-2 shadow-[0_24px_50px_-28px_rgba(167,139,250,0.9)]">
        <div className="relative h-28 overflow-hidden rounded-xl bg-linear-to-br from-violet-300/50 via-fuchsia-400/20 to-transparent">
          <div className="absolute inset-y-5 left-4 w-[46%] rounded-lg bg-white/12" />
          <div className="absolute right-4 bottom-4 left-[58%] h-2 rounded-full bg-white/30" />
          <div className="absolute right-8 bottom-8 left-[58%] h-2 rounded-full bg-white/15" />
        </div>
      </div>
      <div className="mx-auto flex w-[68%] justify-between px-6">
        <div className="h-8 w-1.5 rounded-b-full bg-linear-to-b from-violet-200/50 to-violet-300/10" />
        <div className="h-8 w-1.5 rounded-b-full bg-linear-to-b from-violet-200/50 to-violet-300/10" />
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {["Created", "Active", "Paused"].map((status) => (
          <span
            key={status}
            className="rounded-full bg-violet-400/15 px-2.5 py-1 text-xs text-violet-100/80 ring-1 ring-violet-300/25"
          >
            {status}
          </span>
        ))}
      </div>
    </div>
  );
}

const imageFrames = [
  "h-24 w-[4.5rem] -rotate-6 opacity-70",
  "h-32 w-28",
  "h-24 w-[4.5rem] rotate-6 opacity-70",
];

export function ImagePreview() {
  return (
    <div
      aria-hidden="true"
      className="mt-10 flex items-end justify-center gap-3"
    >
      {imageFrames.map((frame) => (
        <div
          key={frame}
          className={cn(
            "rounded-xl border border-amber-200/25 bg-white/5 p-1.5 shadow-[0_18px_40px_-24px_rgba(251,191,36,0.9)]",
            frame,
          )}
        >
          <div className="size-full rounded-lg bg-linear-to-br from-amber-200/55 via-orange-300/20 to-transparent" />
        </div>
      ))}
    </div>
  );
}

export function WebsitePreview() {
  return (
    <div
      aria-hidden="true"
      className="mt-10 w-full max-w-sm overflow-hidden rounded-2xl border border-emerald-300/25 bg-white/4 shadow-[0_24px_50px_-28px_rgba(52,211,153,0.85)]"
    >
      <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-2.5">
        <span className="size-2 rounded-full bg-emerald-300/50" />
        <span className="size-2 rounded-full bg-emerald-300/30" />
        <span className="size-2 rounded-full bg-emerald-300/15" />
        <div className="ml-2 h-5 flex-1 rounded-md bg-white/8" />
      </div>
      <div className="flex flex-col gap-2 p-4">
        <div className="h-3 w-2/3 rounded-full bg-emerald-200/30" />
        <div className="h-2 w-full rounded-full bg-white/10" />
        <div className="h-2 w-5/6 rounded-full bg-white/8" />
        <div className="mt-2 h-16 rounded-lg bg-linear-to-br from-emerald-300/35 to-transparent" />
      </div>
    </div>
  );
}

export function UserPreview() {
  return (
    <div
      aria-hidden="true"
      className="mt-10 w-full max-w-sm overflow-hidden rounded-2xl border border-cyan-300/25 bg-white/4 shadow-[0_24px_50px_-28px_rgba(34,211,238,0.85)]"
    >
      {[
        ["Administrator", "Admin"],
        ["Casey", "User"],
      ].map(([name, role]) => (
        <div
          key={name}
          className="flex items-center justify-between border-b border-white/8 px-4 py-3 last:border-b-0"
        >
          <div className="flex items-center gap-3">
            <span className="size-8 rounded-full bg-cyan-300/25 ring-1 ring-cyan-200/30" />
            <span className="h-2.5 w-24 rounded-full bg-white/20" />
          </div>
          <span className="rounded-full bg-cyan-400/15 px-2 py-0.5 text-[10px] text-cyan-50 ring-1 ring-cyan-300/30">
            {role}
          </span>
          <span className="sr-only">{name}</span>
        </div>
      ))}
    </div>
  );
}
