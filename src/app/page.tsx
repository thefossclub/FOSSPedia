import Link from "next/link";

import { PhaseBadge } from "@/components/PhaseBadge";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getQuizPhase } from "@/lib/quiz";
import { LocalDateTime } from "@/components/LocalDateTime";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getSession();
  const now = new Date();

  const quizzes = await prisma.quiz.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { startAt: "asc" },
    take: 6,
    select: {
      id: true,
      title: true,
      description: true,
      startAt: true,
      endAt: true,
      status: true,
      _count: { select: { questions: true, attempts: true } },
    },
  });

  const live = quizzes.filter((quiz) => getQuizPhase(quiz, now) === "LIVE");
  const upcoming = quizzes.filter(
    (quiz) => getQuizPhase(quiz, now) === "UPCOMING"
  );

  return (
    <div className="space-y-12">
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-brand-700 via-brand-600 to-brand-500 px-8 py-14 text-white shadow-lg">
        <div className="max-w-2xl">
          <span className="badge bg-white/15 text-white ring-white/25">
            Live quiz platform
          </span>
          <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
            Scheduled live quizzes, scored question by question.
          </h1>
          <p className="mt-4 text-lg text-brand-50">
            Take part during the quiz window, then see per-question results and
            a leaderboard the moment the window closes. Compete across every
            quiz to climb the global poll.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {session ? (
              <Link
                href="/dashboard"
                className="btn bg-white px-5 py-2.5 text-brand-700 hover:bg-brand-50"
              >
                Go to dashboard
              </Link>
            ) : (
              <Link
                href="/register"
                className="btn bg-white px-5 py-2.5 text-brand-700 hover:bg-brand-50"
              >
                Get started
              </Link>
            )}
            <Link
              href="/leaderboard"
              className="btn border border-white/40 px-5 py-2.5 text-white hover:bg-white/10"
            >
              View leaderboard
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-6 sm:grid-cols-3">
        <Feature
          title="Take it during the window"
          body="Quizzes open and close on a schedule set by the organiser — for example Saturday, 6–9 PM."
        />
        <Feature
          title="Results per question"
          body="Correct answers, your picks and points for every question are revealed once the window closes."
        />
        <Feature
          title="Leaderboard poll"
          body="A running global leaderboard tracks who is scoring the most across all quizzes."
        />
      </section>

      <section className="space-y-1">
        <div className="flex items-end justify-between">
          <h2 className="text-2xl font-bold tracking-tight">Quizzes</h2>
          <Link
            href="/dashboard"
            className="text-sm font-semibold text-brand-600 hover:underline"
          >
            See all →
          </Link>
        </div>

        {quizzes.length === 0 ? (
          <div className="card text-center text-slate-500 dark:text-slate-400">
            No quizzes have been published yet. Check back soon.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {[...live, ...upcoming].map((quiz) => {
              const phase = getQuizPhase(quiz, now);
              return (
                <Link
                  key={quiz.id}
                  href={`/quiz/${quiz.id}`}
                  className="card transition hover:shadow-md"
                >
                  <div className="flex items-center justify-between gap-3">
                    <PhaseBadge phase={phase} />
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {quiz._count.questions} question
                      {quiz._count.questions === 1 ? "" : "s"}
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-semibold">{quiz.title}</h3>
                  {quiz.description && (
                    <p className="mt-1 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">
                      {quiz.description}
                    </p>
                  )}
                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                    <LocalDateTime
                      value={new Date(quiz.startAt).toISOString()}
                    />{" "}
                    —{" "}
                    <LocalDateTime value={new Date(quiz.endAt).toISOString()} />
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function Feature({ title, body }: { title: string; body: string }) {
  return (
    <div className="card">
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{body}</p>
    </div>
  );
}
