export function SkeletonBar({ className }: { className: string }) {
  return (
    <div
      className={`animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800 ${className}`}
    />
  );
}
