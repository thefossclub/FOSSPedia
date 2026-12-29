"use client";

import useSWR from "swr";

import { PhaseBadge } from "@/components/PhaseBadge";
import { Countdown } from "@/components/Countdown";
import type { QuizPhase } from "@/lib/quiz";
import { initialsOf } from "@/lib/utils";
import { LocalDateTime } from "./LocalDateTime";

type LivePayload = {
  quiz: {
    id: string;
    title: string;
    phase: QuizPhase;
    startAt: string;
    endAt: string;
    questionCount: number;
  };
  participants: number;
  submitted: number;
  inProgress: number;
  activeRecently: number;
  topScores: {
    userId: string;
    name: string;
    score: number;
    maxScore: number;
    submittedAt: string | null;
  }[];
  recentSubmissions: { score: number; submittedAt: string | null }[];
  generatedAt: string;
};

const fetcher = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Failed to load live data");
  return (await response.json()) as LivePayload;
};

export function LiveMonitor({
  quizId,
  initialData,
}: {
  quizId: string;
  initialData: LivePayload;
}) {
  const { data, isValidating, error } = useSWR<LivePayload>(
    `/api/admin/quizzes/${quizId}/live`,
    fetcher,
    {
      fallbackData: initialData,
      refreshInterval: 4000,
      revalidateOnFocus: true,
    }
  );

  const payload = data ?? initialData;

  return (
    <div className="space-y-6">
      <div className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">
              {payload.quiz.title}
            </h1>
            <PhaseBadge phase={payload.quiz.phase} />
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span
              className={`inline-block h-2 w-2 rounded-full ${
                error
                  ? "bg-red-500"
                  : isValidating
                    ? "animate-pulse bg-amber-400"
                    : "bg-emerald-500"
              }`}
            />
            {error
              ? "Connection issue"
              : isValidating
                ? "Syncing…"
                : "Live · every 4s"}
          </div>
        </div>

        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <p className="text-slate-600 dark:text-slate-400">
            Window: <LocalDateTime value={payload.quiz.startAt} /> —{" "}
            <LocalDateTime value={payload.quiz.endAt} />
          </p>
          <p className="sm:text-right">
            <Countdown
              targetIso={
                payload.quiz.phase === "LIVE"
                  ? payload.quiz.endAt
                  : payload.quiz.startAt
              }
              label={payload.quiz.phase === "LIVE" ? "Closes in" : "Opens in"}
            />
          </p>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-4">
        <Stat label="Participants" value={payload.participants} tone="brand" />
        <Stat label="Submitted" value={payload.submitted} tone="emerald" />
        <Stat label="In progress" value={payload.inProgress} tone="amber" />
        <Stat
          label="Active (5 min)"
          value={payload.activeRecently}
          tone="slate"
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold tracking-tight">Live scores</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Scores update as participants submit. Only submitted attempts are
          scored.
        </p>
        {payload.topScores.length === 0 ? (
          <div className="card text-center text-slate-500 dark:text-slate-400">
            No submissions yet.
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">#</th>
                  <th className="px-4 py-3 font-semibold">Participant</th>
                  <th className="px-4 py-3 text-right font-semibold">Score</th>
                  <th className="hidden px-4 py-3 text-right font-semibold sm:table-cell">
                    Submitted
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {payload.topScores.map((row, index) => (
                  <tr key={row.userId}>
                    <td className="px-4 py-3 tabular-nums text-slate-500 dark:text-slate-400">
                      {index + 1}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="grid h-7 w-7 place-items-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                          {initialsOf(row.name)}
                        </span>
                        <span className="font-medium">{row.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      {row.score}
                      <span className="font-normal text-slate-400">
                        {" "}
                        / {row.maxScore}
                      </span>
                    </td>
                    <td className="hidden px-4 py-3 text-right text-slate-500 dark:text-slate-400 sm:table-cell">
                      {row.submittedAt ? (
                        <LocalDateTime value={row.submittedAt} />
                      ) : (
                        "—"
                      )}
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

const TONES: Record<string, string> = {
  brand: "text-brand-700 dark:text-brand-400",
  emerald: "text-emerald-700 dark:text-emerald-400",
  amber: "text-amber-700 dark:text-amber-400",
  slate: "text-slate-700 dark:text-slate-300",
};

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: string;
}) {
  return (
    <div className="card">
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p
        className={`mt-2 text-3xl font-bold tabular-nums ${TONES[tone] ?? ""}`}
      >
        {value}
      </p>
    </div>
  );
}
