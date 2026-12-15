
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
      className="space-y-5 rounded-lg border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900 sm:p-8"
    >
      <div className="space-y-2">
        <p className="text-sm font-medium text-red-700 dark:text-red-300">
          Content Library unavailable
        </p>

        <h2 className="text-xl font-semibold">
          Something went wrong
        </h2>

        <p className="max-w-xl text-sm leading-6 text-neutral-600 dark:text-neutral-400">
          We could not complete the requested
          operation. Try again or return to
          the Content Library.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-md bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 dark:bg-white dark:text-neutral-900"
        >
          Try again
        </button>

        <Link
          href="/teacher/content"
          className="rounded-md border border-neutral-300 px-4 py-2.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-neutral-700"
        >
          Return to Content Library
        </Link>
      </div>
    </section>
  );
}
