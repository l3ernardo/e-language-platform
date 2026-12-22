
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
    : "grid grid-cols-1 gap-4 @min-[36rem]:grid-cols-2 @min-[64rem]:grid-cols-3";
}

export function getCatalogCardClass(
  view: CatalogViewMode,
): string {
  const base =
    "min-w-0 rounded-xl border border-brand-border bg-white p-4 sm:p-5 transition-colors hover:border-brand-violet/40 dark:border-neutral-800 dark:bg-neutral-900";

  return view === "list"
    ? `${base} flex flex-col gap-4 @min-[54rem]:flex-row @min-[54rem]:items-center`
    : `${base} flex h-full flex-col gap-4`;
}
