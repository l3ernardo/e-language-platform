"use client";

import { useMemo } from "react";

import {
  type SearchableContentPack,
} from "@/lib/content/content-pack-catalog";

import {
  CONTENT_STATUS_LABELS,
  type CapsuleCatalogItem,
} from "@/lib/content/content-catalog";

import {
  CONTENT_STATUSES,
  type ContentStatus,
} from "@/lib/content/content-types";

import {
  getMetadataTermKey,
  normalizeMetadataTerms,
} from "@/lib/content/content-metadata";

import {
  getCatalogContainerClass,
  type CatalogViewMode,
} from "@/lib/content/catalog-presentation";

import {
  sortPackPresentation,
  type EnhancedPackSort,
} from "@/lib/content/catalog-sorting";

import {
  summarizePackMembers,
  matchesPackSearch,
} from "@/lib/content/content-pack-pedagogy";

import type {
  FilterChip,
} from "@/lib/content/content-filter-chips";

import {
  usePackViewState,
  createPackViewState,
  type PackPresentationFilters,
} from "./catalog-state-provider";

import {
  CatalogViewControls,
} from "./catalog-view-controls";

import {
  ActiveFilterChips,
} from "./active-filter-chips";

import {
  ContentPackCard,
} from "./content-pack-card";

const fieldClass =
  "min-h-11 w-full min-w-0 rounded-lg border border-brand-border bg-white px-3 py-2.5 text-sm text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100";

const buttonClass =
  "min-h-10 rounded-lg border border-brand-border px-3 py-2 text-sm font-medium text-brand-deep-navy transition-colors hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800";

type PackFilterKey =
  Exclude<keyof PackPresentationFilters, "sort">;

const sortOptions: {
  value: EnhancedPackSort;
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
    label: "Most Building Blocks",
  },
  {
    value: "CAPSULE_COUNT_ASC",
    label: "Fewest Building Blocks",
  },
  {
    value: "RELEVANCE",
    label: "Relevance",
  },
];

