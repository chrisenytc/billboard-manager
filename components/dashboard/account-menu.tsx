import { UserRoundIcon } from "lucide-react";
import { signOut } from "@/app/login/actions";
import { SignOutButton } from "./sign-out-button";

export function AccountMenu({ name }: { name: string }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="inline-flex h-9 max-w-48 items-center gap-2 rounded-xl px-2 text-sm font-medium text-foreground/80 max-sm:px-0">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-violet-400/30 via-cyan-400/15 to-emerald-400/25 text-cyan-100 ring-1 ring-cyan-300/35">
          <UserRoundIcon className="size-3.5" />
        </span>
        <span className="truncate max-sm:sr-only">{name}</span>
      </span>
      <SignOutButton action={signOut} />
    </div>
  );
}
