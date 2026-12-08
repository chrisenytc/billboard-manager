import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { UserRowActions } from "@/components/users/user-dialogs";
import type { UserListItem } from "@/db/users";
import { userRoleLabel } from "@/lib/user-form";
import { cn } from "@/lib/utils";

const roleClass = {
  ADMIN: "border-cyan-300/40 bg-cyan-400/15 text-cyan-50",
  USER: "border-white/15 bg-white/8 text-foreground/80",
} as const;

export function UsersTable({ users }: { users: UserListItem[] }) {
  return (
    <Card className="gap-0 bg-[radial-gradient(90%_80%_at_100%_0%,rgba(34,211,238,0.14),transparent_52%)] py-0 ring-cyan-400/25">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="px-4">Name</TableHead>
            <TableHead className="px-4">Username</TableHead>
            <TableHead className="px-4">Role</TableHead>
            <TableHead className="px-4 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id}>
              <TableCell className="px-4 font-medium whitespace-normal">
                {user.name}
              </TableCell>
              <TableCell className="px-4 font-mono break-all whitespace-normal text-foreground/80">
                {user.username}
              </TableCell>
              <TableCell className="px-4">
                <span
                  className={cn(
                    "inline-flex h-5 items-center rounded-full border px-2 text-xs font-medium",
                    roleClass[user.role],
                  )}
                >
                  {userRoleLabel[user.role]}
                </span>
              </TableCell>
              <TableCell className="px-4">
                <UserRowActions user={user} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
