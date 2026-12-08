/**
 * Shell around every page.
 *
 * `/login` renders without the sidebar. Every other path requires
 * `currentUser()`. Do not redirect a logged-in visitor away from `/login`
 * in the proxy. A token for a missing user would bounce between `/` and
 * `/login`.
 */
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AccountMenu } from "@/components/dashboard/account-menu";
import { TopSidebar } from "@/components/dashboard/top-sidebar";
import { currentUser } from "@/lib/session";

export async function AppFrame({ children }: { children: ReactNode }) {
  const pathname = (await headers()).get("x-pathname") ?? "";

  if (pathname === "/login") {
    return <>{children}</>;
  }

  const user = await currentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <>
      <TopSidebar account={<AccountMenu name={user.name} />} />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8">
        {children}
      </main>
    </>
  );
}
