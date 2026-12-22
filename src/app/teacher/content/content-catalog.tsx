"use client";

import { useMemo } from "react";
import Link from "next/link";

import {
  CONTENT_STATUS_LABELS,
  createEmptyCatalogFilters,
  getCatalogTaxonomySkillOptions,
  getCatalogLanguageOptions,
  getCatalogLevelOptions,
  getCatalogLearningOutcomeOptions,
  getCatalogSummary,
  buildLibraryCatalog,
  type CapsuleCatalogFilters,
  type CapsuleCatalogItem,
  type LibraryPackItem,
} from "@/lib/content/content-catalog";

import {
  buildContentPackCatalog,
} from "@/lib/content/content-pack-catalog";

import {
  getCapsuleFilterChips,
  removeCapsuleFilter,
} from "@/lib/content/content-filter-chips";

import {
  CONTENT_STATUSES,
  type ContentStatus,
} from "@/lib/content/content-types";

import {
  CONTENT_CATEGORIES,
  CONTENT_CATEGORY_LABELS,
  CONTENT_DURATION_OPTIONS,
  CURRENT_PEDAGOGICAL_SOURCES,
  PEDAGOGICAL_SOURCE_LABELS,
  CURRENT_PEDAGOGICAL_RESOURCE_TYPES,
  PEDAGOGICAL_RESOURCE_TYPE_LABELS,
  type ContentCategory,
  type PedagogicalSource,
  type PedagogicalResourceType,
} from "@/lib/content/content-taxonomy";

import {
  getCatalogContainerClass,
  type CatalogViewMode,
} from "@/lib/content/catalog-presentation";

import {
  sortLibraryPresentation,
  type EnhancedCatalogSort,
} from "@/lib/content/catalog-sorting";

import {
  useCapsuleViewState,
} from "./components/catalog-state-provider";

import {
  CatalogViewControls,
} from "./components/catalog-view-controls";

import {
  ActiveFilterChips,
} from "./components/active-filter-chips";

import {
  CapsuleCard,
} from "./components/capsule-card";

import {
  ContentPackCard,
} from "./components/content-pack-card";

import {
  ContentSummary,
} from "./components/content-summary";

type FilterOption = {
  value: string;
  label: string;
};

type ContentCatalogProps = {
  capsules: readonly CapsuleCatalogItem[];
  contentPacks: readonly LibraryPackItem[];
  isDevelopmentPreview?: boolean;
  initialContentPackId?: string;
  showCreateButton?: boolean;
  includeContentPacks?: boolean;
  presentation?: "discover" | "catalog";
};

const fieldClass =
  "min-h-11 w-full min-w-0 rounded-lg border border-brand-border bg-white px-3 py-2.5 text-sm text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100";

const buttonClass =
  "min-h-10 rounded-lg border border-brand-border px-3 py-2 text-sm font-medium text-brand-deep-navy transition-colors hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800";

const primaryButtonClass =
  "min-h-11 rounded-lg bg-brand-deep-navy px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet";

const tagClass =
  "inline-flex rounded-full bg-brand-surface px-2.5 py-1 text-xs font-medium text-brand-muted dark:bg-neutral-800 dark:text-neutral-300";

const baseSortOptions: {
  value: EnhancedCatalogSort;
  label: string;
}[] = [
  {
    value: "DEFAULT",
    label: "Default order",
  },
  {
    value: "TITLE_ASC",
    label: "Title A–Z",
  },
  {
    value: "TITLE_DESC",
    label: "Title Z–A",
  },
  {
    value: "DURATION_ASC",
    label: "Shortest duration",
  },
  {
    value: "DURATION_DESC",
    label: "Longest duration",
  },
  {
    value: "RELEVANCE",
    label: "Relevance",
  },
];

