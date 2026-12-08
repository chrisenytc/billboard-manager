import type { Metadata } from "next";
import { SignInForm } from "@/components/login/sign-in-form";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function LoginPage() {
  return (
    <div className="fixed inset-0 overflow-y-auto bg-[#0c0a14] bg-[radial-gradient(90%_70%_at_0%_0%,rgba(167,139,250,0.45),transparent_55%),radial-gradient(80%_60%_at_100%_0%,rgba(34,211,238,0.32),transparent_50%),radial-gradient(70%_55%_at_100%_100%,rgba(52,211,153,0.28),transparent_52%),radial-gradient(60%_50%_at_0%_100%,rgba(251,191,36,0.22),transparent_50%)]">
      <div className="flex min-h-full items-center justify-center px-6 py-12 sm:px-12 sm:py-16">
        <SignInForm />
      </div>
    </div>
  );
}
