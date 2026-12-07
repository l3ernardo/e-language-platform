
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import {
  CONTENT_STATUS_LABELS,
  LEARNING_CYCLE_STAGE_LABELS,
  RESOURCE_TYPE_LABELS,
  createEmptyCatalogFilters,
  filterCapsuleCatalog,
  getCatalogSkillOptions,
  getCatalogLanguageOptions,
  getCatalogProficiencyOptions,
  getCatalogSummary,
} from "@/lib/content/content-catalog";

import type {
  CapsuleCatalogFilters,
  CapsuleCatalogItem,
} from "@/lib/content/content-catalog";

import {
  CONTENT_STATUSES,
  RESOURCE_TYPES,
  type ContentStatus,
  type ResourceType,
} from "@/lib/content/content-types";

import {
  LEARNING_CYCLE_STAGES,
  type LearningCycleStage,
} from "@/lib/content/content-metadata";

import { CapsuleCard } from "./components/capsule-card";
import { ContentSummary } from "./components/content-summary";

type ContentPackOption = {
  id: string;
  title: string;
};

type FilterOption = {
  value: string;
  label: string;
};

const fieldClass =
  "w-full min-w-0 rounded-md border border-neutral-300 bg-white px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-neutral-700 dark:bg-neutral-950";

const buttonClass =
  "rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-40 dark:border-neutral-700";

