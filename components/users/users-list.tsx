import { UsersIcon } from "lucide-react";
import { SignInLink } from "@/components/login/sign-in-link";
import {
  SectionEmptyState,
  UserPreview,
} from "@/components/section-empty-state";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { listUsers } from "@/db/users";
import { currentUser } from "@/lib/session";
import { NewUserButton } from "./user-dialogs";
import { UsersTable } from "./users-table";

export async function UsersScreen() {
  const viewer = await currentUser();

  if (viewer?.role !== "ADMIN") {
    return (
      <SectionEmptyState
        title="Users"
        description="People who can sign in to this workspace."
        emptyTitle={viewer ? "Administrators only" : "Sign in required"}
        emptyDescription={
          viewer
            ? "Your account cannot view or manage users."
            : "Sign in as an administrator to view and manage users."
        }
        icon={UsersIcon}
        tone="cyan"
        preview={<UserPreview />}
        action={
          viewer ? null : (
            <SignInLink className="bg-cyan-400 text-cyan-950 hover:bg-cyan-300" />
          )
        }
      />
    );
  }

  const users = await listUsers();

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
          <p className="text-muted-foreground">
            People who can sign in to this workspace.
          </p>
        </div>
        <NewUserButton />
      </div>
      {users.length === 0 ? (
        <SectionEmptyState
          emptyTitle="No users yet"
          emptyDescription="Use New User to add the first account."
          icon={UsersIcon}
          tone="cyan"
          preview={<UserPreview />}
        />
      ) : (
        <UsersTable users={users} />
      )}
    </div>
  );
}

export function UsersScreenSkeleton() {
  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-32 bg-white/10" />
        <Skeleton className="h-5 w-72 bg-white/10" />
      </div>
      <Card className="gap-3 py-4 ring-cyan-400/20">
        <Skeleton className="mx-4 h-8 bg-white/10" />
        <Skeleton className="mx-4 h-8 bg-white/10" />
        <Skeleton className="mx-4 h-8 bg-white/10" />
      </Card>
    </div>
  );
}
