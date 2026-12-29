"use client";

import { useEffect } from "react";
import Link from "next/link";

export function RouteError({
  error,
  reset,
  title = "Something went wrong",
  description = "This page could not be loaded. Please try again, and if the problem keeps happening, head back to a page you know works.",
  fallbackHref = "/",
  fallbackLabel = "Home",
}: {
  error: Error & { digest?: string };
  reset: () => void;
  title?: string;
  description?: string;
  fallbackHref?: string;
  fallbackLabel?: string;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-md space-y-4 py-16 text-center" role="alert">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      <p className="text-slate-500 dark:text-slate-400">{description}</p>
      <div className="flex justify-center gap-2">
        <button type="button" onClick={() => reset()} className="btn-primary">
          Try again
        </button>
        <Link href={fallbackHref} className="btn-secondary">
          {fallbackLabel}
        </Link>
      </div>
    </div>
  );
}
