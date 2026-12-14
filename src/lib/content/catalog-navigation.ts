
export const CATALOG_ROUTES = {
  discover: "/teacher/content",
  capsules: "/teacher/content/capsules",
  packs: "/teacher/content/packs",
} as const;

export type CatalogRoute =
  (typeof CATALOG_ROUTES)[keyof typeof CATALOG_ROUTES];

export type CatalogDetailKind =
  "capsule" | "pack";

export function normalizeCatalogPath(
  pathname: string,
): string {
  return pathname.replace(/\/+$/, "") || "/";
}

export function isCatalogRoute(
  pathname: string,
): pathname is CatalogRoute {
  return Object.values(CATALOG_ROUTES).some(
    (route) => route === pathname,
  );
}

export function getCatalogDetailKind(
  pathname: string,
): CatalogDetailKind | null {
  const path = normalizeCatalogPath(pathname);

  const capsuleMatch = path.match(
    /^\/teacher\/content\/capsules\/([^/]+)$/,
  );

  if (
    capsuleMatch &&
    capsuleMatch[1] !== "new"
  ) {
    return "capsule";
  }

  const packMatch = path.match(
    /^\/teacher\/content\/packs\/([^/]+)$/,
  );

  if (
    packMatch &&
    packMatch[1] !== "new"
  ) {
    return "pack";
  }

  return null;
}

export function rememberCatalogRoute(
  pathname: string,
  previous: CatalogRoute | null,
): CatalogRoute | null {
  const path = normalizeCatalogPath(pathname);

  if (isCatalogRoute(path)) {
    return path;
  }

  if (getCatalogDetailKind(path)) {
    return previous;
  }

  return null;
}

export function resolveCatalogReturnRoute(
  pathname: string,
  previous: CatalogRoute | null,
): CatalogRoute {
  if (previous && isCatalogRoute(previous)) {
    return previous;
  }

  return getCatalogDetailKind(pathname) === "pack"
    ? CATALOG_ROUTES.packs
    : CATALOG_ROUTES.capsules;
}

export function getCatalogRouteLabel(
  route: CatalogRoute,
): string {
  switch (route) {
    case CATALOG_ROUTES.discover:
      return "Discover";

    case CATALOG_ROUTES.packs:
      return "Content Packs";

    case CATALOG_ROUTES.capsules:
      return "Learning Capsules";
  }
}
