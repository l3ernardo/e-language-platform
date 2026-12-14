
export default function ContentLibraryLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="space-y-6"
    >
      <span className="sr-only">
        Loading Content Library
      </span>

      <div
        aria-hidden="true"
        className="space-y-6 motion-safe:animate-pulse"
      >
        <div className="space-y-3">
          <div className="h-7 w-48 rounded bg-neutral-200 dark:bg-neutral-800" />

          <div className="h-4 w-full max-w-md rounded bg-neutral-200 dark:bg-neutral-800" />
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from(
            { length: 4 },
            (_, index) => (
              <div
                key={index}
                className="h-24 rounded-lg border border-neutral-200 bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900"
              />
            ),
          )}
        </div>

        <div className="h-32 rounded-lg border border-neutral-200 bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900" />

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from(
            { length: 6 },
            (_, index) => (
              <div
                key={index}
                className="h-52 rounded-lg border border-neutral-200 bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900"
              />
            ),
          )}
        </div>
      </div>
    </div>
  );
}
