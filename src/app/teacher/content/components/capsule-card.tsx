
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
  resolveAuthenticMaterial,
} from "@/lib/content/content-metadata";

import {
  getCatalogCardClass,
  type CatalogViewMode,
} from "@/lib/content/catalog-presentation";

import type {
  ContentStatus,
} from "@/lib/content/content-types";

const statusStyles: Record<
  ContentStatus,
  string
> = {
  DRAFT:
    "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200",

  PUBLISHED:
    "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",

  ARCHIVED:
    "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
};

const tagClass =
  "max-w-full break-words rounded-md bg-brand-surface px-2 py-1 text-xs font-medium text-brand-muted dark:bg-neutral-800 dark:text-neutral-300";

const labelClass =
  "text-xs font-medium text-brand-muted dark:text-neutral-400";

export function CapsuleCard({
  capsule,
  enableNavigation = false,
  view = "grid",
}: {
  capsule: CapsuleCatalogItem;
  enableNavigation?: boolean;
  view?: CatalogViewMode;
}) {
  const metadata = capsule.metadata;

  const isList = view === "list";

  const category =
    getCapsuleCategory(capsule);

  const categoryLabel =
    CONTENT_CATEGORY_LABELS[category];

  const authenticity =
    resolveAuthenticMaterial(metadata);

  const sourceLabel =
    metadata.pedagogicalSource &&
    metadata.pedagogicalSource !==
      "AUTHENTIC_MATERIAL"
      ? PEDAGOGICAL_SOURCE_LABELS[
          metadata.pedagogicalSource
        ]
      : null;

  const levels = normalizeMetadataTerms(
    metadata.proficiency.map(
      (reference) => reference.level,
    ),
  );

  const skills =
    normalizeMetadataTerms(
      metadata.skills,
    );

  const resourceTypes =
    normalizeMetadataTerms(
      (
        metadata.pedagogicalResourceTypes ?? []
      ).map(
        (type) =>
          PEDAGOGICAL_RESOURCE_TYPE_LABELS[
            type
          ],
      ),
    );

  const outcomes =
    normalizeMetadataTerms(
      metadata.learningObjectives,
    );

  const duration =
    metadata.estimatedDurationMinutes;

  return (
    <article
      className={getCatalogCardClass(view)}
    >
      <div
        className={
          isList
            ? "min-w-0 flex-1 space-y-3"
            : "min-w-0 space-y-3"
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={labelClass}>
            {categoryLabel}
          </span>

          <span
            className={`rounded-md px-2 py-1 text-xs font-medium ${statusStyles[capsule.status]}`}
          >
            {CONTENT_STATUS_LABELS[
              capsule.status
            ]}
          </span>
        </div>

        <h3 className="break-words text-base font-semibold leading-6 text-brand-deep-navy dark:text-neutral-100">
          {capsule.title}
        </h3>

        {capsule.description && (
          <p className="line-clamp-2 break-words text-sm leading-6 text-brand-muted dark:text-neutral-400">
            {capsule.description}
          </p>
        )}

        {(levels.length > 0 ||
          skills.length > 0 ||
          duration !== null) && (
          <ul
            aria-label="Levels, skills and duration"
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

            {duration !== null && (
              <li className={tagClass}>
                {duration} min
              </li>
            )}
          </ul>
        )}

        {outcomes.length > 0 && (
          <div className="space-y-1">
            <p className={labelClass}>
              Learning outcome
            </p>

            <p className="line-clamp-2 break-words text-sm leading-5">
              {outcomes[0]}
            </p>

            {outcomes.length > 1 && (
              <p className="text-xs text-brand-muted dark:text-neutral-400">
                +{outcomes.length - 1} more{" "}
                {outcomes.length === 2
                  ? "outcome"
                  : "outcomes"}
              </p>
            )}
          </div>
        )}
      </div>

      <div
        className={
          isList
            ? "min-w-0 space-y-3 lg:w-64 lg:shrink-0 lg:border-l lg:border-brand-border lg:pl-4 dark:lg:border-neutral-800"
            : "min-w-0 space-y-3"
        }
      >
        {resourceTypes.length > 0 && (
          <div className="space-y-2">
            <p className={labelClass}>
              Resource types
            </p>

            <ul className="flex flex-wrap gap-1.5">
              {resourceTypes.map(
                (type) => (
                  <li
                    key={type}
                    className={tagClass}
                  >
                    {type}
                  </li>
                ),
              )}
            </ul>
          </div>
        )}

        {(sourceLabel ||
          authenticity !== null) && (
          <div className="flex flex-wrap items-center gap-2">
            {sourceLabel && (
              <span className={tagClass}>
                {sourceLabel}
              </span>
            )}

            {authenticity !== null && (
              <span className={tagClass}>
                {authenticity
                  ? "Authentic material"
                  : "Not authentic"}
              </span>
            )}
          </div>
        )}

        {capsule.contentPackTitles.length >
          0 && (
          <p className="break-words text-xs text-brand-muted dark:text-neutral-400">
            {capsule.contentPackTitles.join(
              " · ",
            )}
          </p>
        )}

        {capsule.status === "PUBLISHED" &&
          capsule.hasActiveDraft && (
            <p className="text-xs font-medium text-amber-800 dark:text-amber-200">
              New draft in progress
            </p>
          )}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-brand-muted dark:text-neutral-400">
          <span>
            Version {capsule.versionNumber}
          </span>

          <span>
            {capsule.resourceCount}{" "}
            {capsule.resourceCount === 1
              ? "resource"
              : "resources"}
          </span>
        </div>
      </div>

      {enableNavigation && (
        <div
          className={
            isList
              ? "shrink-0"
              : "mt-auto border-t border-brand-border pt-4 dark:border-neutral-800"
          }
        >
          <Link
            href={`/teacher/content/capsules/${encodeURIComponent(capsule.id)}`}
            aria-label={`View Building Block ${capsule.title}`}
            className="inline-flex min-h-10 w-full items-center justify-center rounded-md border border-brand-border px-3 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
          >
            View capsule

            <span
              aria-hidden="true"
              className="ml-2"
            >
              →
            </span>
          </Link>
        </div>
      )}
    </article>
  );
}
