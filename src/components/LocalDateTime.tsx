"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

function formatLocal(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZoneName: "short",
  }).format(date);
}

export function LocalDateTime({ value }: { value: string | Date }) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) {
    return <span>Invalid time</span>;
  }

  const timeZone = isClient
    ? Intl.DateTimeFormat().resolvedOptions().timeZone
    : undefined;

  return (
    <time dateTime={date.toISOString()} title={timeZone}>
      {isClient ? formatLocal(date) : "—"}
    </time>
  );
}