function PackFilterSelect({
  label,
  value,
  options,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly {
    value: string;
    label: string;
  }[];
  placeholder: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block min-w-0 space-y-2">
      <span className="text-sm font-medium text-brand-text dark:text-neutral-200">
        {label}
      </span>

      <select
        className={fieldClass}
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
      >
        <option value="">
          {placeholder}
        </option>

        {value &&
          !options.some(
            (option) => option.value === value,
          ) && (
            <option value={value}>
              {value}
            </option>
          )}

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

export function ContentPackCatalog({
  packs,
  capsules,
}: {
  packs: readonly SearchableContentPack[];
  capsules: readonly CapsuleCatalogItem[];
}) {
  const { state, setState } =
    usePackViewState();

  const {
    filters,
    page,
    view,
  } = state;

  const pageSize = 12;

  const membership = useMemo(() => {
    const result = new Map<
      string,
      CapsuleCatalogItem[]
    >();

    for (const pack of packs) {
      result.set(pack.id, []);
    }

    for (const capsule of capsules) {
      for (
        const packId of new Set(
          capsule.contentPackIds,
        )
      ) {
        result.get(packId)?.push(capsule);
      }
    }

    return result;
  }, [packs, capsules]);

  const summaries = useMemo(() => {
    return new Map(
      packs.map((pack) => [
        pack.id,
        summarizePackMembers(
          membership.get(pack.id) ?? [],
        ),
      ] as const),
    );
  }, [packs, membership]);

  const filterOptions = useMemo(() => {
    const values = [...summaries.values()];

    function toOptions(
      terms: readonly string[],
    ) {
      return normalizeMetadataTerms(terms)
        .sort((a, b) => a.localeCompare(b))
        .map((term) => ({
          value: term,
          label: term,
        }));
    }

    return {
      levels: toOptions(
        values.flatMap(
          (summary) => summary.levels,
        ),
      ),

      skills: toOptions(
        values.flatMap(
          (summary) => summary.skills,
        ),
      ),

      audiences: toOptions(
        values.flatMap(
          (summary) => summary.audiences,
        ),
      ),
    };
  }, [summaries]);

  const visiblePacks = useMemo(() => {
    const matching = packs.filter((pack) => {
      if (
        filters.status &&
        pack.status !== filters.status
      ) {
        return false;
      }

      return matchesPackSearch(
        pack,
        membership.get(pack.id) ?? [],
        filters.search,
        filters,
      );
    });

    return sortPackPresentation(
      matching,
      filters.sort,
      filters.search,
    );
  }, [packs, membership, filters]);

  const activeFilterChips = useMemo(() => {
    const chips: FilterChip<PackFilterKey>[] = [];

    if (getMetadataTermKey(filters.search)) {
      chips.push({
        key: "search",
        label: `Search: ${filters.search.trim()}`,
      });
    }

    if (filters.status) {
      chips.push({
        key: "status",
        label:
          `Status: ${CONTENT_STATUS_LABELS[filters.status]}`,
      });
    }

    if (filters.level) {
      chips.push({
        key: "level",
        label: `Level: ${filters.level}`,
      });
    }

    if (filters.skill) {
      chips.push({
        key: "skill",
        label: `Skill: ${filters.skill}`,
      });
    }

    if (filters.audience) {
      chips.push({
        key: "audience",
        label: `Audience: ${filters.audience}`,
      });
    }

    return chips;
  }, [filters]);

  const pageCount = Math.max(
    1,
    Math.ceil(visiblePacks.length / pageSize),
  );

  const currentPage =
    Math.min(page, pageCount);

  const paginatedPacks =
    visiblePacks.slice(
      (currentPage - 1) * pageSize,
      currentPage * pageSize,
    );

  function updateFilter<
    Key extends keyof PackPresentationFilters,
  >(
    key: Key,
    value: PackPresentationFilters[Key],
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
    key: PackFilterKey,
  ) {
    setState((current) => ({
      ...current,
      filters: {
        ...current.filters,
        [key]: "",
      },
      page: 1,
    }));
  }

  function clearFilters() {
    setState((current) => ({
      ...current,
      filters: createPackViewState().filters,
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

  const hasFilters =
    activeFilterChips.length > 0;

  const canClear =
    hasFilters ||
    filters.search !== "" ||
    filters.sort !== "DEFAULT";

  return (
    <div className="@container min-w-0 space-y-5">
      <section className="space-y-5 rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
            Find Learning Sequences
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
          <span className="text-sm font-medium text-brand-text dark:text-neutral-200">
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
              <circle cx="11" cy="11" r="7" />
              <path d="m16 16 4 4" />
            </svg>

            <input
              type="search"
              maxLength={200}
              value={filters.search}
              placeholder="Search sequences, Building Blocks, topics or learning outcomes..."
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
          <PackFilterSelect
            label="Level"
            value={filters.level}
            placeholder="All levels"
            options={filterOptions.levels}
            onChange={(value) =>
              updateFilter("level", value)
            }
          />

          <PackFilterSelect
            label="Skill"
            value={filters.skill}
            placeholder="All skills"
            options={filterOptions.skills}
            onChange={(value) =>
              updateFilter("skill", value)
            }
          />

          <PackFilterSelect
            label="Audience"
            value={filters.audience}
            placeholder="All audiences"
            options={filterOptions.audiences}
            onChange={(value) =>
              updateFilter("audience", value)
            }
          />

          <PackFilterSelect
            label="Status"
            value={filters.status}
            placeholder="All statuses"
            options={CONTENT_STATUSES.map(
              (status) => ({
                value: status,
                label: CONTENT_STATUS_LABELS[status],
              }),
            )}
            onChange={(value) =>
              updateFilter(
                "status",
                value as ContentStatus | "",
              )
            }
          />
        </div>

        <ActiveFilterChips
          chips={activeFilterChips}
          onRemove={handleRemoveFilter}
          onClear={clearFilters}
        />

        <p className="text-xs leading-5 text-brand-muted dark:text-neutral-400">
          Pedagogical filters match Learning Sequences
          containing at least one Building Block that
          satisfies all selected pedagogical criteria.
        </p>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
              {hasFilters
                ? "Search results"
                : "Sequences Catalog"}
            </h3>

            <p
              role="status"
              aria-live="polite"
              className="text-sm text-brand-muted dark:text-neutral-400"
            >
              {visiblePacks.length}{" "}
              {visiblePacks.length === 1
                ? "sequence"
                : "sequences"}

              {hasFilters && (
                <> of {packs.length}</>
              )}
            </p>
          </div>

          <CatalogViewControls
            view={view}
            sort={filters.sort}
            sortOptions={sortOptions}
            onViewChange={updateView}
            onSortChange={(sort) =>
              updateFilter("sort", sort)
            }
          />
        </div>

        {paginatedPacks.length > 0 ? (
          <div
            className={
              getCatalogContainerClass(view)
            }
          >
            {paginatedPacks.map((pack) => (
              <ContentPackCard
                key={pack.id}
                pack={pack}
                view={view}
                pedagogy={summaries.get(pack.id)}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-3 rounded-xl border border-dashed border-brand-border bg-white p-8 text-center dark:border-neutral-700 dark:bg-neutral-900">
            <h4 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
              {packs.length === 0
                ? "No Learning Sequences yet"
                : "No matching Learning Sequences"}
            </h4>

            <p className="text-sm text-brand-muted dark:text-neutral-400">
              {packs.length === 0
                ? "Create your first sequence to organize teaching content."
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
            aria-label="Learning Sequence pagination"
            className="flex flex-wrap items-center justify-center gap-4"
          >
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() =>
                setPage(currentPage - 1)
              }
              className={buttonClass}
            >
              Previous
            </button>

            <span className="text-sm text-brand-muted dark:text-neutral-400">
              Page {currentPage} of {pageCount}
            </span>

            <button
              type="button"
              disabled={currentPage === pageCount}
              onClick={() =>
                setPage(currentPage + 1)
              }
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