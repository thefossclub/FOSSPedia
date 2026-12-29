import Link from "next/link";

import { ErrorBanner } from "@/components/Banner";
import { PhaseBadge } from "@/components/PhaseBadge";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getQuizPhase } from "@/lib/quiz";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireAdmin();
  const { error } = await searchParams;

  const [quizzes, userCount, attemptCount] = await Promise.all([
    prisma.quiz.findMany({
      orderBy: { startAt: "desc" },
      select: {
        id: true,
        title: true,
        startAt: true,
        endAt: true,
        status: true,
        _count: { select: { questions: true, attempts: true } },
      },
    }),
    prisma.user.count(),
    prisma.attempt.count(),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Admin</h1>
          <p className="mt-1 text-slate-500 dark:text-slate-400">
            Create quizzes, manage questions and monitor live runs.
          </p>
        </div>
        <Link href="/admin/quizzes/new" className="btn-primary">
          + New quiz
        </Link>
      </div>

      <ErrorBanner message={error} />

      <section className="grid gap-4 sm:grid-cols-3">
        <Stat label="Quizzes" value={quizzes.length} />
        <Stat label="Registered users" value={userCount} />
        <Stat label="Attempts" value={attemptCount} />
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold tracking-tight">All quizzes</h2>
        {quizzes.length === 0 ? (
          <div className="card text-center text-slate-500 dark:text-slate-400">
            No quizzes yet.{" "}
            <Link
              href="/admin/quizzes/new"
              className="text-brand-600 dark:text-brand-400 font-semibold hover:underline"
            >
              Create your first quiz
            </Link>
            .
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs tracking-wide text-slate-500 uppercase dark:bg-slate-800/50 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Quiz</th>
                  <th className="hidden px-4 py-3 font-semibold md:table-cell">
                    Window (IST)
                  </th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Q / Attempts
                  </th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {quizzes.map((quiz) => (
                  <tr key={quiz.id}>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                      {quiz.title}
                    </td>
                    <td className="hidden px-4 py-3 text-slate-600 md:table-cell dark:text-slate-400">
                      {formatDateTime(quiz.startAt)} —{" "}
                      {formatDateTime(quiz.endAt)}
                    </td>
                    <td className="px-4 py-3">
                      <PhaseBadge phase={getQuizPhase(quiz)} />
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600 tabular-nums dark:text-slate-400">
                      {quiz._count.questions} / {quiz._count.attempts}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/admin/quizzes/${quiz.id}/live`}
                          className="btn-secondary px-2.5 py-1"
                        >
                          Live
                        </Link>
                        <Link
                          href={`/admin/quizzes/${quiz.id}`}
                          className="btn-secondary px-2.5 py-1"
                        >
                          Manage
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="card">
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p className="mt-2 text-3xl font-bold tracking-tight">{value}</p>
    </div>
  );
}
