function SkeletonBlock({
  className,
}: {
  className: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-md bg-brand-border dark:bg-neutral-800 ${className}`}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div
      aria-busy="true"
      role="status"
      className="space-y-8"
    >
      <span className="sr-only">
        Loading your dashboard...
      </span>

      <div
        aria-hidden="true"
        className="space-y-8 motion-safe:animate-pulse"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-3">
            <SkeletonBlock className="h-8 w-56 max-w-full" />

            <SkeletonBlock className="h-4 w-40" />
          </div>

          <SkeletonBlock className="hidden h-10 w-28 sm:block" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="space-y-4 rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
            >
              <SkeletonBlock className="h-4 w-28" />

              <SkeletonBlock className="h-9 w-16" />

              <SkeletonBlock className="h-4 w-36" />
            </div>
          ))}
        </div>

        <div className="grid gap-5 xl:grid-cols-2">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="space-y-5 rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
            >
              <SkeletonBlock className="h-5 w-40" />

              {[1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="flex items-center gap-3"
                >
                  <SkeletonBlock className="size-10 shrink-0" />

                  <div className="flex-1 space-y-2">
                    <SkeletonBlock className="h-4 w-3/4" />

                    <SkeletonBlock className="h-3 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>

        <div className="space-y-4">
          <SkeletonBlock className="h-5 w-36" />

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="space-y-4 rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
              >
                <SkeletonBlock className="size-12" />

                <SkeletonBlock className="h-4 w-28" />

                <SkeletonBlock className="h-3 w-full" />
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end sm:hidden">
          <SkeletonBlock className="h-11 w-full" />
        </div>
      </div>
    </div>
  );
}