function CatalogSelect({
  label,
  value,
  options,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly FilterOption[];
  placeholder: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block min-w-0 space-y-2">
      <span className="text-sm font-medium text-brand-text dark:text-neutral-200">
        {label}
      </span>

      <select
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
        className={fieldClass}
      >
        <option value="">
          {placeholder}
        </option>

        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
          >
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function ContentCatalog({
  capsules,
  contentPacks,
  isDevelopmentPreview = false,
  initialContentPackId = "",
  showCreateButton = true,
  includeContentPacks = false,
  presentation = "catalog",
}: ContentCatalogProps) {
  const isDiscover =
    presentation === "discover";

  const { state, setState } =
    useCapsuleViewState(
      isDiscover
        ? "discover"
        : "capsules",
      initialContentPackId,
    );

  const {
    filters,
    sort,
    page,
    showMoreFilters,
    view,
  } = state;

  const pageSize = 12;

  const summary = useMemo(
    () => getCatalogSummary(capsules),
    [capsules],
  );

  const skills = useMemo(
    () =>
      getCatalogTaxonomySkillOptions(
        capsules,
      ),
    [capsules],
  );

  const languages = useMemo(
    () =>
      getCatalogLanguageOptions(
        capsules,
      ),
    [capsules],
  );

  const levels = useMemo(
    () =>
      getCatalogLevelOptions(
        capsules,
      ),
    [capsules],
  );

  const learningOutcomes = useMemo(
    () =>
      getCatalogLearningOutcomeOptions(
        capsules,
      ),
    [capsules],
  );

  const packCards = useMemo(() => {
    if (!includeContentPacks) {
      return new Map<
        string,
        ReturnType<
          typeof buildContentPackCatalog
        >[number]
      >();
    }

    const catalog =
      buildContentPackCatalog(
        contentPacks,
        capsules,
      );

    return new Map(
      catalog.map(
        (pack) =>
          [pack.id, pack] as const,
      ),
    );
  }, [
    capsules,
    contentPacks,
    includeContentPacks,
  ]);

  const visibleItems = useMemo(() => {
    const items = buildLibraryCatalog(
      capsules,
      includeContentPacks
        ? contentPacks
        : [],
      filters,
      "DEFAULT",
    );

    return sortLibraryPresentation(
      items,
      sort,
      filters.search,
    );
  }, [
    capsules,
    contentPacks,
    includeContentPacks,
    filters,
    sort,
  ]);

  const activeFilterChips = useMemo(
    () =>
      getCapsuleFilterChips(
        filters,
        contentPacks,
        initialContentPackId,
      ),
    [
      filters,
      contentPacks,
      initialContentPackId,
    ],
  );

  const sortOptions =
    baseSortOptions.map((option) =>
      option.value === "DEFAULT" &&
      !includeContentPacks
        ? {
            ...option,
            label: "Recently updated",
          }
        : option,
    );

  const pageCount = Math.max(
    1,
    Math.ceil(
      visibleItems.length / pageSize,
    ),
  );

  const currentPage =
    Math.min(page, pageCount);

  const paginatedItems =
    visibleItems.slice(
      (currentPage - 1) * pageSize,
      currentPage * pageSize,
    );

  function updateFilter<
    Key extends keyof CapsuleCatalogFilters,
  >(
    key: Key,
    value: CapsuleCatalogFilters[Key],
  ) {
    setState((current) => ({
      ...current,
      filters: {
        ...current.filters,
        [key]: value,
      },
      page: 1,
    }));
  }

  function handleRemoveFilter(
    key: keyof CapsuleCatalogFilters,
  ) {
    setState((current) => ({
      ...current,
      filters: removeCapsuleFilter(
        current.filters,
        key,
        initialContentPackId,
      ),
      page: 1,
    }));
  }

  function clearFilters() {
    setState((current) => ({
      ...current,

      filters: {
        ...createEmptyCatalogFilters(),
        contentPackId:
          initialContentPackId,
      },

      sort: "DEFAULT",
      page: 1,
    }));
  }

  function updateSort(
    value: EnhancedCatalogSort,
  ) {
    setState((current) => ({
      ...current,
      sort: value,
      page: 1,
    }));
  }

  function updateView(
    value: CatalogViewMode,
  ) {
    setState((current) => ({
      ...current,
      view: value,
    }));
  }

  function setPage(value: number) {
    setState((current) => ({
      ...current,
      page: Math.max(
        1,
        Math.min(value, pageCount),
      ),
    }));
  }

  function toggleMoreFilters() {
    setState((current) => ({
      ...current,
      showMoreFilters:
        !current.showMoreFilters,
    }));
  }

  const hasFilters =
    activeFilterChips.length > 0;

  const canClearFilters =
    hasFilters ||
    filters.search !== "" ||
    sort !== "DEFAULT";

  const shouldShowResults =
    !isDiscover || hasFilters;

  const activeMoreFilterCount = [
    Boolean(filters.status),

    filters.maxDurationMinutes !==
      undefined,

    Boolean(filters.learningOutcome),

    Boolean(filters.pedagogicalSource),

    filters.isAuthenticMaterial !==
      undefined,

    Boolean(filters.languageCode),

    Boolean(
      filters.contentPackId &&
      filters.contentPackId !==
        initialContentPackId,
    ),
  ].filter(Boolean).length;

  const categoryOptions =
    CONTENT_CATEGORIES
      .filter(
        (category) =>
          includeContentPacks ||
          category !== "CONTENT_PACK",
      )
      .map((category) => ({
        value: category,
        label:
          CONTENT_CATEGORY_LABELS[
            category
          ],
      }));

  const newCapsuleHref =
    initialContentPackId
      ? `/teacher/content/capsules/new?packId=${encodeURIComponent(initialContentPackId)}`
      : "/teacher/content/capsules/new";

  const libraryIsEmpty =
    capsules.length === 0 &&
    (
      !includeContentPacks ||
      contentPacks.length === 0
    );

  return (
    <div className="@container min-w-0 space-y-5">
      {!isDiscover && (
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight text-brand-deep-navy dark:text-neutral-100">
              {includeContentPacks
                ? "Content Library"
                : "Building Blocks"}
            </h2>

            <p className="text-sm text-brand-muted dark:text-neutral-400">
              Discover, organize and reuse
              your teaching content.
            </p>
          </div>

          {showCreateButton && (
            <div className="flex flex-wrap gap-2">
              {includeContentPacks && (
                <Link
                  href="/teacher/content/packs/new"
                  className={buttonClass}
                >
                  + New Learning Sequence
                </Link>
              )}

              <Link
                href={newCapsuleHref}
                className={
                  primaryButtonClass
                }
              >
                + New Building Block
              </Link>
            </div>
          )}
        </header>
      )}

      {isDevelopmentPreview && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
          Development preview.
        </p>
      )}

      {!isDiscover && (
        <section className="space-y-3">
          <h3 className="text-sm font-medium text-brand-muted dark:text-neutral-400">
            Learning material summary
          </h3>

          <ContentSummary
            summary={summary}
          />

          {includeContentPacks && (
            <p className="text-sm text-brand-muted dark:text-neutral-400">
              {contentPacks.length} Learning{" "}
              {contentPacks.length === 1
                ? "Sequence"
                : "Sequences"}{" "}
              also available.
            </p>
          )}
        </section>
      )}

      <section className="space-y-5 rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
            Find learning content
          </h3>

          <button
            type="button"
            disabled={!canClearFilters}
            onClick={clearFilters}
            className={buttonClass}
          >
            Clear filters
          </button>
        </div>

        <label className="block space-y-2">
          <span className="text-sm font-medium">
            Search
          </span>

          <div className="relative">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-brand-muted"
            >
              <circle
                cx="11"
                cy="11"
                r="7"
              />

              <path d="m16 16 4 4" />
            </svg>

            <input
              type="search"
              value={filters.search}
              maxLength={200}
              placeholder="Search titles, topics, keywords or learning outcomes..."
              onChange={(event) =>
                updateFilter(
                  "search",
                  event.target.value,
                )
              }
              className={`${fieldClass} pl-10`}
            />
          </div>
        </label>

        <div className="grid gap-3 @min-[32rem]:grid-cols-2 @min-[60rem]:grid-cols-4">
          {includeContentPacks && (
            <CatalogSelect
              label="Category"
              value={
                filters.category ?? ""
              }
              placeholder="All categories"
              options={categoryOptions}
              onChange={(value) =>
                updateFilter(
                  "category",
                  value as
                    | ContentCategory
                    | "",
                )
              }
            />
          )}

          <CatalogSelect
            label="Skill"
            value={filters.skill}
            placeholder="All skills"
            options={skills.map(
              (skill) => ({
                value: skill,
                label: skill,
              }),
            )}
            onChange={(value) =>
              updateFilter(
                "skill",
                value,
              )
            }
          />

          <CatalogSelect
            label="Level"
            value={filters.level ?? ""}
            placeholder="All levels"
            options={levels.map(
              (level) => ({
                value: level,
                label: level,
              }),
            )}
            onChange={(value) =>
              updateFilter(
                "level",
                value,
              )
            }
          />

          <CatalogSelect
            label="Resource type"
            value={
              filters.pedagogicalResourceType ??
              ""
            }
            placeholder="All resource types"
            options={
              CURRENT_PEDAGOGICAL_RESOURCE_TYPES.map(
                (type) => ({
                  value: type,
                  label:
                    PEDAGOGICAL_RESOURCE_TYPE_LABELS[
                      type
                    ],
                }),
              )
            }
            onChange={(value) =>
              updateFilter(
                "pedagogicalResourceType",
                value as
                  | PedagogicalResourceType
                  | "",
              )
            }
          />
        </div>

        <div className="space-y-4 border-t border-brand-border pt-4 dark:border-neutral-800">
          <button
            type="button"
            aria-expanded={
              showMoreFilters
            }
            onClick={toggleMoreFilters}
            className="flex w-full items-center justify-between gap-3 rounded-md py-2 text-left text-sm font-medium text-brand-deep-navy transition-colors hover:text-brand-violet focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100"
          >
            <span className="flex flex-wrap items-center gap-2">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                className="size-4"
              >
                <path d="M4 7h16M4 12h16M4 17h16" />

                <path d="M8 5v4M16 10v4M10 15v4" />
              </svg>

              More filters

              {activeMoreFilterCount >
                0 && (
                <span className={tagClass}>
                  {activeMoreFilterCount} active
                </span>
              )}
            </span>

            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`size-4 shrink-0 transition-transform ${
                showMoreFilters
                  ? "rotate-180"
                  : ""
              }`}
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>

          {showMoreFilters && (
            <div className="grid gap-3 @min-[32rem]:grid-cols-2 @min-[60rem]:grid-cols-4">
              <CatalogSelect
                label="Status"
                value={filters.status}
                placeholder="All statuses"
                options={
                  CONTENT_STATUSES.map(
                    (status) => ({
                      value: status,
                      label:
                        CONTENT_STATUS_LABELS[
                          status
                        ],
                    }),
                  )
                }
                onChange={(value) =>
                  updateFilter(
                    "status",
                    value as
                      | ContentStatus
                      | "",
                  )
                }
              />

              <CatalogSelect
                label="Duration"
                value={
                  filters.maxDurationMinutes
                    ?.toString() ?? ""
                }
                placeholder="Any duration"
                options={
                  CONTENT_DURATION_OPTIONS.map(
                    (minutes) => ({
                      value: String(minutes),
                      label:
                        `Up to ${minutes} minutes`,
                    }),
                  )
                }
                onChange={(value) =>
                  updateFilter(
                    "maxDurationMinutes",
                    value === ""
                      ? undefined
                      : Number(value),
                  )
                }
              />

              <CatalogSelect
                label="Learning outcome"
                value={
                  filters.learningOutcome ??
                  ""
                }
                placeholder="All learning outcomes"
                options={
                  learningOutcomes.map(
                    (outcome) => ({
                      value: outcome,
                      label: outcome,
                    }),
                  )
                }
                onChange={(value) =>
                  updateFilter(
                    "learningOutcome",
                    value,
                  )
                }
              />

              <CatalogSelect
                label="Source"
                value={
                  filters.pedagogicalSource ??
                  ""
                }
                placeholder="All sources"
                options={
                  CURRENT_PEDAGOGICAL_SOURCES.map(
                    (source) => ({
                      value: source,
                      label:
                        PEDAGOGICAL_SOURCE_LABELS[
                          source
                        ],
                    }),
                  )
                }
                onChange={(value) =>
                  updateFilter(
                    "pedagogicalSource",
                    value as
                      | PedagogicalSource
                      | "",
                  )
                }
              />

              <CatalogSelect
                label="Authentic material"
                value={
                  filters.isAuthenticMaterial ===
                  undefined
                    ? ""
                    : String(
                        filters.isAuthenticMaterial,
                      )
                }
                placeholder="All materials"
                options={[
                  {
                    value: "true",
                    label: "Authentic",
                  },
                  {
                    value: "false",
                    label: "Not authentic",
                  },
                ]}
                onChange={(value) =>
                  updateFilter(
                    "isAuthenticMaterial",
                    value === ""
                      ? undefined
                      : value === "true",
                  )
                }
              />

              <CatalogSelect
                label="Language"
                value={
                  filters.languageCode ??
                  ""
                }
                placeholder="All languages"
                options={
                  languages.map(
                    (language) => ({
                      value: language,
                      label: language,
                    }),
                  )
                }
                onChange={(value) =>
                  updateFilter(
                    "languageCode",
                    value,
                  )
                }
              />

              {!initialContentPackId &&
                !includeContentPacks &&
                !isDiscover && (
                  <CatalogSelect
                    label="Learning Sequence"
                    value={
                      filters.contentPackId
                    }
                    placeholder="All sequences"
                    options={
                      contentPacks.map(
                        (pack) => ({
                          value: pack.id,
                          label: pack.title,
                        }),
                      )
                    }
                    onChange={(value) =>
                      updateFilter(
                        "contentPackId",
                        value,
                      )
                    }
                  />
                )}
            </div>
          )}
        </div>

        <ActiveFilterChips
          chips={activeFilterChips}
          onRemove={handleRemoveFilter}
          onClear={clearFilters}
        />

        {includeContentPacks && (
          <p className="text-xs leading-5 text-brand-muted dark:text-neutral-400">
            Learning Sequences match pedagogical
            filters when at least one member
            Building Block matches all selected
            criteria.
          </p>
        )}
      </section>

      {shouldShowResults && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
                {isDiscover
                  ? "Search results"
                  : "Blocks Catalog"}
              </h3>

              <p
                role="status"
                aria-live="polite"
                className="text-sm text-brand-muted dark:text-neutral-400"
              >
                {visibleItems.length}{" "}
                {visibleItems.length === 1
                  ? "result"
                  : "results"}
              </p>
            </div>

            <CatalogViewControls
              view={view}
              sort={sort}
              sortOptions={sortOptions}
              onViewChange={updateView}
              onSortChange={updateSort}
            />
          </div>

          {paginatedItems.length > 0 ? (
            <div
              className={
                getCatalogContainerClass(
                  view,
                )
              }
            >
              {paginatedItems.map(
                (entry) => {
                  if (
                    entry.kind ===
                    "capsule"
                  ) {
                    return (
                      <CapsuleCard
                        key={`capsule:${entry.item.id}`}
                        capsule={
                          entry.item
                        }
                        view={view}
                        enableNavigation={
                          true
                        }
                      />
                    );
                  }

                  const pack =
                    packCards.get(
                      entry.item.id,
                    );

                  if (!pack) {
                    return null;
                  }

                  return (
                    <ContentPackCard
                      key={`pack:${entry.item.id}`}
                      view={view}
                      pack={{
                        ...pack,
                        status:
                          entry.item.status,
                      }}
                    />
                  );
                },
              )}
            </div>
          ) : (
            <div className="space-y-3 rounded-xl border border-dashed border-brand-border bg-white p-8 text-center dark:border-neutral-700 dark:bg-neutral-900">
              <h4 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
                {libraryIsEmpty
                  ? "Your library is empty"
                  : "No matching content"}
              </h4>

              <p className="text-sm text-brand-muted dark:text-neutral-400">
                {libraryIsEmpty
                  ? "Create your first learning material."
                  : "Try a different search or clear your filters."}
              </p>

              {canClearFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className={buttonClass}
                >
                  Reset filters
                </button>
              )}
            </div>
          )}

          {pageCount > 1 && (
            <nav
              aria-label="Catalog pagination"
              className="flex flex-wrap items-center justify-center gap-4"
            >
              <button
                type="button"
                disabled={
                  currentPage === 1
                }
                onClick={() =>
                  setPage(
                    currentPage - 1,
                  )
                }
                className={buttonClass}
              >
                Previous
              </button>

              <span className="text-sm text-brand-muted dark:text-neutral-400">
                Page {currentPage} of{" "}
                {pageCount}
              </span>

              <button
                type="button"
                disabled={
                  currentPage ===
                  pageCount
                }
                onClick={() =>
                  setPage(
                    currentPage + 1,
                  )
                }
                className={buttonClass}
              >
                Next
              </button>
            </nav>
          )}
        </section>
      )}

      {isDiscover &&
        !shouldShowResults && (
          <div className="rounded-xl border border-dashed border-brand-border bg-brand-surface/50 p-6 text-center dark:border-neutral-700 dark:bg-neutral-900">
            <p className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
              Find the right learning content
            </p>

            <p className="mt-2 text-sm text-brand-muted dark:text-neutral-400">
              Enter a search term or select
              a filter to discover matching
              Building Blocks and Learning Sequences.
            </p>
          </div>
        )}
    </div>
  );
}