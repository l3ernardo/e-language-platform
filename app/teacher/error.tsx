"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export default function TeacherWorkspaceError({
  reset,
}: {
  error: Error & {
    digest?: string;
  };
  reset: () => void;
}) {
  const router = useRouter();

  const [isPending, startTransition] =
    useTransition();

  function handleRetry() {
    startTransition(() => {
      router.refresh();
      reset();
    });
  }

  return (
    <section
      role="alert"
      aria-labelledby="workspace-error-heading"
      className="rounded-xl border border-neutral-200 bg-white px-6 py-12 text-center dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="mx-auto flex max-w-md flex-col items-center gap-4">
        <div className="rounded-full bg-amber-50 p-4 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
          <svg
            aria-hidden="true"
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle
              cx="12"
              cy="12"
              r="9"
            />

            <path d="M12 8v5" />

            <path d="M12 16h.01" />
          </svg>
        </div>

        <h2
          id="workspace-error-heading"
          className="text-xl font-semibold"
        >
          Something went wrong
        </h2>

        <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-400">
          We couldn&apos;t load this part of
          your teaching workspace.
          Please try again.
        </p>

        <button
          type="button"
          onClick={handleRetry}
          disabled={isPending}
          className="rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 dark:bg-white dark:text-neutral-900"
        >
          {isPending
            ? "Trying again..."
            : "Try again"}
        </button>
      </div>
    </section>
  );
}