function CatalogSelect({
  label,
  value,
  options,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  options: FilterOption[];
  placeholder: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium">
        {label}
      </span>

      <select
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
        className={fieldClass}
      >
        <option value="">{placeholder}</option>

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
}: {
  capsules: readonly CapsuleCatalogItem[];
  contentPacks: readonly ContentPackOption[];
  isDevelopmentPreview?: boolean;
  initialContentPackId?: string;
  showCreateButton?: boolean;
}) {
  const [filters, setFilters] =
    useState<CapsuleCatalogFilters>(() => ({
      ...createEmptyCatalogFilters(),
      contentPackId: initialContentPackId,
    }));

  const [page, setPage] = useState(1);

  const pageSize = 12;

  const summary = useMemo(
    () => getCatalogSummary(capsules),
    [capsules],
  );

  const skills = useMemo(
    () => getCatalogSkillOptions(capsules),
    [capsules],
  );

  const languages = useMemo(
    () => getCatalogLanguageOptions(capsules),
    [capsules],
  );

  const proficiency = useMemo(
    () => getCatalogProficiencyOptions(capsules),
    [capsules],
  );

  const visibleCapsules = useMemo(
    () => filterCapsuleCatalog(capsules, filters),
    [capsules, filters],
  );

  const pageCount = Math.max(
    1,
    Math.ceil(visibleCapsules.length / pageSize),
  );

  const currentPage = Math.min(page, pageCount);

  const paginatedCapsules = visibleCapsules.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  function updateFilter<
    Key extends keyof CapsuleCatalogFilters,
  >(
    key: Key,
    value: CapsuleCatalogFilters[Key],
  ) {
    setFilters((current) => ({
      ...current,
      [key]: value,
    }));

    setPage(1);
  }

  function clearFilters() {
    setFilters(createEmptyCatalogFilters());
    setPage(1);
  }

  const hasFilters = Object.values(filters).some(
    (value) =>
      value !== "" &&
      value !== undefined &&
      value !== null,
  );

  const newCapsuleHref = initialContentPackId
    ? `/teacher/content/capsules/new?packId=${encodeURIComponent(initialContentPackId)}`
    : "/teacher/content/capsules/new";

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h2 className="text-2xl font-semibold tracking-tight">
            Learning Capsules
          </h2>

          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Create, organize and reuse your teaching content.
          </p>
        </div>

        {showCreateButton && (
          <Link
            href={newCapsuleHref}
            className="rounded-md bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 dark:bg-white dark:text-neutral-900"
          >
            + New capsule
          </Link>
        )}
      </header>

      {isDevelopmentPreview && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
          Development preview.
        </p>
      )}

      <ContentSummary summary={summary} />

      <section className="space-y-4 rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold">
            Find learning content
          </h3>

          <button
            type="button"
            disabled={!hasFilters}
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

          <input
            type="search"
            value={filters.search}
            maxLength={200}
            placeholder="Search titles, topics or keywords..."
            onChange={(event) =>
              updateFilter("search", event.target.value)
            }
            className={fieldClass}
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <CatalogSelect
            label="Status"
            value={filters.status}
            placeholder="All statuses"
            options={CONTENT_STATUSES.map((status) => ({
              value: status,
              label: CONTENT_STATUS_LABELS[status],
            }))}
            onChange={(value) =>
              updateFilter(
                "status",
                value as ContentStatus | "",
              )
            }
          />

          <CatalogSelect
            label="Skill"
            value={filters.skill}
            placeholder="All skills"
            options={skills.map((skill) => ({
              value: skill,
              label: skill,
            }))}
            onChange={(value) =>
              updateFilter("skill", value)
            }
          />

          <CatalogSelect
            label="Learning Cycle"
            value={filters.learningCycleStage}
            placeholder="All stages"
            options={LEARNING_CYCLE_STAGES.map(
              (stage) => ({
                value: stage,
                label: LEARNING_CYCLE_STAGE_LABELS[stage],
              }),
            )}
            onChange={(value) =>
              updateFilter(
                "learningCycleStage",
                value as LearningCycleStage | "",
              )
            }
          />

          <CatalogSelect
            label="Content Pack"
            value={filters.contentPackId}
            placeholder="All packs"
            options={contentPacks.map((pack) => ({
              value: pack.id,
              label: pack.title,
            }))}
            onChange={(value) =>
              updateFilter("contentPackId", value)
            }
          />

          <CatalogSelect
            label="Resource type"
            value={filters.resourceType ?? ""}
            placeholder="All resource types"
            options={RESOURCE_TYPES.map((type) => ({
              value: type,
              label: RESOURCE_TYPE_LABELS[type],
            }))}
            onChange={(value) =>
              updateFilter(
                "resourceType",
                value as ResourceType | "",
              )
            }
          />

          <CatalogSelect
            label="Language"
            value={filters.languageCode ?? ""}
            placeholder="All languages"
            options={languages.map((language) => ({
              value: language,
              label: language,
            }))}
            onChange={(value) =>
              updateFilter("languageCode", value)
            }
          />

          <CatalogSelect
            label="Proficiency"
            value={
              filters.proficiency
                ? JSON.stringify([
                    filters.proficiency.framework,
                    filters.proficiency.level,
                  ])
                : ""
            }
            placeholder="All levels"
            options={proficiency.map((reference) => ({
              value: JSON.stringify([
                reference.framework,
                reference.level,
              ]),
              label: `${reference.framework} ${reference.level}`,
            }))}
            onChange={(value) =>
              updateFilter(
                "proficiency",
                proficiency.find(
                  (reference) =>
                    JSON.stringify([
                      reference.framework,
                      reference.level,
                    ]) === value,
                ),
              )
            }
          />

          <CatalogSelect
            label="Maximum duration"
            value={
              filters.maxDurationMinutes?.toString()
              ?? ""
            }
            placeholder="Any duration"
            options={[5, 10, 15, 20, 30, 60].map(
              (minutes) => ({
                value: String(minutes),
                label: `${minutes} minutes`,
              }),
            )}
            onChange={(value) =>
              updateFilter(
                "maxDurationMinutes",
                value === ""
                  ? undefined
                  : Number(value),
              )
            }
          />
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold">
            Capsule catalog
          </h3>

          <p
            role="status"
            aria-live="polite"
            className="text-sm text-neutral-600 dark:text-neutral-400"
          >
            {visibleCapsules.length}{" "}
            {visibleCapsules.length === 1
              ? "capsule"
              : "capsules"}
          </p>
        </div>

        {paginatedCapsules.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {paginatedCapsules.map((capsule) => (
              <CapsuleCard
                key={capsule.id}
                capsule={capsule}
                enableNavigation={true}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-3 rounded-lg border border-dashed border-neutral-300 bg-white p-8 text-center dark:border-neutral-700 dark:bg-neutral-900">
            <h4 className="font-semibold">
              {capsules.length === 0
                ? "Your library is empty"
                : "No matching capsules"}
            </h4>

            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              {capsules.length === 0
                ? "Create your first Learning Capsule."
                : "Try a different search or clear your filters."}
            </p>

            {hasFilters && (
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
            className="flex items-center justify-center gap-4"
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
