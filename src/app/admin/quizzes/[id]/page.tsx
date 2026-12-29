import Link from "next/link";
import { notFound } from "next/navigation";

import {
  addQuestion,
  deleteQuestion,
  deleteQuiz,
  moveQuestion,
  setQuizStatus,
  updateQuiz,
} from "@/app/admin/actions";
import { ErrorBanner } from "@/components/Banner";
import { PhaseBadge } from "@/components/PhaseBadge";
import { QuizFields } from "@/components/admin/QuizFields";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getQuizPhase } from "@/lib/quiz";
import JsonUploader from "@/components/JSONUpload";

type QuizQuestion = {
  question: string;
  options: string[];
  answer: string;
};

export const dynamic = "force-dynamic";

export default async function ManageQuizPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const { error } = await searchParams;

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
          options: { select: { id: true, isCorrect: true } },
        },
      },
      _count: { select: { attempts: true } },
    },
  });

  if (!quiz) notFound();

  const phase = getQuizPhase(quiz);

  const questionProblems = quiz.questions.map((question) => {
    const correct = question.options.filter(
      (option) => option.isCorrect
    ).length;
    if (question.options.length < 2) return "Needs at least 2 options";
    if (correct !== 1) return "Needs exactly 1 correct answer";
    return null;
  });
  const hasProblems = questionProblems.some(Boolean);
  const canPublish = quiz.questions.length > 0 && !hasProblems;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/admin"
            className="text-brand-600 dark:text-brand-400 text-sm font-semibold hover:underline"
          >
            ← Back to admin
          </Link>
          <div className="mt-2 flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight">{quiz.title}</h1>
            <PhaseBadge phase={phase} />
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Status: {quiz.status} · {quiz._count.attempts} attempt
            {quiz._count.attempts === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/admin/quizzes/${quiz.id}/live`}
            className="btn-secondary"
          >
            Live monitor
          </Link>
          <Link href={`/quiz/${quiz.id}`} className="btn-secondary">
            Preview
          </Link>
        </div>
      </div>

      <ErrorBanner message={error} />

      <section className="card space-y-4">
        <h2 className="text-lg font-semibold">Details</h2>
        <form action={updateQuiz} className="space-y-4">
          <input type="hidden" name="quizId" value={quiz.id} />
          <QuizFields
            defaults={{
              title: quiz.title,
              description: quiz.description,
              startAt: quiz.startAt,
              endAt: quiz.endAt,
            }}
          />
          <div className="flex justify-end">
            <button type="submit" className="btn-primary">
              Save details
            </button>
          </div>
        </form>
      </section>

      <section className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Publishing</h2>
          <StatusForm
            quizId={quiz.id}
            status={quiz.status}
            target="PUBLISHED"
            label={canPublish ? "Publish quiz" : "Publish (fix issues first)"}
            disabled={!canPublish}
            variant="primary"
          />
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Published quizzes are visible to everyone and can be taken during the
          window. Use <span className="font-medium">Unpublish</span> to hide it
          again, or <span className="font-medium">Archive</span> once it&apos;s
          done.
        </p>
        <div className="flex flex-wrap gap-2">
          {quiz.status !== "DRAFT" && (
            <StatusForm
              quizId={quiz.id}
              status={quiz.status}
              target="DRAFT"
              label="Unpublish"
            />
          )}
          {quiz.status !== "ARCHIVED" && (
            <StatusForm
              quizId={quiz.id}
              status={quiz.status}
              target="ARCHIVED"
              label="Archive"
            />
          )}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold tracking-tight">
            Questions{" "}
            <span className="text-slate-400 dark:text-slate-500">
              ({quiz.questions.length})
            </span>
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            {hasProblems && (
              <span className="badge bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30">
                Fix issues before publishing
              </span>
            )}
            <JsonUploader
              quizId={quiz.id}
              disabled={phase === "LIVE" || quiz._count.attempts > 0}
            />
          </div>
        </div>

        {quiz.questions.length === 0 ? (
          <div className="card text-center text-slate-500 dark:text-slate-400">
            No questions yet. Add your first one below.
          </div>
        ) : (
          <ol className="space-y-3">
            {quiz.questions.map((question, index) => {
              const problem = questionProblems[index];
              return (
                <li key={question.id} className="card">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-medium">
                        <span className="mr-2 text-slate-400 dark:text-slate-500">
                          Q{index + 1}.
                        </span>
                        {question.text}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {question.options.length} option
                        {question.options.length === 1 ? "" : "s"} ·{" "}
                        {question.points} pt{question.points === 1 ? "" : "s"}
                      </p>
                      {problem && (
                        <p className="mt-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
                          ⚠ {problem}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-start gap-2">
                      <div className="flex flex-col gap-1">
                        <form action={moveQuestion}>
                          <input type="hidden" name="quizId" value={quiz.id} />
                          <input
                            type="hidden"
                            name="questionId"
                            value={question.id}
                          />
                          <input type="hidden" name="direction" value="up" />
                          <button
                            type="submit"
                            className="btn-secondary px-2 py-1 text-xs"
                            disabled={index === 0}
                            aria-label={`Move question ${index + 1} up`}
                            title="Move up"
                          >
                            ↑
                          </button>
                        </form>
                        <form action={moveQuestion}>
                          <input type="hidden" name="quizId" value={quiz.id} />
                          <input
                            type="hidden"
                            name="questionId"
                            value={question.id}
                          />
                          <input type="hidden" name="direction" value="down" />
                          <button
                            type="submit"
                            className="btn-secondary px-2 py-1 text-xs"
                            disabled={index === quiz.questions.length - 1}
                            aria-label={`Move question ${index + 1} down`}
                            title="Move down"
                          >
                            ↓
                          </button>
                        </form>
                      </div>
                      <Link
                        href={`/admin/quizzes/${quiz.id}/questions/${question.id}`}
                        className="btn-secondary px-3 py-1.5"
                      >
                        Edit
                      </Link>
                      <form action={deleteQuestion}>
                        <input type="hidden" name="quizId" value={quiz.id} />
                        <input
                          type="hidden"
                          name="questionId"
                          value={question.id}
                        />
                        <button
                          type="submit"
                          className="btn-danger px-3 py-1.5"
                        >
                          Delete
                        </button>
                      </form>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        <form action={addQuestion} className="card space-y-4">
          <h3 className="text-base font-semibold">Add a question</h3>
          <input type="hidden" name="quizId" value={quiz.id} />
          <div>
            <label className="label" htmlFor="text">
              Question text
            </label>
            <textarea
              id="text"
              name="text"
              className="input min-h-20"
              placeholder="Which license is a copyleft license?"
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="explanation">
                Explanation{" "}
                <span className="text-slate-400 dark:text-slate-500">
                  (optional)
                </span>
              </label>
              <input
                id="explanation"
                name="explanation"
                className="input"
                placeholder="Shown in the results after the window closes."
              />
            </div>
            <div>
              <label className="label" htmlFor="points">
                Points
              </label>
              <input
                id="points"
                name="points"
                type="number"
                min={1}
                defaultValue={1}
                className="input"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" className="btn-primary">
              Add question
            </button>
          </div>
        </form>
      </section>

      <section className="card border-red-200 dark:border-red-500/30">
        <h2 className="text-lg font-semibold text-red-700 dark:text-red-300">
          Danger zone
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Deleting a quiz permanently removes its questions and all
          attempts/scores.
        </p>
        <form action={deleteQuiz} className="mt-4">
          <input type="hidden" name="quizId" value={quiz.id} />
          <button type="submit" className="btn-danger">
            Delete quiz
          </button>
        </form>
      </section>
    </div>
  );
}

function StatusForm({
  quizId,
  status,
  target,
  label,
  disabled,
  variant = "secondary",
}: {
  quizId: string;
  status: string;
  target: string;
  label: string;
  disabled?: boolean;
  variant?: "primary" | "secondary";
}) {
  return (
    <form action={setQuizStatus}>
      <input type="hidden" name="quizId" value={quizId} />
      <input type="hidden" name="status" value={target} />
      <input type="hidden" name="current" value={status} />
      <button
        type="submit"
        className={variant === "primary" ? "btn-primary" : "btn-secondary"}
        disabled={disabled}
      >
        {label}
      </button>
    </form>
  );
}
