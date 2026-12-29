import Link from "next/link";
import { notFound } from "next/navigation";

import { Countdown } from "@/components/Countdown";
import { LeaderboardTable } from "@/components/LeaderboardTable";
import { PhaseBadge } from "@/components/PhaseBadge";
import { requireUser } from "@/lib/auth";
import { getQuizLeaderboard } from "@/lib/leaderboard";
import { prisma } from "@/lib/prisma";
import { areResultsReleased, getQuizPhase } from "@/lib/quiz";
import { cn } from "@/lib/utils";
import { LocalDateTime } from "@/components/LocalDateTime";

export const dynamic = "force-dynamic";

export default async function QuizResultsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireUser();
  const { id } = await params;

  const quiz = await prisma.quiz.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      description: true,
      startAt: true,
      endAt: true,
      status: true,
      questions: {
        orderBy: [{ order: "asc" }, { id: "asc" }],
        select: {
          id: true,
          text: true,
          points: true,
          explanation: true,
          options: {
            orderBy: [{ order: "asc" }, { id: "asc" }],
            select: { id: true, text: true, isCorrect: true },
          },
        },
      },
      attempts: {
        where: { userId: session.userId },
        select: {
          status: true,
          score: true,
          maxScore: true,
          submittedAt: true,
          answers: {
            select: {
              questionId: true,
              optionId: true,
              isCorrect: true,
              pointsAwarded: true,
            },
          },
        },
      },
    },
  });

  if (!quiz) notFound();

  const phase = getQuizPhase(quiz);
  const isAdmin = session.role === "ADMIN";
  const myAttempt = quiz.attempts[0];
  const released = areResultsReleased(quiz);

  // Participants can only see results after the window closes. Admins can preview any time.
  if (!released && !isAdmin) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 text-center">
        <div className="card space-y-4">
          <div className="flex justify-center">
            <PhaseBadge phase={phase} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{quiz.title}</h1>
          <p className="text-slate-500 dark:text-slate-400">
            Results and correct answers are revealed when the quiz window
            closes.
          </p>
          <p className="text-lg">
            <Countdown
              targetIso={new Date(quiz.endAt).toISOString()}
              label="Revealing in"
            />
          </p>
          {myAttempt?.status === "SUBMITTED" ? (
            <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-500/30">
              Your answers are submitted. Hang tight for the reveal at{" "}
              <LocalDateTime value={new Date(quiz.endAt).toISOString()} />.
            </p>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              You did not attempt this quiz during the window.
            </p>
          )}
          <div className="flex justify-center gap-2">
            <Link href="/dashboard" className="btn-secondary">
              Back to dashboard
            </Link>
            <Link href={`/quiz/${quiz.id}`} className="btn-primary">
              Go to quiz
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const answerByQuestion = new Map(
    (myAttempt?.answers ?? []).map((answer) => [answer.questionId, answer])
  );
  const leaderboard = await getQuizLeaderboard(quiz.id);
  const myRank =
    leaderboard.find((row) => row.userId === session.userId)?.rank ?? null;
  const totalPoints = quiz.questions.reduce(
    (sum, question) => sum + question.points,
    0
  );

  return (
    <div className="space-y-8">
      <div className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">{quiz.title}</h1>
            <PhaseBadge phase={phase} />
          </div>
          <Link href="/dashboard" className="btn-secondary">
            Dashboard
          </Link>
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Window: <LocalDateTime value={new Date(quiz.startAt).toISOString()} />{" "}
          - <LocalDateTime value={new Date(quiz.endAt).toISOString()} />
        </p>

        {myAttempt?.status === "SUBMITTED" ? (
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg bg-brand-50 p-4 ring-1 ring-inset ring-brand-100 dark:bg-brand-950 dark:ring-brand-900">
              <p className="text-sm font-medium text-brand-700 dark:text-brand-300">
                Your score
              </p>
              <p className="mt-1 text-3xl font-bold text-brand-800 dark:text-brand-200">
                {myAttempt.score}
                <span className="text-lg font-semibold text-brand-500 dark:text-brand-300">
                  {" "}
                  / {myAttempt.maxScore}
                </span>
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-4 ring-1 ring-inset ring-slate-200 dark:bg-slate-800/50 dark:ring-slate-700">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Your rank
              </p>
              <p className="mt-1 text-3xl font-bold">
                {myRank ? `#${myRank}` : "—"}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-4 ring-1 ring-inset ring-slate-200 dark:bg-slate-800/50 dark:ring-slate-700">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Participants
              </p>
              <p className="mt-1 text-3xl font-bold">{leaderboard.length}</p>
            </div>
          </div>
        ) : (
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600 ring-1 ring-inset ring-slate-200 dark:bg-slate-800/50 dark:text-slate-400 dark:ring-slate-700">
            You did not attempt this quiz. Correct answers are shown below.
          </p>
        )}
      </div>

      <section className="space-y-4">
        <h2 className="text-xl font-bold tracking-tight">Question breakdown</h2>
        <ol className="space-y-4">
          {quiz.questions.map((question, index) => {
            const myAnswer = answerByQuestion.get(question.id);
            return (
              <li key={question.id} className="card">
                <div className="flex items-start justify-between gap-4">
                  <p className="font-medium">
                    <span className="mr-2 text-slate-400 dark:text-slate-500">
                      Q{index + 1}.
                    </span>
                    {question.text}
                  </p>
                  <span
                    className={cn(
                      "whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
                      myAnswer?.isCorrect
                        ? "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-500/30"
                        : "bg-slate-50 text-slate-500 ring-slate-200 dark:bg-slate-800/50 dark:text-slate-400 dark:ring-slate-700"
                    )}
                  >
                    {myAnswer?.isCorrect
                      ? `+${myAnswer.pointsAwarded} pt${myAnswer.pointsAwarded === 1 ? "" : "s"}`
                      : `0 / ${question.points}`}
                  </span>
                </div>

                <ul className="mt-4 space-y-2">
                  {question.options.map((option) => {
                    const isCorrect = option.isCorrect;
                    const isMine = myAnswer?.optionId === option.id;
                    return (
                      <li
                        key={option.id}
                        className={cn(
                          "flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-sm",
                          isCorrect
                            ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-500/50 dark:bg-emerald-950 dark:text-emerald-100"
                            : isMine
                              ? "border-red-300 bg-red-50 text-red-900 dark:border-red-500/50 dark:bg-red-500/10 dark:text-red-100"
                              : "border-slate-200 text-slate-700 dark:border-slate-800 dark:text-slate-300"
                        )}
                      >
                        <span className="flex items-center gap-2">
                          {option.text}
                          {isMine && (
                            <span className="rounded-full bg-white/70 px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ring-current dark:bg-slate-900/70">
                              your answer
                            </span>
                          )}
                        </span>
                        {isCorrect && (
                          <span className="text-xs font-semibold">
                            ✓ Correct
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>

                {question.explanation && (
                  <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600 dark:bg-slate-800/50 dark:text-slate-400">
                    <span className="font-semibold">Why: </span>
                    {question.explanation}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold tracking-tight">Quiz leaderboard</h2>
        <LeaderboardTable
          rows={leaderboard}
          currentUserId={session.userId}
          showQuizzesTaken={false}
        />
        <p className="text-xs text-slate-400 dark:text-slate-500">
          Total points available: {totalPoints}.
        </p>
      </section>
    </div>
  );
}
