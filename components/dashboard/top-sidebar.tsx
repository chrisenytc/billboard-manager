"use client";

import {
  GlobeIcon,
  ImageIcon,
  MenuIcon,
  RectangleHorizontalIcon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { BrandLockup } from "@/components/brand/logo";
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

type Menu = (typeof menus)[number];

export function TopSidebar({ account }: { account?: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [openPath, setOpenPath] = useState(pathname);

  if (pathname !== openPath) {
    setOpenPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");

    function closeOnDesktop() {
      if (desktop.matches) setOpen(false);
    }

    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      {open ? (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          className="fixed inset-0 z-30 bg-black/45 lg:hidden"
          onClick={() => setOpen(false)}
        />
      ) : null}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-card/75 backdrop-blur-xl">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute -top-8 -left-8 size-28 rounded-full bg-violet-400/30 blur-3xl" />
          <div className="absolute -top-10 left-1/3 size-28 rounded-full bg-cyan-400/25 blur-3xl" />
          <div className="absolute -top-8 right-1/4 size-24 rounded-full bg-amber-400/25 blur-3xl" />
          <div className="absolute -top-8 -right-6 size-28 rounded-full bg-emerald-400/25 blur-3xl" />
        </div>
        <div className="relative mx-auto flex h-16 w-full max-w-6xl items-center gap-2 px-4">
          <button
            type="button"
            aria-expanded={open}
            aria-controls="app-nav"
            onClick={() => setOpen((current) => !current)}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-foreground/80 transition-colors outline-none hover:bg-white/10 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 lg:hidden"
          >
            {open ? (
              <XIcon className="size-4" />
            ) : (
              <MenuIcon className="size-4" />
            )}
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
          </button>
          <Link href="/" className="shrink-0">
            <BrandLockup wordmarkClassName="max-sm:sr-only" />
          </Link>
          <nav className="hidden items-center gap-1.5 lg:flex">
            {menus.map((menu) => (
              <MenuLink key={menu.href} menu={menu} pathname={pathname} />
            ))}
          </nav>
          {account ? <div className="ml-auto shrink-0">{account}</div> : null}
        </div>
        <nav
          id="app-nav"
          aria-label="Primary"
          className={cn(
            "relative border-t border-white/10 px-3 py-3 lg:hidden",
            !open && "hidden",
          )}
        >
          <ul className="mx-auto grid w-full max-w-6xl gap-1.5 sm:grid-cols-2">
            {menus.map((menu) => (
              <li key={menu.href}>
                <MenuLink
                  menu={menu}
                  pathname={pathname}
                  panel
                  onNavigate={() => setOpen(false)}
                />
              </li>
            ))}
          </ul>
        </nav>
      </header>
    </>
  );
}

function MenuLink({
  menu,
  pathname,
  panel = false,
  onNavigate,
}: {
  menu: Menu;
  pathname: string;
  panel?: boolean;
  onNavigate?: () => void;
}) {
  const active = pathname === menu.href;
  const Icon = menu.Icon;

  return (
    <Link
      href={menu.href}
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
      className={cn(
        "inline-flex items-center font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        panel
          ? "h-12 w-full gap-3 rounded-xl px-3 text-sm"
          : "h-9 gap-2 rounded-xl px-2 text-sm",
        active ? menu.active : menu.idle,
      )}
    >
      <span
        className={cn(
          "flex shrink-0 items-center justify-center rounded-lg ring-1",
          panel ? "size-8" : "size-6",
          menu.iconClass,
        )}
      >
        <Icon className={panel ? "size-4" : "size-3.5"} />
      </span>
      {menu.label}
    </Link>
  );
}
