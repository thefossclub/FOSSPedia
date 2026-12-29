"use client";

import { RouteError } from "@/components/RouteError";

export default function QuizError({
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
      title="Could not load this quiz"
      description="We could not load this quiz. Please try again, or head back to your dashboard."
      fallbackHref="/dashboard"
      fallbackLabel="Dashboard"
    />
  );
}
