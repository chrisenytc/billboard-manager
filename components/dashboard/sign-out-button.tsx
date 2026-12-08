"use client";

import { Loader2Icon, LogOutIcon } from "lucide-react";
import { type FormEvent, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { fadeOut } from "@/components/screen-fade";

export function SignOutButton({ action }: { action: () => Promise<void> }) {
  const formRef = useRef<HTMLFormElement>(null);
  const allowSubmit = useRef(false);
  const [closing, setClosing] = useState(false);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    if (allowSubmit.current) return;

    event.preventDefault();
    setClosing(true);
    window.setTimeout(() => {
      allowSubmit.current = true;
      formRef.current?.requestSubmit();
    }, fadeOut());
  }

  return (
    <form ref={formRef} action={action} onSubmit={onSubmit}>
      <SignOutSubmit closing={closing} />
    </form>
  );
}

function SignOutSubmit({ closing }: { closing: boolean }) {
  const { pending } = useFormStatus();
  const busy = closing || pending;

  return (
    <button
      type="submit"
      disabled={busy}
      aria-busy={busy || undefined}
      className="inline-flex h-9 items-center gap-2 rounded-xl px-2 text-sm font-medium text-rose-100/80 transition-colors outline-none hover:bg-rose-400/10 hover:text-rose-50 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-100 max-sm:px-0"
    >
      <span className="flex size-6 items-center justify-center rounded-lg bg-rose-400/15 text-rose-200 ring-1 ring-rose-300/35">
        {busy ? (
          <Loader2Icon className="size-3.5 animate-spin" />
        ) : (
          <LogOutIcon className="size-3.5" />
        )}
      </span>
      <span className="max-sm:sr-only">
        {busy ? "Signing out…" : "Sign out"}
      </span>
    </button>
  );
}
