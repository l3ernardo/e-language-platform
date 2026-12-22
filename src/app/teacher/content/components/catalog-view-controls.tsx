
"use client";

import type {
  CatalogViewMode,
} from "@/lib/content/catalog-presentation";

type SortOption<Value extends string> = {
  value: Value;
  label: string;
};

const buttonClass =
  "inline-flex min-h-10 min-w-10 items-center justify-center gap-2 px-3 py-2 text-sm font-medium transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet";

export function CatalogViewControls<
  SortValue extends string,
>({
  view,
  sort,
  sortOptions,
  onViewChange,
  onSortChange,
}: {
  view: CatalogViewMode;
  sort: SortValue;
  sortOptions: readonly SortOption<SortValue>[];
  onViewChange: (view: CatalogViewMode) => void;
  onSortChange: (sort: SortValue) => void;
}) {
  function viewButtonClass(
    value: CatalogViewMode,
  ) {
    return `${buttonClass} ${
      view === value
        ? "bg-brand-deep-navy text-white dark:bg-violet-950 dark:text-violet-100"
        : "bg-white text-brand-deep-navy hover:bg-brand-surface dark:bg-neutral-950 dark:text-neutral-300 dark:hover:bg-neutral-800"
    }`;
  }

  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="min-w-0 space-y-1">
        <span className="block text-xs font-medium text-brand-muted dark:text-neutral-400">
          Sort by
        </span>

        <select
          value={sort}
          onChange={(event) =>
            onSortChange(
              event.target.value as SortValue,
            )
          }
          className="min-h-10 max-w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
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

      <div className="space-y-1">
        <span className="block text-xs font-medium text-brand-muted dark:text-neutral-400">
          View
        </span>

        <div
          role="group"
          aria-label="Catalog presentation"
          className="inline-flex rounded-lg border border-brand-border dark:border-neutral-700"
        >
          <button
            type="button"
            aria-label="Grid view"
            aria-pressed={view === "grid"}
            title="Grid view"
            onClick={() => onViewChange("grid")}
            className={`${viewButtonClass("grid")} rounded-l-md`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
              className="size-4"
            >
              <rect
                x="3"
                y="3"
                width="7"
                height="7"
                rx="1"
              />

              <rect
                x="14"
                y="3"
                width="7"
                height="7"
                rx="1"
              />

              <rect
                x="3"
                y="14"
                width="7"
                height="7"
                rx="1"
              />

              <rect
                x="14"
                y="14"
                width="7"
                height="7"
                rx="1"
              />
            </svg>

            <span className="hidden sm:inline">
              Grid
            </span>
          </button>

          <button
            type="button"
            aria-label="List view"
            aria-pressed={view === "list"}
            title="List view"
            onClick={() => onViewChange("list")}
            className={`${viewButtonClass("list")} rounded-r-md`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              className="size-4"
            >
              <path d="M8 6h13M8 12h13M8 18h13" />
              <path d="M3 6h1M3 12h1M3 18h1" />
            </svg>

            <span className="hidden sm:inline">
              List
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
