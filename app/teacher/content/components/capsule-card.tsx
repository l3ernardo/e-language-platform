
import Link from "next/link";

import {
  CONTENT_STATUS_LABELS,
  LEARNING_CYCLE_STAGE_LABELS,
} from "@/lib/content/content-catalog";

import type {
  CapsuleCatalogItem,
} from "@/lib/content/content-catalog";

import type {
  ContentStatus,
} from "@/lib/content/content-types";

const statusStyles:
  Record<ContentStatus, string> = {
    DRAFT:
      "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200",

    PUBLISHED:
      "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",

    ARCHIVED:
      "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
  };

export function CapsuleCard({
  capsule,
  enableNavigation = false,
}: {
  capsule: CapsuleCatalogItem;
  enableNavigation?: boolean;
}) {
  const metadata = capsule.metadata;

  const tags = [
    ...metadata.proficiency.map(
      ({ framework, level }) =>
        `${framework} ${level}`,
    ),

    ...metadata.skills,

    ...metadata.learningCycleStages.map(
      (stage) =>
        LEARNING_CYCLE_STAGE_LABELS[stage],
    ),
  ];

  return (
    <article className="flex min-w-0 flex-col gap-4 rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
          Learning Capsule
        </span>

        <span
          className={`rounded-md px-2 py-1 text-xs font-medium ${statusStyles[capsule.status]}`}
        >
          {CONTENT_STATUS_LABELS[capsule.status]}
        </span>
      </div>

      <div className="space-y-2">
        <h3 className="break-words text-base font-semibold">
          {capsule.title}
        </h3>

        {capsule.description && (
          <p className="break-words text-sm leading-6 text-neutral-600 dark:text-neutral-400">
            {capsule.description}
          </p>
        )}
      </div>

      {tags.length > 0 && (
        <ul
          aria-label="Pedagogical classifications"
          className="flex flex-wrap gap-1.5"
        >
          {tags.map((tag, index) => (
            <li
              key={`${tag}-${index}`}
              className="max-w-full break-words rounded-md bg-neutral-100 px-2 py-1 text-xs text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
            >
              {tag}
            </li>
          ))}
        </ul>
      )}

      {capsule.contentPackTitles.length > 0 && (
        <p className="break-words text-xs text-neutral-500 dark:text-neutral-400">
          {capsule.contentPackTitles.join(" · ")}
        </p>
      )}

      {capsule.status === "PUBLISHED" &&
        capsule.hasActiveDraft && (
          <p className="text-xs font-medium text-amber-800 dark:text-amber-200">
            New draft in progress
          </p>
        )}

      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-neutral-200 pt-4 text-xs text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
        <span>
          Version {capsule.versionNumber}
        </span>

        <span>
          {capsule.resourceCount}{" "}
          {capsule.resourceCount === 1
            ? "resource"
            : "resources"}
        </span>

        {metadata.estimatedDurationMinutes !== null && (
          <span>
            {metadata.estimatedDurationMinutes} min
          </span>
        )}
      </div>

      {enableNavigation && (
        <Link
          href={`/teacher/content/capsules/${encodeURIComponent(capsule.id)}`}
          aria-label={`Open Learning Capsule ${capsule.title}`}
          className="inline-flex min-h-10 items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-neutral-700 dark:hover:bg-neutral-800"
        >
          Open capsule
          <span aria-hidden="true" className="ml-2">
            →
          </span>
        </Link>
      )}
    </article>
  );
}
