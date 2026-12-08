import type { Metadata } from "next";
import { Suspense } from "react";
import {
  UsersScreen,
  UsersScreenSkeleton,
} from "@/components/users/users-list";

export const metadata: Metadata = {
  title: "Users",
};

export default function UsersPage() {
  return (
    <Suspense fallback={<UsersScreenSkeleton />}>
      <UsersScreen />
    </Suspense>
  );
}
