export default function QuizLoading() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading quiz...</span>
      <div
        className="card mx-auto max-w-2xl space-y-4 text-center"
        aria-hidden="true"
      >
        <SkeletonBar className="mx-auto h-6 w-24 rounded-full" />
        <SkeletonBar className="mx-auto h-8 w-2/3" />
        <SkeletonBar className="mx-auto h-4 w-full max-w-md" />
        <SkeletonBar className="mx-auto h-4 w-5/6 max-w-sm" />
        <div className="flex justify-center gap-2 pt-2">
          <SkeletonBar className="h-10 w-36" />
          <SkeletonBar className="h-10 w-40" />
        </div>
      </div>
    </div>
  );
}

function SkeletonBar({ className }: { className: string }) {
  return (
    <div
      className={`animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800 ${className}`}
    />
  );
}
