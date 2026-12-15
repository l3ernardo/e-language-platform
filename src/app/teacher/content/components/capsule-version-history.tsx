
"use client";

import type {
  ContentStatus,
} from "@/lib/content/content-types";

import {
  CONTENT_STATUS_LABELS,
} from "@/lib/content/content-catalog";

export type CapsuleVersionHistoryItem = {
  id: string;
  versionNumber: number;
  title: string;
  status: ContentStatus;
  publishedAt: Date | null;
  createdAt: Date;
};

function formatDate(value: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(value));
}

export function CapsuleVersionHistory({
  versions,
  selectedVersionId,
  currentPublishedVersionId,
  onSelect,
  disabled = false,
}: {
  versions: CapsuleVersionHistoryItem[];
  selectedVersionId: string | null;
  currentPublishedVersionId: string | null;
  onSelect: (versionId: string) => void;
  disabled?: boolean;
}) {
  return (
    <section className="space-y-4">
      <header>
        <h3 className="text-lg font-semibold">
          Version history
        </h3>

        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
          Published versions are preserved and cannot be edited.
        </p>
      </header>

      {versions.length === 0 ? (
        <p className="text-sm text-neutral-500">
          Save this Building Block to establish its first version.
        </p>
      ) : (
        <ol className="space-y-3">
          {versions.map((version) => {
            const selected =
              version.id === selectedVersionId;

            return (
              <li
                key={version.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-neutral-200 p-4 dark:border-neutral-800"
              >
                <div className="space-y-1">
                  <p className="font-medium">
                    Version {version.versionNumber}
                    {" · "}
                    {CONTENT_STATUS_LABELS[version.status]}
                  </p>

                  <p className="text-sm">
                    {version.title}
                  </p>

                  <p className="text-xs text-neutral-500">
                    {version.publishedAt
                      ? `Published ${formatDate(version.publishedAt)}`
                      : `Created ${formatDate(version.createdAt)}`}
                  </p>

                  {version.id === currentPublishedVersionId && (
                    <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                      Current published version
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={disabled || selected}
                  onClick={() => onSelect(version.id)}
                  className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium disabled:opacity-50 dark:border-neutral-700"
                >
                  {selected ? "Viewing" : "Open version"}
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
