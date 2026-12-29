"use client";

import { useEffect, useState } from "react";

import { formatDuration } from "@/lib/utils";

type CountdownProps = {
  targetIso: string;
  label?: string;
  onExpire?: () => void;
  className?: string;
};

export function Countdown({
  targetIso,
  label,
  onExpire,
  className,
}: CountdownProps) {
  const target = new Date(targetIso).getTime();
  const [remaining, setRemaining] = useState(() => target - Date.now());

  useEffect(() => {
    const interval = setInterval(() => {
      const next = target - Date.now();
      setRemaining(next);
      if (next <= 0) {
        clearInterval(interval);
        onExpire?.();
      }
    }, 1000);
    // Sync immediately when the target changes without setting state in the effect body.
    const immediate = setTimeout(() => {
      const next = target - Date.now();
      setRemaining(next);
      if (next <= 0) {
        clearInterval(interval);
        onExpire?.();
      }
    }, 0);
    return () => {
      clearTimeout(immediate);
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetIso]);

  const expired = remaining <= 0;

  return (
    <span className={className}>
      {label && <span className="mr-1 text-slate-500">{label}</span>}
      <span
        className={
          expired
            ? "font-mono font-semibold text-slate-400"
            : "font-mono font-semibold text-slate-500 tabular-nums"
        }
      >
        {expired ? "00:00" : formatDuration(remaining)}
      </span>
    </span>
  );
}
