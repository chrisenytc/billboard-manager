"use client";

import {
  GlobeIcon,
  ImageIcon,
  RectangleHorizontalIcon,
  SparklesIcon,
  UsersIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const menus = [
  {
    href: "/billboards",
    label: "Billboards",
    Icon: RectangleHorizontalIcon,
    active:
      "bg-[radial-gradient(120%_140%_at_100%_0%,rgba(167,139,250,0.38),transparent_55%)] text-violet-50 ring-1 ring-violet-300/40",
    idle: "text-foreground/75 hover:bg-violet-400/10 hover:text-violet-50",
    iconClass: "bg-violet-400/15 text-violet-200 ring-violet-300/35",
  },
  {
    href: "/images",
    label: "Images",
    Icon: ImageIcon,
    active:
      "bg-[radial-gradient(120%_140%_at_100%_0%,rgba(251,191,36,0.34),transparent_55%)] text-amber-50 ring-1 ring-amber-300/40",
    idle: "text-foreground/75 hover:bg-amber-400/10 hover:text-amber-50",
    iconClass: "bg-amber-400/15 text-amber-200 ring-amber-300/35",
  },
  {
    href: "/websites",
    label: "Websites",
    Icon: GlobeIcon,
    active:
      "bg-[radial-gradient(120%_140%_at_100%_0%,rgba(52,211,153,0.34),transparent_55%)] text-emerald-50 ring-1 ring-emerald-300/40",
    idle: "text-foreground/75 hover:bg-emerald-400/10 hover:text-emerald-50",
    iconClass: "bg-emerald-400/15 text-emerald-200 ring-emerald-300/35",
  },
  {
    href: "/users",
    label: "Users",
    Icon: UsersIcon,
    active:
      "bg-[radial-gradient(120%_140%_at_100%_0%,rgba(34,211,238,0.34),transparent_55%)] text-cyan-50 ring-1 ring-cyan-300/40",
    idle: "text-foreground/75 hover:bg-cyan-400/10 hover:text-cyan-50",
    iconClass: "bg-cyan-400/15 text-cyan-200 ring-cyan-300/35",
  },
] as const;

export function TopSidebar({ account }: { account?: ReactNode }) {
  const pathname = usePathname();

  return (
    <header className="vault-piece sticky top-0 z-40 overflow-hidden border-b border-white/10 bg-card/75 backdrop-blur-xl">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-8 -left-8 size-28 rounded-full bg-violet-400/30 blur-3xl" />
        <div className="absolute -top-10 left-1/3 size-28 rounded-full bg-cyan-400/25 blur-3xl" />
        <div className="absolute -top-8 right-1/4 size-24 rounded-full bg-amber-400/25 blur-3xl" />
        <div className="absolute -top-8 -right-6 size-28 rounded-full bg-emerald-400/25 blur-3xl" />
      </div>
      <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3 sm:h-16 sm:flex-row sm:items-center sm:gap-4 sm:py-0">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-xl bg-linear-to-br from-violet-400/30 via-cyan-400/15 to-emerald-400/25 text-cyan-100 ring-1 ring-cyan-300/40">
            <SparklesIcon className="size-4" />
          </span>
          <span className="bg-linear-to-r from-violet-200 via-cyan-100 to-emerald-200 bg-clip-text text-sm font-semibold tracking-tight text-transparent">
            Billboard Manager
          </span>
        </Link>
        <nav className="flex flex-wrap items-center gap-1.5">
          {menus.map((menu) => {
            const active = pathname === menu.href;
            const Icon = menu.Icon;

            return (
              <Link
                key={menu.href}
                href={menu.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center gap-2 rounded-xl px-2 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  active ? menu.active : menu.idle,
                )}
              >
                <span
                  className={cn(
                    "flex size-6 items-center justify-center rounded-lg ring-1",
                    menu.iconClass,
                  )}
                >
                  <Icon className="size-3.5" />
                </span>
                {menu.label}
              </Link>
            );
          })}
        </nav>
        {account ? <div className="sm:ml-auto">{account}</div> : null}
      </div>
    </header>
  );
}
