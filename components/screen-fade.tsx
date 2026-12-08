"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const fadeOutMs = 320;
const fadeInMs = 480;

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Fades the app shell out. Returns how long to wait before navigating.
 */
export function fadeOut() {
  if (reducedMotion()) return 0;

  document.documentElement.dataset.fade = "out";
  return fadeOutMs;
}

/**
 * Fades the shell back in after a route change that followed {@link fadeOut}.
 *
 * The shell stays mounted across navigations, so this watches the path
 * instead of waiting for a remount.
 */
export function ScreenFade() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname) return;

    const root = document.documentElement;

    if (root.dataset.fade !== "out") return;

    if (reducedMotion()) {
      delete root.dataset.fade;
      return;
    }

    root.dataset.fade = "in";
    const timer = window.setTimeout(() => {
      delete root.dataset.fade;
    }, fadeInMs);

    return () => window.clearTimeout(timer);
  }, [pathname]);

  return null;
}
