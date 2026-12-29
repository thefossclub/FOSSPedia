"use client";

import { RouteError } from "@/components/RouteError";

export default function AdminQuizError({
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
      description="We could not load the quiz editor. Please try again, or head back to the admin console."
      fallbackHref="/admin"
      fallbackLabel="Admin"
    />
  );
}
