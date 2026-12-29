import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { Countdown } from "@/components/Countdown";
import { PhaseBadge } from "@/components/PhaseBadge";
import { QuizRunner } from "@/components/QuizRunner";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getQuizPhase } from "@/lib/quiz";
import { LocalDateTime } from "@/components/LocalDateTime";

export const dynamic = "force-dynamic";

export default async function QuizPage({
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
          options: {
            orderBy: [{ order: "asc" }, { id: "asc" }],
            select: { id: true, text: true },
          },
        },
      },
      attempts: {
        where: { userId: session.userId },
        select: { status: true },
      },
    },
  });

  if (!quiz) notFound();

  const phase = getQuizPhase(quiz);
  const myAttempt = quiz.attempts[0];

  if (phase === "ENDED") {
    redirect(`/quiz/${quiz.id}/results`);
  }

  const isAdmin = session.role === "ADMIN";

  if ((phase === "DRAFT" || phase === "ARCHIVED") && !isAdmin) {
    notFound();
  }

  return (
    <div className="space-y-6">
      {phase !== "LIVE" ? (
        <div className="card mx-auto max-w-2xl space-y-4 text-center">
          <div className="flex justify-center">
            <PhaseBadge phase={phase} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{quiz.title}</h1>
          {quiz.description && (
            <p className="text-slate-500 dark:text-slate-400">
              {quiz.description}
            </p>
          )}
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Window:{" "}
            <LocalDateTime value={new Date(quiz.startAt).toISOString()} /> —{" "}
            <LocalDateTime value={new Date(quiz.endAt).toISOString()} />
          </p>

          {phase === "UPCOMING" && (
            <p className="text-lg">
              <Countdown
                targetIso={new Date(quiz.startAt).toISOString()}
                label="Opens in"
              />
            </p>
          )}

          {phase === "UPCOMING" && (
            <p className="text-slate-500 dark:text-slate-400">
              This quiz is scheduled. Come back when the window opens at{" "}
              <LocalDateTime value={new Date(quiz.startAt).toISOString()} />.
            </p>
          )}

          {isAdmin && (phase === "DRAFT" || phase === "ARCHIVED") && (
            <div className="space-y-2">
              <p className="text-slate-500 dark:text-slate-400">
                This quiz is not published, so participants cannot see it yet.
              </p>
              <Link href={`/admin/quizzes/${quiz.id}`} className="btn-primary">
                Manage quiz
              </Link>
            </div>
          )}

          <Link href="/dashboard" className="btn-secondary">
            Back to dashboard
          </Link>
        </div>
      ) : quiz.questions.length === 0 ? (
        <div className="card text-center text-slate-500 dark:text-slate-400">
          This quiz is live but has no questions yet. Please check back shortly.
        </div>
      ) : myAttempt?.status === "SUBMITTED" ? (
        <div className="card mx-auto max-w-xl space-y-3 text-center">
          <h1 className="text-xl font-bold">
            You&apos;ve already submitted this quiz
          </h1>
          <p className="text-slate-500 dark:text-slate-400">
            Results will be released when the window closes at{" "}
            <LocalDateTime value={new Date(quiz.endAt).toISOString()} />.
          </p>
          <Link href={`/quiz/${quiz.id}/results`} className="btn-primary">
            Continue
          </Link>
        </div>
      ) : (
        <>
          {quiz.description && (
            <p className="text-slate-500 dark:text-slate-400">
              {quiz.description}
            </p>
          )}
          <QuizRunner
            quizId={quiz.id}
            title={quiz.title}
            endAtIso={new Date(quiz.endAt).toISOString()}
            questions={quiz.questions}
          />
        </>
      )}
    </div>
  );
}
