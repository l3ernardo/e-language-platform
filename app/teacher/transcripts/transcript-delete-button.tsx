
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type TranscriptDeleteButtonProps = {
  assetId: string;
  revision: number;
};

export function TranscriptDeleteButton({
  assetId,
  revision,
}: TranscriptDeleteButtonProps) {
  const router = useRouter();

  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    const confirmed = window.confirm(
      "Are you sure you want to delete this transcript? This action cannot be undone.",
    );

    if (!confirmed) return;

    setIsDeleting(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/teacher/content/assets/${assetId}?revision=${revision}`,
        {
          method: "DELETE",
        },
      );

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        if (response.status === 409) {
          router.refresh();
        }

        throw new Error(
          result?.error?.message ??
            result?.message ??
            "Unable to delete transcript.",
        );
      }

      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred.",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleDelete}
        disabled={isDeleting}
        className="inline-flex min-h-11 items-center justify-center rounded-lg border border-red-300 px-4 py-2.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
      >
        {isDeleting ? "Deleting..." : "Delete"}
      </button>

      {error && (
        <p role="alert" className="max-w-xs text-right text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
