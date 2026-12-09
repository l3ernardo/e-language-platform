import Link from "next/link";

import {
  CONTENT_STATUS_LABELS,
  getCapsuleCategory,
  type CapsuleCatalogItem,
} from "@/lib/content/content-catalog";

import {
  CONTENT_CATEGORY_LABELS,
  PEDAGOGICAL_SOURCE_LABELS,
  PEDAGOGICAL_RESOURCE_TYPE_LABELS,
} from "@/lib/content/content-taxonomy";

import {
  normalizeMetadataTerms,
} from "@/lib/content/content-metadata";

import type {
  ContentStatus,
} from "@/lib/content/content-types";

const statusStyles: Record<ContentStatus, string> = {
  DRAFT:
    "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200",

  PUBLISHED:
    "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",

  ARCHIVED:
    "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
};

const tagClass =
  "max-w-full break-words rounded-md bg-neutral-100 px-2 py-1 text-xs text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300";

export function CapsuleCard({
  capsule,
  enableNavigation = false,
}: {
  capsule: CapsuleCatalogItem;
  enableNavigation?: boolean;
}) {
  const metadata = capsule.metadata;

  const category = getCapsuleCategory(capsule);

  const categoryLabel =
    CONTENT_CATEGORY_LABELS[category];

  const sourceLabel = metadata.pedagogicalSource
    ? PEDAGOGICAL_SOURCE_LABELS[
        metadata.pedagogicalSource
      ]
    : null;

  const levels = normalizeMetadataTerms(
    metadata.proficiency.map(
      (reference) => reference.level,
    ),
  );

  const skills = normalizeMetadataTerms(
    metadata.skills,
  );

  const resourceTypes = (
    metadata.pedagogicalResourceTypes ?? []
  ).map(
    (type) =>
      PEDAGOGICAL_RESOURCE_TYPE_LABELS[type],
  );

  return (
    <article className="flex h-full min-w-0 flex-col gap-4 rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            {categoryLabel}
          </p>

          {sourceLabel && (
            <p className="text-xs text-neutral-500">
              {sourceLabel}
            </p>
          )}
        </div>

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
          <p className="line-clamp-3 break-words text-sm leading-6 text-neutral-600 dark:text-neutral-400">
            {capsule.description}
          </p>
        )}
      </div>

      {(levels.length > 0 || skills.length > 0) && (
        <ul
          aria-label="Levels and skills"
          className="flex flex-wrap gap-1.5"
        >
          {levels.map((level) => (
            <li
              key={`level:${level}`}
              className={tagClass}
            >
              {level}
            </li>
          ))}

          {skills.map((skill) => (
            <li
              key={`skill:${skill}`}
              className={tagClass}
            >
              {skill}
            </li>
          ))}
        </ul>
      )}

      {resourceTypes.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-neutral-500">
            Resource types
          </p>

          <ul className="flex flex-wrap gap-1.5">
            {resourceTypes.map((type) => (
              <li
                key={type}
                className={tagClass}
              >
                {type}
              </li>
            ))}
          </ul>
        </div>
      )}

      {metadata.learningObjectives.some(
        (outcome) => outcome.trim(),
      ) && (
        <div className="space-y-1">
          <p className="text-xs font-medium text-neutral-500">
            Learning outcome
          </p>

          <p className="line-clamp-2 break-words text-sm leading-5">
            {
              metadata.learningObjectives.find(
                (outcome) => outcome.trim(),
              )
            }
          </p>

          {metadata.learningObjectives.filter(
            (outcome) => outcome.trim(),
          ).length > 1 && (
            <p className="text-xs text-neutral-500">
              Additional outcomes available
              in the preview.
            </p>
          )}
        </div>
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
          aria-label={`Open ${categoryLabel} ${capsule.title}`}
          className="inline-flex min-h-10 items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-neutral-700 dark:hover:bg-neutral-800"
        >
          Open material

          <span aria-hidden="true" className="ml-2">
            →
          </span>
        </Link>
      )}
    </article>
  );
}