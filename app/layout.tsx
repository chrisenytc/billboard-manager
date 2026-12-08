import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { AppFrame } from "@/components/dashboard/app-frame";
import { ScreenFade } from "@/components/screen-fade";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Billboard Manager",
    template: "%s · Billboard Manager",
  },
  description: "Manage billboards, images, websites, and users.",
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#0a0a0a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <TooltipProvider>
          <div
            data-app-shell
            className="flex min-h-full w-full flex-1 flex-col"
          >
            <Suspense fallback={null}>
              <ScreenFade />
              <AppFrame>{children}</AppFrame>
            </Suspense>
            <Toaster position="bottom-right" theme="dark" richColors />
          </div>
        </TooltipProvider>
      </body>
    </html>
  );
}
