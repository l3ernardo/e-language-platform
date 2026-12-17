"use client";

import { useEffect } from "react";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // The framework error boundary owns reporting; do not expose error details.
    void error;
  }, [error]);

  return (
    <main className="mx-auto w-full max-w-2xl space-y-4 px-5 py-12">
      <h2 className="text-xl font-semibold">System Admin is temporarily unavailable</h2>
      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        We could not load this administration page. Please try again.
      </p>
      <button
        type="button"
        onClick={reset}
        className="rounded-md bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-2 dark:bg-neutral-100 dark:text-neutral-950"
      >
        Try again
      </button>
    </main>
  );
}
