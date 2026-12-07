
import Link from "next/link";

import type {
  ContentPackCatalogItem,
} from "@/lib/content/content-pack-catalog";

import type {
  ContentStatus,
} from "@/lib/content/content-types";

import {
  CONTENT_STATUS_LABELS,
} from "@/lib/content/content-catalog";

type PackCardData = ContentPackCatalogItem & {
  status?: ContentStatus;
  revision?: number;
};

export function ContentPackCard({
  pack,
}: {
  pack: PackCardData;
}) {
  const metrics = [
    { label: "Capsules", value: pack.totalCapsules },
    { label: "Published", value: pack.publishedCapsules },
    { label: "Drafts", value: pack.draftCapsules },
    { label: "Archived", value: pack.archivedCapsules },
  ];

  return (
    <article className="flex min-w-0 flex-col gap-4 rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-xs text-neutral-500">
            Content Pack
          </p>

          <h3 className="break-words font-semibold">
            {pack.title}
          </h3>
        </div>

        {pack.status && (
          <span className="rounded-md bg-neutral-100 px-2 py-1 text-xs font-medium dark:bg-neutral-800">
            {CONTENT_STATUS_LABELS[pack.status]}
          </span>
        )}
      </div>

      {pack.description && (
        <p className="break-words text-sm leading-6 text-neutral-600 dark:text-neutral-400">
          {pack.description}
        </p>
      )}

      <dl className="grid grid-cols-2 gap-3 rounded-md bg-neutral-50 p-3 dark:bg-neutral-950">
        {metrics.map((metric) => (
          <div key={metric.label}>
            <dt className="text-xs text-neutral-600 dark:text-neutral-400">
              {metric.label}
            </dt>

            <dd className="mt-1 text-xl font-semibold tabular-nums">
              {metric.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-auto border-t border-neutral-200 pt-4 dark:border-neutral-800">
        <Link
          href={`/teacher/content/packs/${encodeURIComponent(pack.id)}`}
          aria-label={`View Content Pack ${pack.title}`}
          className="inline-flex rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-neutral-700"
        >
          View pack →
        </Link>
      </div>
    </article>
  );
}
