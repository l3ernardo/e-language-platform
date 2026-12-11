
export const CATALOG_VIEW_MODES = [
  "grid",
  "list",
] as const;

export type CatalogViewMode =
  (typeof CATALOG_VIEW_MODES)[number];

export const DEFAULT_CATALOG_VIEW: CatalogViewMode =
  "grid";

export function isCatalogViewMode(
  value: unknown,
): value is CatalogViewMode {
  return value === "grid" || value === "list";
}

export function resolveCatalogViewMode(
  value: unknown,
): CatalogViewMode {
  return isCatalogViewMode(value)
    ? value
    : DEFAULT_CATALOG_VIEW;
}

export function getCatalogContainerClass(
  view: CatalogViewMode,
): string {
  return view === "list"
    ? "grid grid-cols-1 gap-3"
    : "grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3";
}

export function getCatalogCardClass(
  view: CatalogViewMode,
): string {
  const base =
    "min-w-0 rounded-xl border border-workspace-border bg-workspace-surface p-5 transition-colors duration-[180ms] motion-reduce:transition-none hover:border-brand-accent dark:hover:border-brand-accent dark:border-neutral-800 dark:bg-neutral-900";

  return view === "list"
    ? `${base} flex flex-col gap-4 lg:flex-row lg:items-center`
    : `${base} flex h-full flex-col gap-4`;
}
