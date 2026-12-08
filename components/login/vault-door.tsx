"use client";

/**
 * Vault animation played after a successful sign-in.
 *
 * The page navigates when this finishes, so the durations are part of the
 * sign-in flow. Changing them changes how long `/login` stays visible.
 * Order is travel, seal, conceal, then hold.
 */
import {
  GlobeIcon,
  ImageIcon,
  RectangleHorizontalIcon,
  SparklesIcon,
  UsersIcon,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

const travelMs = 2300;
const sealMs = 1500;
const concealMs = 720;
const holdMs = 2000;
const ease = "cubic-bezier(0.45, 0.02, 0.18, 1)";

const doorMarks = {
  left: [
    {
      top: "30%",
      Icon: RectangleHorizontalIcon,
      iconClass: "bg-violet-400/15 text-violet-200 ring-violet-300/35",
    },
    {
      top: "70%",
      Icon: UsersIcon,
      iconClass: "bg-cyan-400/15 text-cyan-200 ring-cyan-300/35",
    },
  ],
  right: [
    {
      top: "30%",
      Icon: ImageIcon,
      iconClass: "bg-amber-400/15 text-amber-200 ring-amber-300/35",
    },
    {
      top: "70%",
      Icon: GlobeIcon,
      iconClass: "bg-emerald-400/15 text-emerald-200 ring-emerald-300/35",
    },
  ],
} as const;

export function VaultDoor({
  direction,
  onDone,
}: {
  direction: "open" | "close";
  onDone: () => void;
}) {
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reduce) {
      onDoneRef.current();
      return;
    }

    if (direction === "close") {
      document.documentElement.style.setProperty(
        "--vault-conceal-ms",
        `${concealMs}ms`,
      );
      document.documentElement.dataset.vaultConceal = "1";
    }

    const total =
      direction === "open"
        ? holdMs + sealMs + travelMs
        : concealMs + travelMs + sealMs + holdMs;
    const doneTimer = window.setTimeout(() => {
      onDoneRef.current();
    }, total);

    return () => {
      window.clearTimeout(doneTimer);
      delete document.documentElement.dataset.vaultConceal;
    };
  }, [direction]);

  return createPortal(
    <div className="fixed inset-0 z-[80] overflow-hidden">
      <output className="sr-only">
        {direction === "open" ? "Opening the vault" : "Closing the vault"}
      </output>
      {direction === "open" ? (
        <div className="absolute inset-0 bg-[#0c0a14] bg-[radial-gradient(90%_70%_at_0%_0%,rgba(167,139,250,0.45),transparent_55%),radial-gradient(80%_60%_at_100%_0%,rgba(34,211,238,0.32),transparent_50%),radial-gradient(70%_55%_at_100%_100%,rgba(52,211,153,0.28),transparent_52%),radial-gradient(60%_50%_at_0%_100%,rgba(251,191,36,0.22),transparent_50%)]" />
      ) : null}
      <VaultPanel side="left" direction={direction} />
      <VaultPanel side="right" direction={direction} />
    </div>,
    document.body,
  );
}

function VaultPanel({
  side,
  direction,
}: {
  side: "left" | "right";
  direction: "open" | "close";
}) {
  const opening = direction === "open";
  const doorName = `${opening ? "vault-open" : "vault-close"}-${side}`;
  const sealName = `${opening ? "vault-seal-open" : "vault-seal-close"}-${side}`;
  const doorDelay = opening ? holdMs + sealMs : concealMs;
  const sealDelay = opening ? holdMs : concealMs + travelMs;

  return (
    <div
      className={cn(
        "absolute inset-y-0 w-[calc(50%+2px)] overflow-hidden border-white/10 bg-[#0c0a14] will-change-transform",
        side === "left" ? "left-0 border-r" : "right-0 border-l",
      )}
      style={{
        animation: `${doorName} ${travelMs}ms ${ease} ${doorDelay}ms both`,
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {side === "left" ? (
          <>
            <div className="absolute -top-24 -left-16 size-96 rounded-full bg-violet-400/35 blur-3xl" />
            <div className="absolute bottom-0 left-1/4 size-80 rounded-full bg-cyan-400/25 blur-3xl" />
            <div className="absolute inset-0 bg-[radial-gradient(90%_80%_at_0%_0%,rgba(167,139,250,0.28),transparent_55%)]" />
          </>
        ) : (
          <>
            <div className="absolute -top-20 -right-12 size-96 rounded-full bg-amber-400/30 blur-3xl" />
            <div className="absolute right-0 bottom-0 size-80 rounded-full bg-emerald-400/30 blur-3xl" />
            <div className="absolute inset-0 bg-[radial-gradient(80%_70%_at_100%_100%,rgba(52,211,153,0.22),transparent_55%)]" />
          </>
        )}
      </div>
      <div
        className={cn(
          "absolute inset-y-0 w-24",
          side === "left"
            ? "right-0 bg-linear-to-l from-violet-400/20 to-transparent"
            : "left-0 bg-linear-to-r from-cyan-400/20 to-transparent",
        )}
      />
      {doorMarks[side].map((mark) => (
        <span
          key={mark.top}
          className={cn(
            "absolute flex size-9 -translate-y-1/2 items-center justify-center rounded-xl ring-1",
            side === "left" ? "right-8" : "left-8",
            mark.iconClass,
          )}
          style={{ top: mark.top }}
        >
          <mark.Icon className="size-4" />
        </span>
      ))}
      <div
        className={cn(
          "absolute top-1/2 size-28 will-change-transform",
          side === "left" ? "right-0" : "left-0",
        )}
        style={{
          animation: `${sealName} ${sealMs}ms ${ease} ${sealDelay}ms both`,
        }}
      >
        <div className="flex size-full items-center justify-center rounded-[1.75rem] bg-linear-to-br from-violet-400/30 via-cyan-400/15 to-emerald-400/25 text-cyan-100 shadow-[0_0_48px_-12px_rgba(34,211,238,0.8)] ring-1 ring-cyan-300/40">
          <SparklesIcon className="size-10" />
        </div>
      </div>
    </div>
  );
}
