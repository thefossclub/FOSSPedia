import Link from "next/link";

import { Countdown } from "@/components/Countdown";
import { PhaseBadge } from "@/components/PhaseBadge";
import { requireUser } from "@/lib/auth";
import { getGlobalRank } from "@/lib/leaderboard";
import { prisma } from "@/lib/prisma";
import { getQuizPhase } from "@/lib/quiz";
import { LocalDateTime } from "@/components/LocalDateTime";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await requireUser();
  const now = new Date();

  const [quizzes, stats, globalRank] = await Promise.all([
    prisma.quiz.findMany({
      // PUBLISHED + ARCHIVED so past quizzes stay visible in "Past quizzes" even
      // after the admin archives them. DRAFTs are never shown to participants.
      where: { status: { in: ["PUBLISHED", "ARCHIVED"] } },
      orderBy: { startAt: "asc" },
      select: {
        id: true,
        title: true,
        description: true,
        startAt: true,
        endAt: true,
        status: true,
        _count: { select: { questions: true } },
        attempts: {
          where: { userId: session.userId },
          select: { status: true, score: true, maxScore: true },
        },
      },
    }),
    prisma.attempt.aggregate({
      where: {
        userId: session.userId,
        status: "SUBMITTED",
        quiz: { endAt: { lt: now }, status: { in: ["PUBLISHED", "ARCHIVED"] } },
      },
      _sum: { score: true, maxScore: true },
      _count: { _all: true },
    }),
    getGlobalRank(session.userId),
  ]);

  const live = quizzes.filter((quiz) => getQuizPhase(quiz, now) === "LIVE");
  const upcoming = quizzes.filter(
    (quiz) => getQuizPhase(quiz, now) === "UPCOMING"
  );
  const ended = quizzes
    .filter((quiz) => ["ENDED", "ARCHIVED"].includes(getQuizPhase(quiz, now)))
    .sort((a, b) => new Date(b.endAt).getTime() - new Date(a.endAt).getTime());

  const totalScore = stats._sum.score ?? 0;
  const totalMax = stats._sum.maxScore ?? 0;
  const quizzesTaken = stats._count._all;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          HI, {session.name}{" "}
        </h1>
        <p className="mt-1 text-slate-500 dark:text-slate-400">
          Your quizzes, results and standing at a glance.
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-4">
        <StatCard
          label="Global rank"
          value={globalRank ? `#${globalRank}` : "—"}
        />
        <StatCard label="Total points" value={String(totalScore)} />
        <StatCard label="Quizzes taken" value={String(quizzesTaken)} />
        <StatCard
          label="Accuracy"
          value={
            totalMax > 0 ? `${Math.round((totalScore / totalMax) * 100)}%` : "—"
          }
        />
      </section>

      {live.length > 0 && (
        <QuizSection
          title="Live now"
          accent="text-emerald-700 dark:text-emerald-300"
        >
          {live.map((quiz) => (
            <QuizCard
              key={quiz.id}
              quiz={quiz}
              action={
                quiz.attempts[0]?.status === "SUBMITTED" ? (
                  <Link
                    href={`/quiz/${quiz.id}/results`}
                    className="btn-secondary"
                  >
                    View result
                  </Link>
                ) : (
                  <Link href={`/quiz/${quiz.id}`} className="btn-primary">
                    {quiz.attempts[0] ? "Resume quiz" : "Start quiz"}
                  </Link>
                )
              }
              footer={
                <Countdown
                  targetIso={new Date(quiz.endAt).toISOString()}
                  label="Closes in"
                  className="text-sm"
                />
              }
            />
          ))}
        </QuizSection>
      )}

      {upcoming.length > 0 && (
        <QuizSection title="Upcoming">
          {upcoming.map((quiz) => (
            <QuizCard
              key={quiz.id}
              quiz={quiz}
              footer={
                <Countdown
                  targetIso={new Date(quiz.startAt).toISOString()}
                  label="Starts in"
                  className="text-sm"
                />
              }
            />
          ))}
        </QuizSection>
      )}

      <QuizSection title="Past quizzes">
        {ended.length === 0 ? (
          <div className="card text-center text-slate-500 dark:text-slate-400">
            No past quizzes yet.
          </div>
        ) : (
          ended.map((quiz) => {
            const attempt = quiz.attempts[0];
            return (
              <QuizCard
                key={quiz.id}
                quiz={quiz}
                action={
                  <Link
                    href={`/quiz/${quiz.id}/results`}
                    className="btn-secondary"
                  >
                    {attempt?.status === "SUBMITTED"
                      ? "See results"
                      : "See answers"}
                  </Link>
                }
                footer={
                  <span className="text-sm text-slate-600 dark:text-slate-400">
                    {attempt?.status === "SUBMITTED"
                      ? `Your score: ${attempt.score} / ${attempt.maxScore}`
                      : "You did not attempt this quiz"}
                  </span>
                }
              />
            );
          })
        )}
      </QuizSection>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="card">
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p className="mt-2 text-3xl font-bold tracking-tight">{value}</p>
    </div>
  );
}

function QuizSection({
  title,
  accent,
  children,
}: {
  title: string;
  accent?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h2 className={`text-xl font-bold tracking-tight ${accent ?? ""}`}>
        {title}
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

type QuizCardQuiz = {
  id: string;
  title: string;
  description: string | null;
  startAt: Date;
  endAt: Date;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  _count: { questions: number };
};

function QuizCard({
  quiz,
  action,
  footer,
}: {
  quiz: QuizCardQuiz;
  action?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const phase = getQuizPhase(quiz);
  return (
    <div className="card flex flex-col">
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
        <LocalDateTime value={new Date(quiz.startAt).toISOString()} /> —{" "}
        <LocalDateTime value={new Date(quiz.endAt).toISOString()} />
      </p>
      <div className="mt-auto flex items-center justify-between gap-3 pt-4">
        <div>{footer}</div>
        {action}
      </div>
    </div>
  );
}
