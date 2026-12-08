"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export function SignInLink({ className }: { className?: string }) {
  return (
    <Button
      nativeButton={false}
      render={<Link href="/login" />}
      variant="outline"
      size="sm"
      className={className}
    >
      Sign in
    </Button>
  );
}
