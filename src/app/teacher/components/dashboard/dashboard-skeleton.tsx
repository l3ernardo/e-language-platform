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
      className="@container space-y-4 sm:space-y-5"
    >
      <span className="sr-only">
        Loading your dashboard...
      </span>

      <div
        aria-hidden="true"
        className="space-y-4 motion-safe:animate-pulse sm:space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-3">
            <SkeletonBlock className="h-8 w-56 max-w-full" />

            <SkeletonBlock className="h-4 w-40" />
          </div>

          <SkeletonBlock className="hidden h-10 w-28 sm:block" />
        </div>

        <div className="grid gap-3.5 @min-[36rem]:grid-cols-2">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="flex items-center gap-3 rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
            >
              <SkeletonBlock className="size-12 shrink-0" />
              <div className="min-w-0 flex-1 space-y-2">
                <SkeletonBlock className="h-3 w-28 max-w-full" />
                <SkeletonBlock className="h-8 w-16" />
              </div>
            </div>
          ))}
        </div>

        <div className="grid gap-3.5 @min-[54rem]:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]">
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

          <div className="grid gap-3.5 @min-[36rem]:grid-cols-2 @min-[54rem]:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="flex items-center gap-3 rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
              >
                <SkeletonBlock className="size-10 shrink-0" />
                <div className="min-w-0 flex-1 space-y-2">
                  <SkeletonBlock className="h-4 w-28 max-w-full" />
                  <SkeletonBlock className="h-3 w-full" />
                </div>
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
