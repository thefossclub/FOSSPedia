"use client";

import { initialsOf } from "@/lib/utils";

export type LeaderboardRowView = {
  rank: number;
  userId: string;
  name: string;
  score: number;
  maxScore: number;
  quizzesTaken?: number;
};

export function LeaderboardTable({
  rows,
  currentUserId,
  showQuizzesTaken = true,
}: {
  rows: LeaderboardRowView[];
  currentUserId?: string;
  showQuizzesTaken?: boolean;
}) {
  if (rows.length === 0) {
    return (
      <div className="card text-center text-slate-500 dark:text-slate-400">
        No scores yet. Results appear here once a quiz window closes.
      </div>
    );
  }

  return (
    <div className="border-border bg-card overflow-hidden rounded-xl border shadow-sm">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs tracking-wide text-slate-500 uppercase dark:bg-slate-800/60 dark:text-slate-400">
          <tr>
            <th className="px-4 py-3 font-semibold">Rank</th>
            <th className="px-4 py-3 font-semibold">Participant</th>
            <th className="px-4 py-3 text-right font-semibold">Points</th>
            {showQuizzesTaken && (
              <th className="px-4 py-3 text-right font-semibold">Quizzes</th>
            )}
            <th className="hidden px-4 py-3 text-right font-semibold sm:table-cell">
              Accuracy
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {rows.map((row) => {
            const isMe = currentUserId === row.userId;
            const accuracy =
              row.maxScore > 0
                ? Math.round((row.score / row.maxScore) * 100)
                : 0;
            return (
              <tr
                key={row.userId}
                className={
                  isMe ? "bg-brand-50/60 dark:bg-brand-950/40" : undefined
                }
              >
                <td className="px-4 py-3 font-semibold tabular-nums">
                  {row.rank <= 3 ? (
                    <span className="text-lg" aria-label={`Rank ${row.rank}`}>
                      {row.rank === 1 ? "🥇" : row.rank === 2 ? "🥈" : "🥉"}
                    </span>
                  ) : (
                    <span className="text-slate-500 dark:text-slate-400">
                      #{row.rank}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                      {initialsOf(row.name)}
                    </span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {row.name}
                      {isMe && (
                        <span className="text-brand-600 dark:text-brand-400 ml-2 text-xs font-semibold">
                          You
                        </span>
                      )}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums">
                  {row.score}
                </td>
                {showQuizzesTaken && (
                  <td className="px-4 py-3 text-right text-slate-600 tabular-nums dark:text-slate-400">
                    {row.quizzesTaken ?? 0}
                  </td>
                )}
                <td className="hidden px-4 py-3 text-right text-slate-600 tabular-nums sm:table-cell dark:text-slate-400">
                  {accuracy}%
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
