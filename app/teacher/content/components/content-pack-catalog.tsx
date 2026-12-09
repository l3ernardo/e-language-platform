
"use client";

import { useMemo, useState } from "react";

import {
  createEmptyContentPackFilters,
  searchContentPackCatalog,
  type ContentPackCatalogFilters,
  type ContentPackCatalogSort,
  type SearchableContentPack,
} from "@/lib/content/content-pack-catalog";

import {
  getPackFilterChips,
  removePackFilter,
  type PackFilterKey,
} from "@/lib/content/content-filter-chips";

import {
  CONTENT_STATUS_LABELS,
} from "@/lib/content/content-catalog";

import {
  CONTENT_STATUSES,
  type ContentStatus,
} from "@/lib/content/content-types";

import { ActiveFilterChips } from "./active-filter-chips";
import { ContentPackCard } from "./content-pack-card";

const fieldClass =
  "w-full min-w-0 rounded-md border border-neutral-300 bg-white px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-neutral-700 dark:bg-neutral-950";

const buttonClass =
  "rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-40 dark:border-neutral-700";

const sortOptions: {
  value: ContentPackCatalogSort;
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
    value: "CAPSULE_COUNT_DESC",
    label: "Most capsules",
  },
  {
    value: "CAPSULE_COUNT_ASC",
    label: "Fewest capsules",
  },
];

export function ContentPackCatalog({
  packs,
}: {
  packs: readonly SearchableContentPack[];
}) {
  const [filters, setFilters] =
    useState<ContentPackCatalogFilters>(
      createEmptyContentPackFilters,
    );

  const [page, setPage] = useState(1);

  const pageSize = 12;

  const visiblePacks = useMemo(
    () => searchContentPackCatalog(packs, filters),
    [packs, filters],
  );

  const activeFilterChips = useMemo(
    () => getPackFilterChips(filters),
    [filters],
  );

  const pageCount = Math.max(
    1,
    Math.ceil(visiblePacks.length / pageSize),
  );

  const currentPage = Math.min(page, pageCount);

  const paginatedPacks = visiblePacks.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  function updateFilter<
    Key extends keyof ContentPackCatalogFilters,
  >(
    key: Key,
    value: ContentPackCatalogFilters[Key],
  ) {
    setFilters((current) => ({
      ...current,
      [key]: value,
    }));

    setPage(1);
  }

  function handleRemoveFilter(key: PackFilterKey) {
    setFilters((current) =>
      removePackFilter(current, key),
    );

    setPage(1);
  }

  function clearFilters() {
    setFilters(createEmptyContentPackFilters());
    setPage(1);
  }

  const hasFilters = activeFilterChips.length > 0;

  const canClear =
    hasFilters ||
    filters.search !== "" ||
    filters.sort !== "DEFAULT";

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold">
            Find Content Packs
          </h3>

          <button
            type="button"
            disabled={!canClear}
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
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m16 16 4 4" />
            </svg>

            <input
              type="search"
              maxLength={200}
              value={filters.search}
              placeholder="Search pack titles and descriptions..."
              onChange={(event) =>
                updateFilter("search", event.target.value)
              }
              className={`${fieldClass} pl-10`}
            />
          </div>
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-2">
            <span className="text-sm font-medium">
              Status
            </span>

            <select
              value={filters.status}
              onChange={(event) =>
                updateFilter(
                  "status",
                  event.target.value as ContentStatus | "",
                )
              }
              className={fieldClass}
            >
              <option value="">
                All statuses
              </option>

              {CONTENT_STATUSES.map((status) => (
                <option
                  key={status}
                  value={status}
                >
                  {CONTENT_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium">
              Sort by
            </span>

            <select
              value={filters.sort}
              onChange={(event) =>
                updateFilter(
                  "sort",
                  event.target.value as ContentPackCatalogSort,
                )
              }
              className={fieldClass}
            >
              {sortOptions.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <ActiveFilterChips
          chips={activeFilterChips}
          onRemove={handleRemoveFilter}
          onClear={clearFilters}
        />
      </section>

      <section className="space-y-4">
        <div className="space-y-1">
          <h3 className="font-semibold">
            {hasFilters
              ? "Search results"
              : "Pack catalog"}
          </h3>

          <p
            role="status"
            aria-live="polite"
            className="text-sm text-neutral-500"
          >
            {visiblePacks.length}{" "}
            {visiblePacks.length === 1
              ? "collection"
              : "collections"}

            {hasFilters && (
              <> of {packs.length}</>
            )}
          </p>
        </div>

        {paginatedPacks.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {paginatedPacks.map((pack) => (
              <ContentPackCard
                key={pack.id}
                pack={pack}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-3 rounded-lg border border-dashed border-neutral-300 bg-white p-8 text-center dark:border-neutral-700 dark:bg-neutral-900">
            <h4 className="font-semibold">
              {packs.length === 0
                ? "No Content Packs yet"
                : "No matching Content Packs"}
            </h4>

            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              {packs.length === 0
                ? "Create your first collection to organize teaching content."
                : "Try a different search or clear your filters."}
            </p>

            {canClear && (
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
            aria-label="Content Pack pagination"
            className="flex flex-wrap items-center justify-center gap-4"
          >
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
              className={buttonClass}
            >
              Previous
            </button>

            <span className="text-sm">
              Page {currentPage} of {pageCount}
            </span>

            <button
              type="button"
              disabled={currentPage === pageCount}
              onClick={() => setPage(currentPage + 1)}
              className={buttonClass}
            >
              Next
            </button>
          </nav>
        )}
      </section>
    </div>
  );
}
