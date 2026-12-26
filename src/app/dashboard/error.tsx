"use client";

import { RouteError } from "@/components/RouteError";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteError
      error={error}
      reset={reset}
      title="Could not load your dashboard"
      description="We could not load your quizzes and results. Please try again."
    />
  );
}
