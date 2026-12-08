"use client";

import {
  ChevronDownIcon,
  Loader2Icon,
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
  createUser,
  type DeleteUserState,
  deleteUser,
  type UserFormState,
  updateUser,
} from "@/app/users/actions";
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
import { type UserRole, userRoles } from "@/db/schema";
import type { UserListItem } from "@/db/users";
import {
  type UserFieldErrors,
  userFieldErrors,
  userFormMessage,
  userNameMaxLength,
  usernameMaxLength,
  userPasswordMaxLength,
  userRoleLabel,
} from "@/lib/user-form";

const emptyFormState: UserFormState = { ok: false };
const emptyDeleteState: DeleteUserState = { ok: false };
const adminRemoveMessage = "An administrator cannot be removed.";

const selectClassName =
  "h-8 w-full appearance-none rounded-lg border border-input bg-transparent px-2.5 pr-8 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40";

export function NewUserButton() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="bg-cyan-400 text-cyan-950 hover:bg-cyan-300" />
        }
      >
        <PlusIcon />
        New User
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        {open ? (
          <UserForm
            action={createUser}
            mode="create"
            title="New user"
            description="Add someone who can sign in. New accounts start as users."
            submitLabel="Create user"
            onSaved={() => setOpen(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

export function UserRowActions({ user }: { user: UserListItem }) {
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
            <UserForm
              action={updateUser}
              mode="edit"
              user={user}
              title="Edit user"
              description="Update the name, username, password, or role."
              submitLabel="Save changes"
              onSaved={() => setEditing(false)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
      <RemoveUserButton user={user} />
    </div>
  );
}

function UserForm({
  action,
  mode,
  user,
  title,
  description,
  submitLabel,
  onSaved,
}: {
  action: (state: UserFormState, formData: FormData) => Promise<UserFormState>;
  mode: "create" | "edit";
  user?: UserListItem;
  title: string;
  description: string;
  submitLabel: string;
  onSaved: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, emptyFormState);
  const [name, setName] = useState(user?.name ?? "");
  const [username, setUsername] = useState(user?.username ?? "");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>(user?.role ?? "USER");
  const [clientErrors, setClientErrors] = useState<UserFieldErrors>({});
  const [validated, setValidated] = useState({
    name: false,
    username: false,
    password: false,
    role: false,
  });
  const lastNotice = useRef<string | undefined>(undefined);
  const nameId = useId();
  const usernameId = useId();
  const passwordId = useId();
  const roleId = useId();

  useEffect(() => {
    if (!state.noticeId || state.noticeId === lastNotice.current) return;
    lastNotice.current = state.noticeId;

    if (state.ok) {
      const label = name.trim() || "User";
      toast.success(
        mode === "create" ? `${label} created.` : `${label} updated.`,
      );
      onSaved();
      return;
    }

    toast.error(state.error ?? userFormMessage(state.fieldErrors ?? {}));
  }, [state, mode, name, onSaved]);

  function currentValues(
    next?: Partial<{
      name: string;
      username: string;
      password: string;
      role: string;
    }>,
  ) {
    return {
      name: next?.name ?? name,
      username: next?.username ?? username,
      password: next?.password ?? password,
      role: next?.role ?? role,
    };
  }

  function refreshErrors(next?: Parameters<typeof currentValues>[0]) {
    const fieldErrors = userFieldErrors(currentValues(next), mode);
    setClientErrors(fieldErrors);
    return fieldErrors;
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const fieldErrors = refreshErrors();
    setValidated({ name: true, username: true, password: true, role: true });

    if (
      fieldErrors.name ||
      fieldErrors.username ||
      fieldErrors.password ||
      fieldErrors.role
    ) {
      event.preventDefault();
      toast.error(userFormMessage(fieldErrors));
    }
  }

  const nameError = validated.name
    ? clientErrors.name
    : state.fieldErrors?.name;
  const usernameError = validated.username
    ? clientErrors.username
    : state.fieldErrors?.username;
  const passwordError = validated.password
    ? clientErrors.password
    : state.fieldErrors?.password;
  const roleError = validated.role
    ? clientErrors.role
    : state.fieldErrors?.role;

  return (
    <form action={formAction} className="grid gap-4" onSubmit={onSubmit}>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      {user ? <input type="hidden" name="id" value={user.id} /> : null}
      <Field id={nameId} label="Name" error={nameError}>
        <Input
          id={nameId}
          name="name"
          value={name}
          maxLength={userNameMaxLength}
          autoFocus
          aria-required="true"
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? `${nameId}-error` : undefined}
          onBlur={() => {
            setValidated((current) => ({ ...current, name: true }));
            refreshErrors();
          }}
          onChange={(event) => {
            const nextName = event.target.value;
            setName(nextName);
            if (validated.name) refreshErrors({ name: nextName });
          }}
        />
      </Field>
      <Field id={usernameId} label="Username" error={usernameError}>
        <Input
          id={usernameId}
          name="username"
          value={username}
          maxLength={usernameMaxLength}
          autoComplete="off"
          spellCheck={false}
          aria-required="true"
          aria-invalid={usernameError ? true : undefined}
          aria-describedby={usernameError ? `${usernameId}-error` : undefined}
          onBlur={() => {
            setValidated((current) => ({ ...current, username: true }));
            refreshErrors();
          }}
          onChange={(event) => {
            const nextUsername = event.target.value;
            setUsername(nextUsername);
            if (validated.username) refreshErrors({ username: nextUsername });
          }}
        />
      </Field>
      <Field
        id={passwordId}
        label="Password"
        error={passwordError}
        hint={
          mode === "edit"
            ? "Leave blank to keep the current password."
            : undefined
        }
      >
        <Input
          id={passwordId}
          name="password"
          type="password"
          value={password}
          maxLength={userPasswordMaxLength}
          autoComplete="new-password"
          aria-required={mode === "create" ? true : undefined}
          aria-invalid={passwordError ? true : undefined}
          aria-describedby={passwordError ? `${passwordId}-error` : undefined}
          onBlur={() => {
            setValidated((current) => ({ ...current, password: true }));
            refreshErrors();
          }}
          onChange={(event) => {
            const nextPassword = event.target.value;
            setPassword(nextPassword);
            if (validated.password) refreshErrors({ password: nextPassword });
          }}
        />
      </Field>
      {mode === "edit" ? (
        <Field id={roleId} label="Role" error={roleError}>
          <div className="relative">
            <select
              id={roleId}
              name="role"
              value={role}
              aria-required="true"
              aria-invalid={roleError ? true : undefined}
              aria-describedby={roleError ? `${roleId}-error` : undefined}
              className={selectClassName}
              onBlur={() => {
                setValidated((current) => ({ ...current, role: true }));
                refreshErrors();
              }}
              onChange={(event) => {
                const nextRole = event.target.value as UserRole;
                setRole(nextRole);
                if (validated.role) refreshErrors({ role: nextRole });
              }}
            >
              {userRoles.map((option) => (
                <option key={option} value={option}>
                  {userRoleLabel[option]}
                </option>
              ))}
            </select>
            <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2 text-muted-foreground" />
          </div>
        </Field>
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

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

function RemoveUserButton({ user }: { user: UserListItem }) {
  const [open, setOpen] = useState(false);

  if (user.role === "ADMIN") {
    return (
      <Tooltip>
        <TooltipTrigger
          render={<span className="inline-flex" title={adminRemoveMessage} />}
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
        <TooltipContent>{adminRemoveMessage}</TooltipContent>
      </Tooltip>
    );
  }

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
          <AlertDialogTitle>Remove {user.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            {user.name} ({user.username}) will be removed.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {open ? (
          <DeleteUserForm user={user} onRemoved={() => setOpen(false)} />
        ) : null}
      </AlertDialogContent>
    </AlertDialog>
  );
}

function DeleteUserForm({
  user,
  onRemoved,
}: {
  user: UserListItem;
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
      const result = await deleteUser(emptyDeleteState, formData);

      if (result.ok) {
        toast.success(`${user.name} removed.`);
        onRemoved();
        return;
      }

      setPending(false);
      setError(result.error);
      toast.error(result.error ?? "Could not remove this user.");
    });
  }

  return (
    <form className="grid gap-4" onSubmit={onSubmit}>
      <input type="hidden" name="id" value={user.id} />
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
