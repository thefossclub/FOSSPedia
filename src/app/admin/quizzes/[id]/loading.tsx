export default function AdminQuizLoading() {
  return (
    <div className="space-y-8" role="status" aria-live="polite">
      <span className="sr-only">Loading quiz editor...</span>
      <div className="space-y-3" aria-hidden="true">
        <SkeletonBar className="h-4 w-32" />
        <div className="flex flex-wrap items-center gap-3">
          <SkeletonBar className="h-9 w-72 max-w-full" />
          <SkeletonBar className="h-6 w-20 rounded-full" />
        </div>
        <SkeletonBar className="h-4 w-80 max-w-full" />
      </div>

      <section className="card space-y-4" aria-hidden="true">
        <SkeletonBar className="h-6 w-32" />
        <SkeletonBar className="h-10 w-full" />
        <SkeletonBar className="h-24 w-full" />
        <div className="grid gap-4 sm:grid-cols-2">
          <SkeletonBar className="h-10 w-full" />
          <SkeletonBar className="h-10 w-full" />
        </div>
        <div className="flex justify-end">
          <SkeletonBar className="h-10 w-32" />
        </div>
      </section>

      <section className="space-y-3" aria-hidden="true">
        <SkeletonBar className="h-7 w-40" />
        <div className="card space-y-3">
          <SkeletonBar className="h-5 w-3/4" />
          <SkeletonBar className="h-4 w-1/2" />
          <SkeletonBar className="h-4 w-2/3" />
        </div>
        <div className="card space-y-3">
          <SkeletonBar className="h-5 w-3/4" />
          <SkeletonBar className="h-4 w-1/2" />
          <SkeletonBar className="h-4 w-2/3" />
        </div>
      </section>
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
