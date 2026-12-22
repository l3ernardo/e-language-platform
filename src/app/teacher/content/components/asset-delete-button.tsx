
"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";

export function AssetDeleteButton({
  assetId,
  filename,
  revision,
  retry = false,
  disabled = false,
}: {
  assetId: string;
  filename: string;
  revision: number;
  retry?: boolean;
  disabled?: boolean;
}) {
  const router = useRouter();

  const [pending, setPending] =
    useState(false);

  const [error, setError] =
    useState("");

  async function handleDelete() {
    if (disabled || pending) return;

    if (
      !window.confirm(
        `Permanently remove "${filename}" from the asset library?`,
      )
    ) {
      return;
    }

    setError("");
    setPending(true);

    try {
      const response = await fetch(
        `/api/teacher/content/assets/${encodeURIComponent(assetId)}?revision=${revision}`,
        {
          method: "DELETE",
          credentials: "same-origin",
        },
      );

      const result = await response.json();

      if (
        !response.ok ||
        !result.success
      ) {
        setError(
          typeof result.message === "string"
            ? result.message
            : "Deletion failed.",
        );
      }

      router.refresh();
    } catch {
      setError(
        "Unable to complete deletion. Refresh and try again.",
      );

      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        disabled={disabled || pending}
        onClick={handleDelete}
        aria-label={
          retry
            ? `Retry deletion of ${filename}`
            : `Delete ${filename}`
        }
        className="rounded-md border border-brand-border px-3 py-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-700 dark:text-red-300 dark:hover:bg-red-950"
      >
        {pending
          ? "Deleting..."
          : retry
            ? "Retry deletion"
            : "Delete"}
      </button>

      {error && (
        <p
          role="alert"
          className="max-w-48 whitespace-normal text-xs text-red-700 dark:text-red-300"
        >
          {error}
        </p>
      )}
    </div>
  );
}
