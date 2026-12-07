"use client";

import { Loader2Icon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import {
  type FormEvent,
  startTransition,
  useActionState,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import {
  createWebsite,
  type DeleteWebsiteState,
  deleteWebsite,
  updateWebsite,
  type WebsiteFormState,
} from "@/app/websites/actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { WebsiteListItem } from "@/db/websites";
import {
  type WebsiteFieldErrors,
  websiteDomainMaxLength,
  websiteFieldErrors,
  websiteFormMessage,
  websiteNameMaxLength,
} from "@/lib/website-form";

const emptyFormState: WebsiteFormState = { ok: false };
const emptyDeleteState: DeleteWebsiteState = { ok: false };
const blockedWebsiteMessage =
  "This website is linked to a billboard that is not completed.";

export function NewWebsiteButton() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="bg-emerald-500 text-emerald-950 hover:bg-emerald-400" />
        }
      >
        <PlusIcon />
        New Website
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        {open ? (
          <WebsiteForm
            action={createWebsite}
            mode="create"
            title="New website"
            description="Add a destination a billboard can send people to."
            submitLabel="Create website"
            onSaved={() => setOpen(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

export function WebsiteRowActions({ website }: { website: WebsiteListItem }) {
  const [editing, setEditing] = useState(false);

  return (
    <div className="flex items-center justify-end gap-1">
      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogTrigger
          render={<Button variant="ghost" size="sm" aria-label="Edit" />}
        >
          <PencilIcon />
          <span className="hidden sm:inline">Edit</span>
        </DialogTrigger>
        <DialogContent className="sm:max-w-md">
          {editing ? (
            <WebsiteForm
              action={updateWebsite}
              mode="edit"
              website={website}
              title="Edit website"
              description="Update the name or domain."
              submitLabel="Save changes"
              onSaved={() => setEditing(false)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
      <RemoveWebsiteButton website={website} />
    </div>
  );
}

function WebsiteForm({
  action,
  mode,
  website,
  title,
  description,
  submitLabel,
  onSaved,
}: {
  action: (
    state: WebsiteFormState,
    formData: FormData,
  ) => Promise<WebsiteFormState>;
  mode: "create" | "edit";
  website?: WebsiteListItem;
  title: string;
  description: string;
  submitLabel: string;
  onSaved: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, emptyFormState);
  const [name, setName] = useState(website?.name ?? "");
  const [domain, setDomain] = useState(website?.domain ?? "");
  const [clientErrors, setClientErrors] = useState<WebsiteFieldErrors>({});
  const [validated, setValidated] = useState({ name: false, domain: false });
  const lastNotice = useRef<string | undefined>(undefined);
  const nameId = useId();
  const domainId = useId();
  const nameErrorId = `${nameId}-error`;
  const domainErrorId = `${domainId}-error`;

  useEffect(() => {
    if (!state.noticeId || state.noticeId === lastNotice.current) return;
    lastNotice.current = state.noticeId;

    if (state.ok) {
      const label = name.trim() || "Website";
      toast.success(
        mode === "create" ? `${label} created.` : `${label} updated.`,
      );
      onSaved();
      return;
    }

    toast.error(state.error ?? websiteFormMessage(state.fieldErrors ?? {}));
  }, [state, mode, name, onSaved]);

  function refreshErrors(next: { name: string; domain: string }) {
    const fieldErrors = websiteFieldErrors(next);
    setClientErrors(fieldErrors);
    return fieldErrors;
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const fieldErrors = refreshErrors({ name, domain });
    setValidated({ name: true, domain: true });

    if (fieldErrors.name || fieldErrors.domain) {
      event.preventDefault();
      toast.error(websiteFormMessage(fieldErrors));
    }
  }

  const nameError = validated.name
    ? clientErrors.name
    : state.fieldErrors?.name;
  const domainError = validated.domain
    ? clientErrors.domain
    : state.fieldErrors?.domain;

  return (
    <form action={formAction} className="grid gap-4" onSubmit={onSubmit}>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      {website ? <input type="hidden" name="id" value={website.id} /> : null}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={nameId}>Name</Label>
        <Input
          id={nameId}
          name="name"
          value={name}
          maxLength={websiteNameMaxLength}
          autoFocus
          aria-required="true"
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? nameErrorId : undefined}
          onBlur={() => {
            setValidated((current) => ({ ...current, name: true }));
            refreshErrors({ name, domain });
          }}
          onChange={(event) => {
            const nextName = event.target.value;
            setName(nextName);
            if (validated.name) refreshErrors({ name: nextName, domain });
          }}
        />
        {nameError ? (
          <p id={nameErrorId} className="text-xs text-destructive" role="alert">
            {nameError}
          </p>
        ) : null}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={domainId}>Domain</Label>
        <Input
          id={domainId}
          name="domain"
          value={domain}
          placeholder="example.com"
          maxLength={websiteDomainMaxLength}
          autoComplete="off"
          spellCheck={false}
          aria-required="true"
          aria-invalid={domainError ? true : undefined}
          aria-describedby={domainError ? domainErrorId : undefined}
          onBlur={() => {
            setValidated((current) => ({ ...current, domain: true }));
            refreshErrors({ name, domain });
          }}
          onChange={(event) => {
            const nextDomain = event.target.value;
            setDomain(nextDomain);
            if (validated.domain) refreshErrors({ name, domain: nextDomain });
          }}
        />
        {domainError ? (
          <p
            id={domainErrorId}
            className="text-xs text-destructive"
            role="alert"
          >
            {domainError}
          </p>
        ) : null}
      </div>
      {state.error ? (
        <p className="text-xs text-destructive" role="alert">
          {state.error}
        </p>
      ) : null}
      <DialogFooter>
        <DialogClose
          render={<Button variant="outline" type="button" disabled={pending} />}
        >
          Cancel
        </DialogClose>
        <Button
          type="submit"
          disabled={pending}
          aria-busy={pending || undefined}
          className={pending ? "disabled:opacity-100" : undefined}
        >
          {pending ? <Loader2Icon className="animate-spin" /> : null}
          {pending ? "Saving…" : submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}

function RemoveWebsiteButton({ website }: { website: WebsiteListItem }) {
  const [open, setOpen] = useState(false);

  if (!website.canRemove) {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <span className="inline-flex" title={blockedWebsiteMessage} />
          }
        >
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled
            aria-label="Remove"
            className="text-destructive"
          >
            <Trash2Icon />
            <span className="hidden sm:inline">Remove</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent>{blockedWebsiteMessage}</TooltipContent>
      </Tooltip>
    );
  }

  const completed = website.completedBillboardCount;
  const completedNote =
    completed === 1
      ? " Removing it also removes 1 completed billboard that points here."
      : completed > 1
        ? ` Removing it also removes ${completed} completed billboards that point here.`
        : "";

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Remove"
            className="text-destructive hover:text-destructive"
          />
        }
      >
        <Trash2Icon />
        <span className="hidden sm:inline">Remove</span>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove {website.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            {website.name} ({website.domain}) will be removed.
            {completedNote}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {open ? (
          <DeleteWebsiteForm
            website={website}
            onRemoved={() => setOpen(false)}
          />
        ) : null}
      </AlertDialogContent>
    </AlertDialog>
  );
}

function DeleteWebsiteForm({
  website,
  onRemoved,
}: {
  website: WebsiteListItem;
  onRemoved: () => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setPending(true);
    setError(undefined);

    startTransition(async () => {
      const result = await deleteWebsite(emptyDeleteState, formData);

      if (result.ok) {
        toast.success(`${website.name} removed.`);
        onRemoved();
        return;
      }

      setPending(false);
      setError(result.error);
      toast.error(result.error ?? "Could not remove this website.");
    });
  }

  return (
    <form className="grid gap-4" onSubmit={onSubmit}>
      <input type="hidden" name="id" value={website.id} />
      {error ? (
        <p
          className="text-center text-xs text-destructive sm:text-left"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      <AlertDialogFooter>
        <AlertDialogCancel type="button" disabled={pending}>
          Cancel
        </AlertDialogCancel>
        <AlertDialogAction
          type="submit"
          variant="destructive"
          disabled={pending}
          aria-busy={pending || undefined}
          className={pending ? "disabled:opacity-100" : undefined}
        >
          {pending ? <Loader2Icon className="animate-spin" /> : null}
          {pending ? "Removing…" : "Remove"}
        </AlertDialogAction>
      </AlertDialogFooter>
    </form>
  );
}
