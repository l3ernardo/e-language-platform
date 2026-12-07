
import Link from "next/link";

import type {
  ContentPackCatalogItem,
} from "@/lib/content/content-pack-catalog";

export function ContentPackCard({
  pack,
}: {
  pack: ContentPackCatalogItem;
}) {
  return (
    <article className="flex min-w-0 flex-col gap-4 rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex items-start gap-3">
        <div
          aria-hidden="true"
          className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 7h18v13H3z" />

            <path d="M2 3h20v4H2z" />

            <path d="M9 11h6" />
          </svg>
        </div>

        <div className="min-w-0 space-y-1">
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            Content Pack
          </p>

          <h3 className="break-words text-base font-semibold">
            {pack.title}
          </h3>
        </div>
      </div>

      {pack.description && (
        <p className="break-words text-sm leading-6 text-neutral-600 dark:text-neutral-400">
          {pack.description}
        </p>
      )}

      <dl className="grid grid-cols-2 gap-3 rounded-md bg-neutral-50 p-3 dark:bg-neutral-950">
        <div>
          <dt className="text-xs text-neutral-600 dark:text-neutral-400">
            Capsules
          </dt>

          <dd className="mt-1 text-xl font-semibold tabular-nums">
            {pack.totalCapsules}
          </dd>
        </div>

        <div>
          <dt className="text-xs text-neutral-600 dark:text-neutral-400">
            Published
          </dt>

          <dd className="mt-1 text-xl font-semibold tabular-nums">
            {pack.publishedCapsules}
          </dd>
        </div>

        <div>
          <dt className="text-xs text-neutral-600 dark:text-neutral-400">
            Drafts
          </dt>

          <dd className="mt-1 text-lg font-medium tabular-nums">
            {pack.draftCapsules}
          </dd>
        </div>

        <div>
          <dt className="text-xs text-neutral-600 dark:text-neutral-400">
            Archived
          </dt>

          <dd className="mt-1 text-lg font-medium tabular-nums">
            {pack.archivedCapsules}
          </dd>
        </div>
      </dl>

      <div className="mt-auto border-t border-neutral-200 pt-4 dark:border-neutral-800">
        <Link
          href={`/teacher/content/packs/${encodeURIComponent(pack.id)}`}
          aria-label={`View content pack ${pack.title}`}
          className="inline-flex min-h-10 items-center rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-neutral-700 dark:hover:bg-neutral-800"
        >
          View pack

          <span
            aria-hidden="true"
            className="ml-2"
          >
            →
          </span>
        </Link>
      </div>
    </article>
  );
}
