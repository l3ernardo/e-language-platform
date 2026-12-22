
"use client";

import Link from "next/link";

export default function ContentLibraryError({
  reset,
}: {
  error: Error & {
    digest?: string;
  };

  reset: () => void;
}) {
  return (
    <section
      role="alert"
      className="space-y-5 rounded-xl border border-brand-border bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900 sm:p-8"
    >
      <div className="space-y-2">
        <p className="text-sm font-medium text-red-700 dark:text-red-300">
          Content Library unavailable
        </p>

        <h2 className="text-xl font-bold text-brand-deep-navy dark:text-neutral-100">
          Something went wrong
        </h2>

        <p className="max-w-xl text-sm leading-6 text-brand-muted dark:text-neutral-400">
          We could not complete the requested
          operation. Try again or return to
          the Content Library.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={reset}
          className="min-h-11 rounded-lg bg-brand-deep-navy px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
        >
          Try again
        </button>

        <Link
          href="/teacher/content"
          className="min-h-11 rounded-lg border border-brand-border px-4 py-2.5 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
        >
          Return to Content Library
        </Link>
      </div>
    </section>
  );
}
