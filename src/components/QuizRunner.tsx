"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { Countdown } from "@/components/Countdown";

export type RunnerQuestion = {
  id: string;
  text: string;
  points: number;
  options: { id: string; text: string }[];
};

type QuizRunnerProps = {
  quizId: string;
  title: string;
  endAtIso: string;
  questions: RunnerQuestion[];
};

export function QuizRunner({
  quizId,
  title,
  endAtIso,
  questions,
}: QuizRunnerProps) {
  const router = useRouter();

  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const submittedRef = useRef(false);

  // Start (or resume) the attempt when the runner mounts.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch("/api/attempts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ quizId }),
        });
        const data = (await response.json()) as {
          attemptId?: string;
          answers?: { questionId: string; optionId: string | null }[];
          error?: string;
          submitted?: boolean;
        };

        if (cancelled) return;

        if (response.status === 409 && data.submitted) {
          router.replace(`/quiz/${quizId}/results`);
          return;
        }
        if (!response.ok || !data.attemptId) {
          setError(data.error ?? "Could not start the quiz. Please refresh.");
          return;
        }

        const restored: Record<string, string> = {};
        for (const answer of data.answers ?? []) {
          if (answer.optionId) restored[answer.questionId] = answer.optionId;
        }
        setAttemptId(data.attemptId);
        setAnswers(restored);
        setReady(true);
      } catch {
        if (!cancelled) setError("Network error while starting the quiz.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [quizId, router]);

  const handleSelect = useCallback(
    (questionId: string, optionId: string) => {
      setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
      // Autosave in the background; failures are non-fatal.
      if (attemptId) {
        void fetch(`/api/attempts/${attemptId}/answer`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ questionId, optionId }),
        }).catch(() => undefined);
      }
    },
    [attemptId]
  );

  const submit = useCallback(
    async (auto = false) => {
      if (!attemptId || submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);

      const payload = {
        answers: questions.map((question) => ({
          questionId: question.id,
          optionId: answers[question.id] ?? null,
        })),
      };

      try {
        const response = await fetch(`/api/attempts/${attemptId}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!response.ok && response.status !== 409) {
          const data = (await response.json()) as { error?: string };
          setError(data.error ?? "Could not submit your answers.");
          submittedRef.current = false;
          setSubmitting(false);
          return;
        }
        router.replace(`/quiz/${quizId}/results`);
        router.refresh();
      } catch {
        setError("Network error while submitting. Please try again.");
        submittedRef.current = false;
        setSubmitting(false);
      }
    },
    [answers, attemptId, questions, quizId, router]
  );

  const answeredCount = questions.filter(
    (question) => answers[question.id]
  ).length;

  if (error && !ready) {
    return (
      <div className="card border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
        {error}
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="space-y-4">
        <div className="h-16 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
        <div className="h-64 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-border bg-card/95 sticky top-16 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 shadow-sm backdrop-blur">
        <div>
          <h1 className="text-lg font-semibold">{title}</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {answeredCount} of {questions.length} answered
          </p>
        </div>
        <Countdown
          targetIso={endAtIso}
          label="Time left"
          className="text-base"
          onExpire={() => void submit(true)}
        />
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200 ring-inset dark:bg-red-950/40 dark:text-red-300 dark:ring-red-900/60">
          {error}
        </p>
      )}

      <ol className="space-y-4">
        {questions.map((question, index) => (
          <li key={question.id} className="card">
            <div className="flex items-start justify-between gap-4">
              <p className="font-medium">
                <span className="mr-2 text-slate-400">Q{index + 1}.</span>
                {question.text}
              </p>
              <span className="text-xs font-semibold whitespace-nowrap text-slate-500 dark:text-slate-400">
                {question.points} pt{question.points === 1 ? "" : "s"}
              </span>
            </div>

            <div className="mt-4 space-y-2">
              {question.options.map((option) => {
                const selected = answers[question.id] === option.id;
                return (
                  <label
                    key={option.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition ${
                      selected
                        ? "border-brand-500 bg-brand-50 text-brand-900 dark:bg-brand-950/40 dark:text-brand-200"
                        : "border-slate-200 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:hover:border-slate-600 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <input
                      type="radio"
                      name={question.id}
                      className="accent-brand-600 h-4 w-4"
                      checked={selected}
                      onChange={() => handleSelect(question.id, option.id)}
                    />
                    <span>{option.text}</span>
                  </label>
                );
              })}
            </div>
          </li>
        ))}
      </ol>

      <div className="border-border bg-card/95 ml-auto flex w-fit flex-wrap items-center justify-end gap-3 rounded-xl border px-4 py-3 shadow-sm backdrop-blur">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {answeredCount} / {questions.length} answered
        </p>
        {confirming ? (
          <div className="flex items-center gap-2">
            <span className="hidden text-sm text-slate-600 sm:inline dark:text-slate-300">
              Submit final answers?
            </span>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setConfirming(false)}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => void submit(false)}
              disabled={submitting}
            >
              {submitting ? "Submitting…" : "Yes, submit"}
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn-primary"
            onClick={() => setConfirming(true)}
            disabled={submitting}
          >
            Submit quiz
          </button>
        )}
      </div>
    </div>
  );
}
