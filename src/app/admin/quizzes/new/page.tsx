import Link from "next/link";

import { createQuiz } from "@/app/admin/actions";
import { ErrorBanner } from "@/components/Banner";
import { QuizFields } from "@/components/admin/QuizFields";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Default window: the coming Saturday, 18:00–21:00 IST (UTC+5:30). */
function nextSaturdayWindow(): { start: Date; end: Date } {
  const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
  const now = new Date();
  // Read the current IST wall-clock date by shifting the instant, then use UTC getters.
  const nowIst = new Date(now.getTime() + IST_OFFSET_MS);
  const day = nowIst.getUTCDay(); // 0 = Sunday … 6 = Saturday
  const daysUntilSaturday = (6 - day + 7) % 7;
  // 18:00 IST is 12:30 UTC on the same calendar day.
  const start = new Date(
    Date.UTC(
      nowIst.getUTCFullYear(),
      nowIst.getUTCMonth(),
      nowIst.getUTCDate() + daysUntilSaturday,
      12,
      30
    )
  );
  if (start.getTime() <= now.getTime()) {
    start.setUTCDate(start.getUTCDate() + 7);
  }
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
  return { start, end };
}

export default async function NewQuizPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireAdmin();
  const { error } = await searchParams;
  const { start, end } = nextSaturdayWindow();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          href="/admin"
          className="text-brand-600 dark:text-brand-400 text-sm font-semibold hover:underline"
        >
          ← Back to admin
        </Link>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">New quiz</h1>
        <p className="mt-1 text-slate-500 dark:text-slate-400">
          Set the title and the window during which participants can take part.
          You&apos;ll add questions next.
        </p>
      </div>

      <ErrorBanner message={error} />

      <form action={createQuiz} className="card space-y-4">
        <QuizFields defaults={{ startAt: start, endAt: end }} />
        <div className="flex justify-end gap-2">
          <Link href="/admin" className="btn-secondary">
            Cancel
          </Link>
          <button type="submit" className="btn-primary">
            Create quiz
          </button>
        </div>
      </form>
    </div>
  );
}
