import type { Metadata } from "next";

import { ThemeProvider } from "@/components/ui/ThemeProvider";
import { getSession } from "@/lib/auth";
import GridBackground from "@/components/ui/grid-background";
import InteractiveBackground from "@/components/ui/astrophage";
import { SiteHeader } from "@/components/ui/SiteHeader";
import Footer from "@/components/ui/Footer";

import "./globals.css";

export const metadata: Metadata = {
  title: "FossPedia Quiz — Live Quizzes & Leaderboards",
  description:
    "Run scheduled live quizzes, take part during the window, and see results and leaderboards afterwards.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  return (
    <html lang="en" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <ThemeProvider>
          <InteractiveBackground />
          <SiteHeader session={session} />
          <GridBackground />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-24 pb-8">
            {children}
          </main>
          <div className="mx-auto w-full max-w-6xl space-y-4 px-4 pt-24 pb-8">
            <Footer />
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
