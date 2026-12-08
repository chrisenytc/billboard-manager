"use client";

import {
  GlobeIcon,
  ImageIcon,
  Loader2Icon,
  LockIcon,
  RectangleHorizontalIcon,
  SparklesIcon,
  UserIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  type FormEvent,
  useActionState,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { type SignInState, signIn } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { VaultDoor } from "./vault-door";

const emptyState: SignInState = { ok: false };

const highlights = [
  {
    title: "Billboards",
    detail: "Track every spot from created to completed.",
    Icon: RectangleHorizontalIcon,
    iconClass: "bg-violet-400/15 text-violet-200 ring-violet-300/35",
  },
  {
    title: "Images",
    detail: "Keep the artwork ready for the next board.",
    Icon: ImageIcon,
    iconClass: "bg-amber-400/15 text-amber-200 ring-amber-300/35",
  },
  {
    title: "Websites",
    detail: "Point each board at the right destination.",
    Icon: GlobeIcon,
    iconClass: "bg-emerald-400/15 text-emerald-200 ring-emerald-300/35",
  },
] as const;

export function SignInForm() {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(signIn, emptyState);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const lastNotice = useRef<string | undefined>(undefined);
  const enterApp = useCallback(() => {
    document.documentElement.dataset.vaultReveal = "1";
    window.setTimeout(() => {
      delete document.documentElement.dataset.vaultReveal;
    }, 2800);
    router.push("/");
    router.refresh();
  }, [router]);
  const usernameId = useId();
  const passwordId = useId();

  useEffect(() => {
    if (!state.noticeId || state.noticeId === lastNotice.current) return;
    lastNotice.current = state.noticeId;

    if (!state.ok) {
      toast.error(
        state.error ??
          state.fieldErrors?.username ??
          state.fieldErrors?.password ??
          "Could not sign in.",
      );
    }
  }, [state]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    if (!username.trim() || !password) {
      event.preventDefault();
      toast.error(
        !username.trim() && !password
          ? "Enter a username and password."
          : !username.trim()
            ? "Enter a username."
            : "Enter a password.",
      );
    }
  }

  const usernameError = state.fieldErrors?.username;
  const passwordError = state.fieldErrors?.password;

  return (
    <section className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-white/10 bg-card/80 shadow-[0_30px_80px_-40px_rgba(34,211,238,0.45)] ring-1 ring-white/10 backdrop-blur-xl md:grid-cols-[1.05fr_0.95fr]">
      {state.ok ? <VaultDoor direction="open" onDone={enterApp} /> : null}
      <aside className="relative hidden flex-col justify-between gap-10 overflow-hidden bg-[radial-gradient(90%_80%_at_0%_0%,rgba(167,139,250,0.28),transparent_55%),radial-gradient(80%_70%_at_100%_100%,rgba(34,211,238,0.18),transparent_50%)] p-8 md:flex">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-linear-to-br from-violet-400/30 via-cyan-400/15 to-emerald-400/25 text-cyan-100 ring-1 ring-cyan-300/40">
            <SparklesIcon className="size-4" />
          </span>
          <span className="bg-linear-to-r from-violet-200 via-cyan-100 to-emerald-200 bg-clip-text text-sm font-semibold tracking-tight text-transparent">
            Billboard Manager
          </span>
        </div>
        <div className="flex flex-col gap-3">
          <h1 className="max-w-xs text-3xl font-semibold tracking-tight">
            The outdoor board, in one place.
          </h1>
          <p className="max-w-sm text-sm text-muted-foreground">
            Sign in to follow visits, swap artwork, and send people to the right
            site.
          </p>
        </div>
        <ul className="grid gap-3">
          {highlights.map((item) => (
            <li key={item.title} className="flex items-start gap-3">
              <span
                className={cn(
                  "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl ring-1",
                  item.iconClass,
                )}
              >
                <item.Icon className="size-4" />
              </span>
              <span>
                <span className="block text-sm font-medium">{item.title}</span>
                <span className="block text-xs text-muted-foreground">
                  {item.detail}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </aside>
      <div className="relative flex flex-col justify-center gap-6 p-6 sm:p-8">
        <div className="flex items-center gap-2.5 md:hidden">
          <span className="flex size-8 items-center justify-center rounded-xl bg-linear-to-br from-violet-400/30 via-cyan-400/15 to-emerald-400/25 text-cyan-100 ring-1 ring-cyan-300/40">
            <SparklesIcon className="size-4" />
          </span>
          <span className="text-sm font-semibold tracking-tight">
            Billboard Manager
          </span>
        </div>
        <div className="flex flex-col gap-1.5">
          <h2 className="text-2xl font-semibold tracking-tight">Sign in</h2>
          <p className="text-sm text-muted-foreground">
            Sign in with your account.
          </p>
        </div>
        <form action={formAction} className="grid gap-4" onSubmit={onSubmit}>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={usernameId}>Username</Label>
            <div className="relative">
              <UserIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id={usernameId}
                name="username"
                value={username}
                autoComplete="username"
                autoFocus
                spellCheck={false}
                aria-required="true"
                aria-invalid={usernameError ? true : undefined}
                className="pl-8"
                onChange={(event) => setUsername(event.target.value)}
              />
            </div>
            {usernameError ? (
              <p className="text-xs text-destructive" role="alert">
                {usernameError}
              </p>
            ) : null}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={passwordId}>Password</Label>
            <div className="relative">
              <LockIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id={passwordId}
                name="password"
                type="password"
                value={password}
                autoComplete="current-password"
                aria-required="true"
                aria-invalid={passwordError ? true : undefined}
                className="pl-8"
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
            {passwordError ? (
              <p className="text-xs text-destructive" role="alert">
                {passwordError}
              </p>
            ) : null}
          </div>
          {state.error && !usernameError && !passwordError ? (
            <p className="text-xs text-destructive" role="alert">
              {state.error}
            </p>
          ) : null}
          <Button
            type="submit"
            disabled={pending}
            aria-busy={pending || undefined}
            className={
              pending
                ? "mt-1 bg-linear-to-r from-violet-300 to-cyan-300 text-slate-950 disabled:opacity-100"
                : "mt-1 bg-linear-to-r from-violet-300 to-cyan-300 text-slate-950 hover:from-violet-200 hover:to-cyan-200"
            }
          >
            {pending ? <Loader2Icon className="animate-spin" /> : null}
            {pending ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </div>
    </section>
  );
}
