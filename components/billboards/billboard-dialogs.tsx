"use client";

import {
  CheckIcon,
  ChevronDownIcon,
  CircleCheckIcon,
  CirclePlayIcon,
  CopyIcon,
  DownloadIcon,
  Loader2Icon,
  PauseIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import {
  type FormEvent,
  type ReactNode,
  startTransition,
  useActionState,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import {
  type BillboardActionState,
  type BillboardFormState,
  createBillboard,
  deleteBillboard,
  setBillboardStatus,
  updateBillboard,
} from "@/app/billboards/actions";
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
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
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
import type { BillboardFormOptions, BillboardListItem } from "@/db/billboards";
import type { BillboardStatus } from "@/db/schema";
import {
  type BillboardFieldErrors,
  billboardFieldErrors,
  billboardFormMessage,
  billboardLocationMaxLength,
  billboardNameMaxLength,
  billboardRefIdMaxLength,
  billboardStatusAction,
  billboardStatusLabel,
  canEditBillboard,
  canRemoveBillboard,
  editBlockedMessage,
  nextBillboardStatuses,
  removeBlockedMessage,
} from "@/lib/billboard-form";
import { cn } from "@/lib/utils";
import { visitCountLabel } from "@/lib/visit-count";

const emptyFormState: BillboardFormState = { ok: false };
const emptyDeleteState: BillboardActionState = { ok: false };

const statusBadgeClass: Record<BillboardStatus, string> = {
  created: "bg-violet-400/15 text-violet-100 ring-1 ring-violet-300/40",
  active: "bg-emerald-400/15 text-emerald-100 ring-1 ring-emerald-300/40",
  paused: "bg-amber-400/15 text-amber-100 ring-1 ring-amber-300/40",
  completed: "bg-zinc-400/15 text-zinc-200 ring-1 ring-zinc-300/30",
};

const selectClassName =
  "h-8 w-full appearance-none rounded-lg border border-input bg-transparent px-2.5 pr-8 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40";

export function NewBillboardButton({
  options,
}: {
  options: BillboardFormOptions;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="bg-violet-400 text-violet-950 hover:bg-violet-300" />
        }
      >
        <PlusIcon />
        New Billboard
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100%-2rem)] overflow-y-auto sm:max-w-lg">
        {open ? (
          <BillboardForm
            action={createBillboard}
            options={options}
            title="New billboard"
            description="Pair artwork with a website at a location."
            submitLabel="Create billboard"
            onSaved={() => setOpen(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

export function BillboardRow({
  billboard,
  options,
}: {
  billboard: BillboardListItem;
  options: BillboardFormOptions;
}) {
  return (
    <article className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-5">
      <div className="min-w-0">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold tracking-tight">
            {billboard.name}
          </h2>
          <BillboardStatusBadge status={billboard.status} />
        </div>
        <p className="text-sm text-muted-foreground">{billboard.location}</p>
        <div className="mt-3 mb-4 grid gap-1">
          <CopyValue label="Billboard ID" value={billboard.id} />
          <CopyValue label="Reference ID" value={billboard.refId} />
        </div>
        <BillboardSign
          imageUrl={billboard.billboardImageUrl ?? billboard.imageUrl}
          alt={billboard.imageName ?? billboard.name}
          visitCount={billboard.visitCount}
          expandable
        />
      </div>
      <BillboardActions billboard={billboard} options={options} />
    </article>
  );
}

async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    return;
  } catch {
    const area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.focus();
    area.select();
    const copied = document.execCommand("copy");
    area.remove();
    if (!copied) throw new Error("Could not copy.");
  }
}

function CopyValue({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => window.clearTimeout(resetTimer.current);
  }, []);

  async function onCopy() {
    try {
      await copyText(value);
      setCopied(true);
      toast.success(`${label} copied.`);
      window.clearTimeout(resetTimer.current);
      resetTimer.current = window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error(`Could not copy the ${label}.`);
    }
  }

  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <span className="shrink-0 text-xs text-muted-foreground">{label}</span>
      <code
        className="min-w-0 truncate font-mono text-xs text-foreground/80"
        title={value}
      >
        {value}
      </code>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        className="shrink-0 text-muted-foreground"
        aria-label={`Copy ${label}`}
        onClick={() => void onCopy()}
      >
        {copied ? <CheckIcon /> : <CopyIcon />}
      </Button>
    </div>
  );
}

export function BillboardStatusBadge({ status }: { status: BillboardStatus }) {
  return (
    <Badge className={statusBadgeClass[status]}>
      {billboardStatusLabel[status]}
    </Badge>
  );
}

export function BillboardSign({
  imageUrl,
  alt,
  visitCount,
  expandable = false,
}: {
  imageUrl: string | null;
  alt: string;
  visitCount: number | null;
  expandable?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [measured, setMeasured] = useState<{
    url: string;
    width: number;
    height: number;
  } | null>(null);
  const showImage = Boolean(imageUrl) && !failed;
  const canExpand = expandable && showImage;
  const size = measured?.url === imageUrl ? measured : null;
  const horizontal = size !== null && size.width > size.height;

  function rememberSize(image: HTMLImageElement) {
    if (!imageUrl || image.naturalWidth === 0 || image.naturalHeight === 0) {
      return;
    }
    setMeasured((current) =>
      current?.url === imageUrl &&
      current.width === image.naturalWidth &&
      current.height === image.naturalHeight
        ? current
        : {
            url: imageUrl,
            width: image.naturalWidth,
            height: image.naturalHeight,
          },
    );
  }

  const face = (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl",
        horizontal ? "w-full" : "h-32",
        showImage
          ? "bg-black/55"
          : "bg-linear-to-br from-violet-300/45 via-fuchsia-400/20 to-transparent",
      )}
      style={
        horizontal && size
          ? { aspectRatio: `${size.width} / ${size.height}` }
          : undefined
      }
    >
      {showImage ? (
        // Stored files are served by object storage, outside the image optimizer.
        // biome-ignore lint/performance/noImgElement: billboard artwork comes from object storage
        <img
          ref={(node) => {
            if (node?.complete) rememberSize(node);
          }}
          src={imageUrl ?? undefined}
          alt={canExpand ? "" : alt}
          className="absolute inset-0 size-full object-contain"
          onLoad={(event) => rememberSize(event.currentTarget)}
          onError={() => setFailed(true)}
        />
      ) : null}
      {visitCount === null ? null : (
        <span className="absolute right-2 bottom-2 rounded-full bg-black/60 px-2 py-1 text-xs font-medium text-white ring-1 ring-white/15">
          {visitCountLabel(visitCount)}
        </span>
      )}
    </div>
  );

  return (
    <div className="w-full max-w-sm">
      <div className="rounded-2xl border border-violet-300/25 bg-white/4 p-2 shadow-[0_24px_50px_-28px_rgba(167,139,250,0.9)]">
        {canExpand ? (
          <button
            type="button"
            className="block w-full cursor-pointer rounded-xl text-left outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
            aria-label={`View ${alt}`}
            onClick={() => setOpen(true)}
          >
            {face}
          </button>
        ) : (
          face
        )}
      </div>
      <div className="mx-auto flex w-[68%] justify-between px-6">
        <div className="h-8 w-1.5 rounded-b-full bg-linear-to-b from-violet-200/50 to-violet-300/10" />
        <div className="h-8 w-1.5 rounded-b-full bg-linear-to-b from-violet-200/50 to-violet-300/10" />
      </div>
      {canExpand ? (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="max-h-[calc(100%-2rem)] w-fit max-w-[calc(100%-2rem)] overflow-auto p-3 pt-12 sm:max-w-5xl">
            <DialogHeader className="sr-only">
              <DialogTitle>{alt}</DialogTitle>
              <DialogDescription>
                Full image without cropping.
              </DialogDescription>
            </DialogHeader>
            {/* biome-ignore lint/performance/noImgElement: billboard artwork comes from object storage */}
            <img
              src={imageUrl ?? undefined}
              alt={alt}
              className="mx-auto block max-h-[calc(100vh-8rem)] max-w-full object-contain"
            />
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}

function BillboardForm({
  action,
  billboard,
  options,
  title,
  description,
  submitLabel,
  onSaved,
}: {
  action: (
    state: BillboardFormState,
    formData: FormData,
  ) => Promise<BillboardFormState>;
  billboard?: BillboardListItem;
  options: BillboardFormOptions;
  title: string;
  description: string;
  submitLabel: string;
  onSaved: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, emptyFormState);
  const [name, setName] = useState(billboard?.name ?? "");
  const [location, setLocation] = useState(billboard?.location ?? "");
  const [refId, setRefId] = useState(billboard?.refId ?? "");
  const [websiteId, setWebsiteId] = useState(billboard?.websiteId ?? "");
  const [imageId, setImageId] = useState(billboard?.imageId ?? "");
  const [clientErrors, setClientErrors] = useState<BillboardFieldErrors>({});
  const [validated, setValidated] = useState({
    name: false,
    location: false,
    refId: false,
    websiteId: false,
    imageId: false,
  });
  const lastNotice = useRef<string | undefined>(undefined);
  const nameId = useId();
  const locationId = useId();
  const refIdFieldId = useId();
  const websiteFieldId = useId();
  const imageFieldId = useId();

  useEffect(() => {
    if (!state.noticeId || state.noticeId === lastNotice.current) return;
    lastNotice.current = state.noticeId;

    if (state.ok) {
      const label = name.trim() || "Billboard";
      toast.success(billboard ? `${label} updated.` : `${label} created.`);
      onSaved();
      return;
    }

    toast.error(state.error ?? billboardFormMessage(state.fieldErrors ?? {}));
  }, [state, name, billboard, onSaved]);

  function currentErrors(next?: {
    name?: string;
    location?: string;
    refId?: string;
    websiteId?: string;
    imageId?: string;
  }) {
    return billboardFieldErrors({
      name: next?.name ?? name,
      location: next?.location ?? location,
      refId: next?.refId ?? refId,
      websiteId: next?.websiteId ?? websiteId,
      imageId: next?.imageId ?? imageId,
    });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    // A form action resets the fields after the server responds, including
    // when creation fails. Submit from here so the entered values stay.
    event.preventDefault();
    const fieldErrors = currentErrors();
    setClientErrors(fieldErrors);
    setValidated({
      name: true,
      location: true,
      refId: true,
      websiteId: true,
      imageId: true,
    });

    if (
      fieldErrors.name ||
      fieldErrors.location ||
      fieldErrors.refId ||
      fieldErrors.websiteId ||
      fieldErrors.imageId
    ) {
      toast.error(billboardFormMessage(fieldErrors));
      return;
    }

    formAction(new FormData(event.currentTarget));
  }

  const nameError = validated.name
    ? clientErrors.name
    : state.fieldErrors?.name;
  const locationError = validated.location
    ? clientErrors.location
    : state.fieldErrors?.location;
  const refIdError = validated.refId
    ? clientErrors.refId
    : state.fieldErrors?.refId;
  const websiteError = validated.websiteId
    ? clientErrors.websiteId
    : state.fieldErrors?.websiteId;
  const imageError = validated.imageId
    ? clientErrors.imageId
    : state.fieldErrors?.imageId;
  const selectedImage = options.images.find((image) => image.id === imageId);

  return (
    <form className="grid gap-4" onSubmit={onSubmit}>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      {billboard ? (
        <input type="hidden" name="id" value={billboard.id} />
      ) : null}
      <Field
        id={nameId}
        label="Name"
        error={nameError}
        errorId={`${nameId}-error`}
      >
        <Input
          id={nameId}
          name="name"
          value={name}
          maxLength={billboardNameMaxLength}
          autoFocus
          aria-required="true"
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? `${nameId}-error` : undefined}
          onBlur={() => {
            setValidated((current) => ({ ...current, name: true }));
            setClientErrors(currentErrors());
          }}
          onChange={(event) => {
            const nextName = event.target.value;
            setName(nextName);
            if (validated.name)
              setClientErrors(currentErrors({ name: nextName }));
          }}
        />
      </Field>
      <Field
        id={locationId}
        label="Location"
        error={locationError}
        errorId={`${locationId}-error`}
      >
        <Input
          id={locationId}
          name="location"
          value={location}
          maxLength={billboardLocationMaxLength}
          aria-required="true"
          aria-invalid={locationError ? true : undefined}
          aria-describedby={locationError ? `${locationId}-error` : undefined}
          onBlur={() => {
            setValidated((current) => ({ ...current, location: true }));
            setClientErrors(currentErrors());
          }}
          onChange={(event) => {
            const nextLocation = event.target.value;
            setLocation(nextLocation);
            if (validated.location) {
              setClientErrors(currentErrors({ location: nextLocation }));
            }
          }}
        />
      </Field>
      <Field
        id={refIdFieldId}
        label="Reference ID"
        error={refIdError}
        errorId={`${refIdFieldId}-error`}
      >
        <Input
          id={refIdFieldId}
          name="refId"
          value={refId}
          maxLength={billboardRefIdMaxLength}
          aria-required="true"
          aria-invalid={refIdError ? true : undefined}
          aria-describedby={refIdError ? `${refIdFieldId}-error` : undefined}
          onBlur={() => {
            setValidated((current) => ({ ...current, refId: true }));
            setClientErrors(currentErrors());
          }}
          onChange={(event) => {
            const nextRefId = event.target.value;
            setRefId(nextRefId);
            if (validated.refId) {
              setClientErrors(currentErrors({ refId: nextRefId }));
            }
          }}
        />
      </Field>
      <Field
        id={websiteFieldId}
        label="Website"
        error={websiteError}
        errorId={`${websiteFieldId}-error`}
        hint={
          options.websites.length === 0
            ? "Add a website before creating a billboard."
            : undefined
        }
      >
        <NativeSelect
          id={websiteFieldId}
          name="websiteId"
          value={websiteId}
          invalid={Boolean(websiteError)}
          describedBy={websiteError ? `${websiteFieldId}-error` : undefined}
          placeholder="Choose a website"
          onChange={(nextWebsiteId) => {
            setWebsiteId(nextWebsiteId);
            setValidated((current) => ({ ...current, websiteId: true }));
            setClientErrors(currentErrors({ websiteId: nextWebsiteId }));
          }}
        >
          {options.websites.map((website) => (
            <option key={website.id} value={website.id}>
              {website.name} · {website.domain}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field
        id={imageFieldId}
        label="Image"
        error={imageError}
        errorId={`${imageFieldId}-error`}
        hint={
          options.images.length === 0
            ? "Add an image before creating a billboard."
            : undefined
        }
      >
        <NativeSelect
          id={imageFieldId}
          name="imageId"
          value={imageId}
          invalid={Boolean(imageError)}
          describedBy={imageError ? `${imageFieldId}-error` : undefined}
          placeholder="Choose an image"
          onChange={(nextImageId) => {
            setImageId(nextImageId);
            setValidated((current) => ({ ...current, imageId: true }));
            setClientErrors(currentErrors({ imageId: nextImageId }));
          }}
        >
          {options.images.map((image) => (
            <option key={image.id} value={image.id}>
              {image.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      {selectedImage ? (
        <figure className="mx-auto flex w-full max-w-sm flex-col items-center gap-3 px-4 py-6">
          <figcaption className="text-sm text-muted-foreground">
            Preview of the billboard
          </figcaption>
          <BillboardSign
            imageUrl={selectedImage.imageUrl}
            alt={selectedImage.name}
            visitCount={null}
          />
        </figure>
      ) : null}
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

const actionButtonClass = "w-full justify-start";

const statusActionClass: Record<BillboardStatus, string> = {
  created: "",
  active:
    "border-emerald-400/35 bg-emerald-400/15 text-emerald-50 hover:bg-emerald-400/25 dark:border-emerald-400/35 dark:bg-emerald-400/15 dark:text-emerald-50 dark:hover:bg-emerald-400/25",
  paused:
    "border-amber-300/35 bg-amber-300/15 text-amber-50 hover:bg-amber-300/25 dark:border-amber-300/35 dark:bg-amber-300/15 dark:text-amber-50 dark:hover:bg-amber-300/25",
  completed:
    "border-white/15 bg-white/8 hover:bg-white/14 dark:border-white/15 dark:bg-white/8 dark:hover:bg-white/14",
};

const statusActionIcon: Record<BillboardStatus, typeof CirclePlayIcon | null> =
  {
    created: null,
    active: CirclePlayIcon,
    paused: PauseIcon,
    completed: CircleCheckIcon,
  };

function BillboardActions({
  billboard,
  options,
}: {
  billboard: BillboardListItem;
  options: BillboardFormOptions;
}) {
  const hasStatusMoves = nextBillboardStatuses(billboard.status).length > 0;

  return (
    <div className="flex w-36 shrink-0 flex-col gap-3 rounded-2xl border border-white/10 bg-white/4 p-2.5">
      {hasStatusMoves ? (
        <div className="grid gap-1.5">
          <p className="px-1 text-xs font-medium text-muted-foreground">
            Status
          </p>
          <StatusControls billboard={billboard} />
        </div>
      ) : null}
      <div className="grid gap-1.5">
        <p className="px-1 text-xs font-medium text-muted-foreground">Manage</p>
        <div className="grid gap-1">
          <EditBillboardButton billboard={billboard} options={options} />
          <DownloadBillboardButton billboard={billboard} />
          <RemoveBillboardButton billboard={billboard} />
        </div>
      </div>
    </div>
  );
}

function StatusControls({ billboard }: { billboard: BillboardListItem }) {
  const [pending, setPending] = useState<BillboardStatus | null>(null);
  const next = nextBillboardStatuses(billboard.status).filter(
    (status) => status !== "completed",
  );

  async function applyStatus(status: BillboardStatus) {
    setPending(status);
    const result = await setBillboardStatus(billboard.id, status);
    setPending(null);

    if (result.ok) {
      toast.success(
        `${billboard.name} is now ${billboardStatusLabel[status].toLowerCase()}.`,
      );
      return;
    }

    toast.error(result.error ?? "Could not change this billboard.");
  }

  if (
    next.length === 0 &&
    !nextBillboardStatuses(billboard.status).includes("completed")
  ) {
    return null;
  }

  return (
    <div className="grid gap-1">
      {next.map((status) => {
        const StatusIcon = statusActionIcon[status];

        return (
          <Button
            key={status}
            type="button"
            variant="outline"
            size="sm"
            disabled={pending !== null}
            aria-busy={pending === status || undefined}
            className={cn(
              actionButtonClass,
              statusActionClass[status],
              pending === status && "disabled:opacity-100",
            )}
            onClick={() => applyStatus(status)}
          >
            {pending === status ? (
              <Loader2Icon className="animate-spin" />
            ) : StatusIcon ? (
              <StatusIcon />
            ) : null}
            {billboardStatusAction[status]}
          </Button>
        );
      })}
      {nextBillboardStatuses(billboard.status).includes("completed") ? (
        <CompleteBillboardButton
          billboard={billboard}
          disabled={pending !== null}
        />
      ) : null}
    </div>
  );
}

function CompleteBillboardButton({
  billboard,
  disabled,
}: {
  billboard: BillboardListItem;
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function onComplete() {
    setPending(true);
    const result = await setBillboardStatus(billboard.id, "completed");
    setPending(false);

    if (result.ok) {
      toast.success(`${billboard.name} is now completed.`);
      setOpen(false);
      return;
    }

    toast.error(result.error ?? "Could not change this billboard.");
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <AlertDialogTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || pending}
            aria-busy={pending || undefined}
            className={cn(
              actionButtonClass,
              statusActionClass.completed,
              pending && "disabled:opacity-100",
            )}
          />
        }
      >
        {pending ? (
          <Loader2Icon className="animate-spin" />
        ) : (
          <CircleCheckIcon />
        )}
        Complete
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Complete {billboard.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            {billboard.name} will be marked completed. After that it cannot be
            edited, removed, or changed.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel type="button" disabled={pending}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            type="button"
            disabled={pending}
            aria-busy={pending || undefined}
            className={pending ? "disabled:opacity-100" : undefined}
            onClick={(event) => {
              event.preventDefault();
              void onComplete();
            }}
          >
            {pending ? <Loader2Icon className="animate-spin" /> : null}
            {pending ? "Completing…" : "Complete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function EditBillboardButton({
  billboard,
  options,
}: {
  billboard: BillboardListItem;
  options: BillboardFormOptions;
}) {
  const [open, setOpen] = useState(false);

  if (!canEditBillboard(billboard.status)) {
    return (
      <BlockedButton
        label="Edit"
        message={editBlockedMessage(billboard.status)}
        icon={<PencilIcon />}
      />
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            aria-label="Edit"
            className={actionButtonClass}
          />
        }
      >
        <PencilIcon />
        Edit
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100%-2rem)] overflow-y-auto sm:max-w-lg">
        {open ? (
          <BillboardForm
            action={updateBillboard}
            billboard={billboard}
            options={options}
            title="Edit billboard"
            description="Update the name, location, website, or image."
            submitLabel="Save changes"
            onSaved={() => setOpen(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function DownloadBillboardButton({
  billboard,
}: {
  billboard: BillboardListItem;
}) {
  if (!billboard.billboardImageUrl) {
    return (
      <BlockedButton
        label="Download"
        message="This billboard has no generated image."
        icon={<DownloadIcon />}
      />
    );
  }

  return (
    <a
      href={`/billboard/${billboard.id}/image`}
      className={cn(
        buttonVariants({ variant: "outline", size: "sm" }),
        actionButtonClass,
      )}
    >
      <DownloadIcon />
      Download
    </a>
  );
}

function RemoveBillboardButton({
  billboard,
}: {
  billboard: BillboardListItem;
}) {
  const [open, setOpen] = useState(false);

  if (!canRemoveBillboard(billboard.status)) {
    return (
      <BlockedButton
        label="Remove"
        message={removeBlockedMessage(billboard.status)}
        icon={<Trash2Icon />}
        destructive
      />
    );
  }

  const visitNote =
    billboard.visitCount > 0
      ? ` Its ${visitCountLabel(billboard.visitCount)} will be removed with it.`
      : "";

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Remove"
            className={cn(
              actionButtonClass,
              "text-destructive hover:bg-destructive/10 hover:text-destructive",
            )}
          />
        }
      >
        <Trash2Icon />
        Remove
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove {billboard.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            {billboard.name} will be removed.{visitNote}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {open ? (
          <DeleteBillboardForm
            billboard={billboard}
            onRemoved={() => setOpen(false)}
          />
        ) : null}
      </AlertDialogContent>
    </AlertDialog>
  );
}

function DeleteBillboardForm({
  billboard,
  onRemoved,
}: {
  billboard: BillboardListItem;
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
      const result = await deleteBillboard(emptyDeleteState, formData);

      if (result.ok) {
        toast.success(`${billboard.name} removed.`);
        onRemoved();
        return;
      }

      setPending(false);
      setError(result.error);
      toast.error(result.error ?? "Could not remove this billboard.");
    });
  }

  return (
    <form className="grid gap-4" onSubmit={onSubmit}>
      <input type="hidden" name="id" value={billboard.id} />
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

function BlockedButton({
  label,
  message,
  icon,
  destructive = false,
}: {
  label: string;
  message: string;
  icon: ReactNode;
  destructive?: boolean;
}) {
  return (
    <Tooltip>
      <TooltipTrigger render={<span className="flex w-full" title={message} />}>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled
          aria-label={label}
          className={cn(actionButtonClass, destructive && "text-destructive")}
        >
          {icon}
          {label}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{message}</TooltipContent>
    </Tooltip>
  );
}

function Field({
  id,
  label,
  error,
  errorId,
  hint,
  hintId,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  errorId: string;
  hint?: string;
  hintId?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && !error ? (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function NativeSelect({
  id,
  name,
  value,
  invalid,
  describedBy,
  placeholder,
  onChange,
  children,
}: {
  id: string;
  name: string;
  value: string;
  invalid: boolean;
  describedBy?: string;
  placeholder: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <div className="relative">
      <select
        id={id}
        name={name}
        value={value}
        aria-required="true"
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={cn(selectClassName, !value && "text-muted-foreground")}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{placeholder}</option>
        {children}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  );
}
