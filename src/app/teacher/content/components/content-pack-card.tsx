
import Link from "next/link";

import type {
  SearchableContentPack,
} from "@/lib/content/content-pack-catalog";

import type {
  ContentStatus,
} from "@/lib/content/content-types";

import {
  CONTENT_STATUS_LABELS,
} from "@/lib/content/content-catalog";

import {
  getCatalogCardClass,
  type CatalogViewMode,
} from "@/lib/content/catalog-presentation";

import type {
  PackPedagogicalSummary,
} from "@/lib/content/content-pack-pedagogy";

import {
  ContentPackPedagogy,
} from "./content-pack-pedagogy";

const statusStyles: Record<ContentStatus, string> = {
  DRAFT:
    "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200",

  PUBLISHED:
    "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",

  ARCHIVED:
    "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
};

export function ContentPackCard({
  pack,
  view = "grid",
  pedagogy,
}: {
  pack: SearchableContentPack;
  view?: CatalogViewMode;
  pedagogy?: PackPedagogicalSummary;
}) {
  const isList = view === "list";

  const metrics = [
    {
      label: "Building Blocks",
      value: pack.totalCapsules,
    },
    {
      label: "Published",
      value: pack.publishedCapsules,
    },
    {
      label: "Drafts",
      value: pack.draftCapsules,
    },
    {
      label: "Archived",
      value: pack.archivedCapsules,
    },
  ];

  return (
    <article className={getCatalogCardClass(view)}>
      <div
        className={
          isList
            ? "min-w-0 flex-1 space-y-3"
            : "min-w-0 space-y-3"
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-brand-muted dark:text-neutral-400">
            Learning Sequence
          </span>

          {pack.status && (
            <span
              className={`rounded-md px-2 py-1 text-xs font-medium ${statusStyles[pack.status]}`}
            >
              {CONTENT_STATUS_LABELS[pack.status]}
            </span>
          )}
        </div>

        <h3 className="break-words text-base font-semibold leading-6 text-brand-deep-navy dark:text-neutral-100">
          {pack.title}
        </h3>

        {pack.description && (
          <p className="line-clamp-3 break-words text-sm leading-6 text-brand-muted dark:text-neutral-400">
            {pack.description}
          </p>
        )}

        {pedagogy && (
          <ContentPackPedagogy
            summary={pedagogy}
            compact
          />
        )}
      </div>

      <div
        className={
          isList
            ? "min-w-0 space-y-3 lg:w-56 lg:shrink-0"
            : "min-w-0 space-y-3"
        }
      >
        <dl
          aria-label="Learning Sequence statistics"
          className="grid grid-cols-2 gap-3 rounded-lg bg-brand-surface p-3 dark:bg-neutral-950"
        >
          {metrics.map((metric) => (
            <div key={metric.label}>
              <dt className="text-xs text-brand-muted dark:text-neutral-400">
                {metric.label}
              </dt>

              <dd className="mt-1 text-lg font-semibold tabular-nums text-brand-deep-navy dark:text-neutral-100">
                {metric.value}
              </dd>
            </div>
          ))}
        </dl>

        {pedagogy && (
          <p className="text-xs text-brand-muted dark:text-neutral-400">
            {pedagogy.resourceCount} resource{" "}
            {pedagogy.resourceCount === 1
              ? "reference"
              : "references"}
          </p>
        )}
      </div>

      <div
        className={
          isList
            ? "shrink-0"
            : "mt-auto border-t border-brand-border pt-4 dark:border-neutral-800"
        }
      >
        <Link
          href={`/teacher/content/packs/${encodeURIComponent(pack.id)}`}
          aria-label={`View Learning Sequence ${pack.title}`}
          className="inline-flex min-h-10 w-full items-center justify-center rounded-md border border-brand-border px-3 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
        >
          View Learning Sequence

          <span aria-hidden="true" className="ml-2">
            →
          </span>
        </Link>
      </div>
    </article>
  );
}
