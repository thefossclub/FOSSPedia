export default function RootLoading() {
  return (
    <div className="space-y-8" role="status" aria-live="polite">
      <span className="sr-only">Loading...</span>
      <div className="space-y-3" aria-hidden="true">
        <SkeletonBar className="h-9 w-64 max-w-full" />
        <SkeletonBar className="h-4 w-96 max-w-full" />
      </div>
      <section className="grid gap-4 sm:grid-cols-3" aria-hidden="true">
        <div className="card space-y-3">
          <SkeletonBar className="h-5 w-1/2" />
          <SkeletonBar className="h-4 w-full" />
          <SkeletonBar className="h-4 w-5/6" />
        </div>
        <div className="card space-y-3">
          <SkeletonBar className="h-5 w-1/2" />
          <SkeletonBar className="h-4 w-full" />
          <SkeletonBar className="h-4 w-5/6" />
        </div>
        <div className="card space-y-3">
          <SkeletonBar className="h-5 w-1/2" />
          <SkeletonBar className="h-4 w-full" />
          <SkeletonBar className="h-4 w-5/6" />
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
