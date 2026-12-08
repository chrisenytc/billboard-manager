"use client";

import {
  ImageIcon,
  Loader2Icon,
  PlusIcon,
  Trash2Icon,
  UploadIcon,
} from "lucide-react";
import {
  type DragEvent,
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
  createImage,
  type DeleteImageState,
  deleteImage,
  type ImageFormState,
} from "@/app/images/actions";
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
import type { ImageListItem } from "@/db/images";
import {
  type ImageFieldErrors,
  imageFileError,
  imageFormMessage,
  imageNameError,
  imageNameMaxLength,
} from "@/lib/image-form";
import { cn } from "@/lib/utils";

const emptyFormState: ImageFormState = { ok: false };
const emptyDeleteState: DeleteImageState = { ok: false };
const blockedImageMessage =
  "This image is used by a billboard that is not completed.";
const imageAccept = "image/jpeg,image/png,image/webp,image/gif";

export function NewImageButton() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="bg-amber-400 text-amber-950 hover:bg-amber-300" />
        }
      >
        <PlusIcon />
        New Image
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        {open ? <ImageForm onSaved={() => setOpen(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

export function ImageFrame({ src, alt }: { src: string | null; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="flex size-14 items-center justify-center rounded-lg bg-amber-400/10 text-amber-100/70 ring-1 ring-amber-300/30">
        <ImageIcon className="size-4" />
      </div>
    );
  }

  return (
    // Object-storage URLs are not known to the Next.js image optimizer.
    // biome-ignore lint/performance/noImgElement: stored files are served by object storage
    <img
      src={src}
      alt={alt}
      className="size-14 rounded-lg object-cover ring-1 ring-amber-300/30"
      onError={() => setFailed(true)}
    />
  );
}

export function ImageRowActions({ image }: { image: ImageListItem }) {
  return <RemoveImageButton image={image} />;
}

function ImageForm({ onSaved }: { onSaved: () => void }) {
  const [state, formAction, pending] = useActionState(
    createImage,
    emptyFormState,
  );
  const [name, setName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>();
  const [dragging, setDragging] = useState(false);
  const [clientErrors, setClientErrors] = useState<ImageFieldErrors>({});
  const [validated, setValidated] = useState({ name: false, file: false });
  const lastNotice = useRef<string | undefined>(undefined);
  const inputRef = useRef<HTMLInputElement>(null);
  const nameId = useId();
  const fileId = useId();
  const nameErrorId = `${nameId}-error`;
  const fileErrorId = `${fileId}-error`;

  useEffect(() => {
    if (!file) {
      setPreviewUrl(undefined);
      return;
    }

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!state.noticeId || state.noticeId === lastNotice.current) return;
    lastNotice.current = state.noticeId;

    if (state.ok) {
      toast.success(`${name.trim() || "Image"} added.`);
      onSaved();
      return;
    }

    toast.error(state.error ?? imageFormMessage(state.fieldErrors ?? {}));
  }, [state, name, onSaved]);

  function currentErrors(nextName = name, nextFile = file) {
    return {
      name: imageNameError(nextName),
      file: imageFileError(
        nextFile
          ? { type: nextFile.type, size: nextFile.size, name: nextFile.name }
          : null,
      ),
    };
  }

  function chooseFile(nextFile: File | null) {
    setFile(nextFile);
    setValidated((current) => ({ ...current, file: true }));
    setClientErrors(currentErrors(name, nextFile));

    if (!inputRef.current || !nextFile) return;
    if (inputRef.current.files?.item(0) === nextFile) return;

    const transfer = new DataTransfer();
    transfer.items.add(nextFile);
    inputRef.current.files = transfer.files;
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    const dropped = event.dataTransfer.files.item(0);
    if (dropped) chooseFile(dropped);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    // A form action resets the fields after the server responds, including
    // when the upload fails. Submit from here so the name and file stay.
    event.preventDefault();
    const fieldErrors = currentErrors();
    setClientErrors(fieldErrors);
    setValidated({ name: true, file: true });

    if (fieldErrors.name || fieldErrors.file) {
      toast.error(imageFormMessage(fieldErrors));
      return;
    }

    formAction(new FormData(event.currentTarget));
  }

  const nameError = validated.name
    ? clientErrors.name
    : state.fieldErrors?.name;
  const fileError = validated.file
    ? clientErrors.file
    : state.fieldErrors?.file;

  return (
    <form className="grid gap-4" onSubmit={onSubmit}>
      <DialogHeader>
        <DialogTitle>New image</DialogTitle>
        <DialogDescription>
          Upload artwork to store and place on a billboard.
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={nameId}>Name</Label>
        <Input
          id={nameId}
          name="name"
          value={name}
          maxLength={imageNameMaxLength}
          autoFocus
          aria-required="true"
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? nameErrorId : undefined}
          onBlur={() => {
            setValidated((current) => ({ ...current, name: true }));
            setClientErrors(currentErrors());
          }}
          onChange={(event) => {
            const nextName = event.target.value;
            setName(nextName);
            if (validated.name) setClientErrors(currentErrors(nextName, file));
          }}
        />
        {nameError ? (
          <p id={nameErrorId} className="text-xs text-destructive" role="alert">
            {nameError}
          </p>
        ) : null}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={fileId}>Image</Label>
        <label
          htmlFor={fileId}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            "relative flex min-h-44 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-amber-300/30 bg-amber-400/5 px-4 py-6 text-center transition-colors",
            dragging && "border-amber-200/70 bg-amber-400/15",
            fileError && "border-destructive/70",
          )}
        >
          <input
            ref={inputRef}
            id={fileId}
            name="file"
            type="file"
            accept={imageAccept}
            className="sr-only"
            aria-invalid={fileError ? true : undefined}
            aria-describedby={fileError ? fileErrorId : undefined}
            onChange={(event) => {
              chooseFile(event.target.files?.item(0) ?? null);
            }}
          />
          {previewUrl ? (
            // The preview is a local blob URL created from the selected file.
            // biome-ignore lint/performance/noImgElement: preview uses a local blob URL
            <img
              src={previewUrl}
              alt="Selected artwork preview"
              className="max-h-48 w-full rounded-lg object-contain"
            />
          ) : (
            <>
              <span className="mb-3 flex size-11 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-100 ring-1 ring-amber-300/40">
                <UploadIcon className="size-5" />
              </span>
              <span className="text-sm font-medium">
                Drop an image here, or browse
              </span>
              <span className="mt-1 text-xs text-muted-foreground">
                JPEG, PNG, WebP, or GIF up to 5 MB
              </span>
            </>
          )}
        </label>
        {fileError ? (
          <p id={fileErrorId} className="text-xs text-destructive" role="alert">
            {fileError}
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
          {pending ? "Uploading…" : "Add image"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function RemoveImageButton({ image }: { image: ImageListItem }) {
  const [open, setOpen] = useState(false);

  if (!image.canRemove) {
    return (
      <div className="flex justify-end">
        <Tooltip>
          <TooltipTrigger
            render={
              <span className="inline-flex" title={blockedImageMessage} />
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
          <TooltipContent>{blockedImageMessage}</TooltipContent>
        </Tooltip>
      </div>
    );
  }

  const completed = image.completedBillboardCount;
  const completedNote =
    completed === 1
      ? " 1 completed billboard keeps its record and visits. This image is cleared from it."
      : completed > 1
        ? ` ${completed} completed billboards keep their records and visits. This image is cleared from them.`
        : "";

  return (
    <div className="flex justify-end">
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
            <AlertDialogTitle>Remove {image.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              {image.name} will be removed, including its stored file.
              {completedNote}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {open ? (
            <DeleteImageForm image={image} onRemoved={() => setOpen(false)} />
          ) : null}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function DeleteImageForm({
  image,
  onRemoved,
}: {
  image: ImageListItem;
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
      const result = await deleteImage(emptyDeleteState, formData);

      if (result.ok) {
        toast.success(`${image.name} removed.`);
        onRemoved();
        return;
      }

      setPending(false);
      setError(result.error);
      toast.error(result.error ?? "Could not remove this image.");
    });
  }

  return (
    <form className="grid gap-4" onSubmit={onSubmit}>
      <input type="hidden" name="id" value={image.id} />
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
