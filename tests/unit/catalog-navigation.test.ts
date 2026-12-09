
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  CATALOG_ROUTES,
  getCatalogDetailKind,
  getCatalogRouteLabel,
  isCatalogRoute,
  normalizeCatalogPath,
  rememberCatalogRoute,
  resolveCatalogReturnRoute,
} from "@/lib/content/catalog-navigation";

describe("catalog navigation", () => {
  it("recognizes Discover", () => {
    expect(
      isCatalogRoute(CATALOG_ROUTES.discover),
    ).toBe(true);
  });

  it("recognizes Learning Capsules", () => {
    expect(
      isCatalogRoute(CATALOG_ROUTES.capsules),
    ).toBe(true);
  });

  it("recognizes Content Packs", () => {
    expect(
      isCatalogRoute(CATALOG_ROUTES.packs),
    ).toBe(true);
  });

  it("rejects unrelated routes", () => {
    expect(
      isCatalogRoute("/teacher/students"),
    ).toBe(false);
  });

  it("rejects external URLs", () => {
    expect(
      isCatalogRoute("https://example.com"),
    ).toBe(false);
  });

  it("normalizes trailing slashes", () => {
    expect(
      normalizeCatalogPath(
        "/teacher/content/capsules/",
      ),
    ).toBe(CATALOG_ROUTES.capsules);
  });

  it("recognizes capsule details", () => {
    expect(
      getCatalogDetailKind(
        "/teacher/content/capsules/capsule-1",
      ),
    ).toBe("capsule");
  });

  it("recognizes pack details", () => {
    expect(
      getCatalogDetailKind(
        "/teacher/content/packs/pack-1",
      ),
    ).toBe("pack");
  });

  it("excludes new capsule pages", () => {
    expect(
      getCatalogDetailKind(
        "/teacher/content/capsules/new",
      ),
    ).toBeNull();
  });

  it("excludes new pack pages", () => {
    expect(
      getCatalogDetailKind(
        "/teacher/content/packs/new",
      ),
    ).toBeNull();
  });

  it("excludes nested non-detail routes", () => {
    expect(
      getCatalogDetailKind(
        "/teacher/content/packs/pack-1/edit",
      ),
    ).toBeNull();
  });

  it("remembers the visited catalog", () => {
    expect(
      rememberCatalogRoute(
        CATALOG_ROUTES.discover,
        null,
      ),
    ).toBe(CATALOG_ROUTES.discover);
  });

  it("updates the remembered catalog when switching tabs", () => {
    expect(
      rememberCatalogRoute(
        CATALOG_ROUTES.packs,
        CATALOG_ROUTES.discover,
      ),
    ).toBe(CATALOG_ROUTES.packs);
  });

  it("preserves the catalog when opening a capsule", () => {
    expect(
      rememberCatalogRoute(
        "/teacher/content/capsules/capsule-1",
        CATALOG_ROUTES.discover,
      ),
    ).toBe(CATALOG_ROUTES.discover);
  });

  it("preserves the catalog when opening a pack", () => {
    expect(
      rememberCatalogRoute(
        "/teacher/content/packs/pack-1",
        CATALOG_ROUTES.discover,
      ),
    ).toBe(CATALOG_ROUTES.discover);
  });

  it("clears remembered navigation on unrelated pages", () => {
    expect(
      rememberCatalogRoute(
        "/teacher/content/assets",
        CATALOG_ROUTES.discover,
      ),
    ).toBeNull();
  });

  it("returns a capsule opened from Discover to Discover", () => {
    expect(
      resolveCatalogReturnRoute(
        "/teacher/content/capsules/capsule-1",
        CATALOG_ROUTES.discover,
      ),
    ).toBe(CATALOG_ROUTES.discover);
  });

  it("returns a pack opened from Discover to Discover", () => {
    expect(
      resolveCatalogReturnRoute(
        "/teacher/content/packs/pack-1",
        CATALOG_ROUTES.discover,
      ),
    ).toBe(CATALOG_ROUTES.discover);
  });

  it("returns a capsule to the dedicated catalog", () => {
    expect(
      resolveCatalogReturnRoute(
        "/teacher/content/capsules/capsule-1",
        CATALOG_ROUTES.capsules,
      ),
    ).toBe(CATALOG_ROUTES.capsules);
  });

  it("returns a pack to the dedicated catalog", () => {
    expect(
      resolveCatalogReturnRoute(
        "/teacher/content/packs/pack-1",
        CATALOG_ROUTES.packs,
      ),
    ).toBe(CATALOG_ROUTES.packs);
  });

  it("uses a safe fallback for direct capsule links", () => {
    expect(
      resolveCatalogReturnRoute(
        "/teacher/content/capsules/capsule-1",
        null,
      ),
    ).toBe(CATALOG_ROUTES.capsules);
  });

  it("uses a safe fallback for direct pack links", () => {
    expect(
      resolveCatalogReturnRoute(
        "/teacher/content/packs/pack-1",
        null,
      ),
    ).toBe(CATALOG_ROUTES.packs);
  });

  it("provides readable catalog labels", () => {
    expect(
      getCatalogRouteLabel(CATALOG_ROUTES.discover),
    ).toBe("Discover");

    expect(
      getCatalogRouteLabel(CATALOG_ROUTES.capsules),
    ).toBe("Learning Capsules");

    expect(
      getCatalogRouteLabel(CATALOG_ROUTES.packs),
    ).toBe("Content Packs");
  });
});
