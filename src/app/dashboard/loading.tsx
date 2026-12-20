export default function DashboardLoading() {
  return (
    <div className="space-y-8" role="status" aria-live="polite">
      <span className="sr-only">Loading your dashboard...</span>
      <div className="space-y-3" aria-hidden="true">
        <SkeletonBar className="h-9 w-64 max-w-full" />
        <SkeletonBar className="h-4 w-96 max-w-full" />
      </div>

      <section className="grid gap-4 sm:grid-cols-4" aria-hidden="true">
        <div className="card">
          <SkeletonBar className="h-4 w-20" />
          <SkeletonBar className="mt-2 h-9 w-16" />
        </div>
        <div className="card">
          <SkeletonBar className="h-4 w-24" />
          <SkeletonBar className="mt-2 h-9 w-16" />
        </div>
        <div className="card">
          <SkeletonBar className="h-4 w-24" />
          <SkeletonBar className="mt-2 h-9 w-16" />
        </div>
        <div className="card">
          <SkeletonBar className="h-4 w-20" />
          <SkeletonBar className="mt-2 h-9 w-16" />
        </div>
      </section>

      <section className="space-y-3" aria-hidden="true">
        <SkeletonBar className="h-7 w-40" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="card space-y-3">
            <SkeletonBar className="h-5 w-24 rounded-full" />
            <SkeletonBar className="h-6 w-3/4" />
            <SkeletonBar className="h-4 w-full" />
            <SkeletonBar className="h-4 w-2/3" />
          </div>
          <div className="card space-y-3">
            <SkeletonBar className="h-5 w-24 rounded-full" />
            <SkeletonBar className="h-6 w-3/4" />
            <SkeletonBar className="h-4 w-full" />
            <SkeletonBar className="h-4 w-2/3" />
          </div>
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
