
"use client";

import type {
  FilterChip,
} from "@/lib/content/content-filter-chips";

export function ActiveFilterChips<
  Key extends string,
>({
  chips,
  onRemove,
  onClear,
}: {
  chips: readonly FilterChip<Key>[];
  onRemove: (key: Key) => void;
  onClear: () => void;
}) {
  if (chips.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Active filters"
      className="space-y-3 border-t border-neutral-200 pt-4 dark:border-neutral-800"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p
          aria-live="polite"
          className="text-sm font-medium"
        >
          Active filters ({chips.length})
        </p>

        <button
          type="button"
          onClick={onClear}
          className="rounded-md px-2 py-1 text-sm font-medium text-neutral-600 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 dark:text-neutral-300"
        >
          Clear all
        </button>
      </div>

      <ul className="flex flex-wrap gap-2">
        {chips.map((chip) => (
          <li
            key={chip.key}
            className="min-w-0 max-w-full"
          >
            <button
              type="button"
              onClick={() => onRemove(chip.key)}
              aria-label={`Remove filter: ${chip.label}`}
              title={`Remove filter: ${chip.label}`}
              className="inline-flex max-w-full items-center gap-2 rounded-full border border-brand-accent/40 bg-brand-accent-soft px-3 py-1.5 text-left text-xs font-medium text-brand-charcoal transition-colors hover:bg-brand-accent focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-brand-accent/60 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
            >
              <span className="min-w-0 break-words">
                {chip.label}
              </span>

              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                className="size-3 shrink-0"
              >
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
