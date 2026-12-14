
import {
  getMetadataTermKey,
} from "./content-metadata";

import type {
  CapsuleCatalogItem,
} from "./content-catalog";

import type {
  ContentStatus,
} from "./content-types";

export type ContentPackCatalogDefinition = {
  id: string;
  title: string;
  description?: string | null;
};

export type ContentPackCatalogItem = {
  id: string;
  title: string;
  description: string | null;

  totalCapsules: number;
  publishedCapsules: number;
  draftCapsules: number;
  archivedCapsules: number;
};

export type SearchableContentPack =
  ContentPackCatalogItem & {
    status?: ContentStatus;
    revision?: number;
  };

export type ContentPackCatalogSort =
  | "DEFAULT"
  | "TITLE_ASC"
  | "TITLE_DESC"
  | "CAPSULE_COUNT_DESC"
  | "CAPSULE_COUNT_ASC";

export type ContentPackCatalogFilters = {
  search: string;
  status: ContentStatus | "";
  sort: ContentPackCatalogSort;
};

export function createEmptyContentPackFilters():
  ContentPackCatalogFilters {
  return {
    search: "",
    status: "",
    sort: "DEFAULT",
  };
}

/**
 * Pack membership is determined using identifiers,
 * not titles or ownership assumptions.
 */
export function getCapsulesForContentPack(
  contentPackId: string,
  capsules: readonly CapsuleCatalogItem[],
): CapsuleCatalogItem[] {
  return capsules.filter(
    (capsule) =>
      capsule.contentPackIds.includes(
        contentPackId,
      ),
  );
}

/**
 * Creates the read-oriented pack catalog.
 *
 * The supplied data must already be authorized.
 */
export function buildContentPackCatalog(
  packs: readonly ContentPackCatalogDefinition[],
  capsules: readonly CapsuleCatalogItem[],
): ContentPackCatalogItem[] {
  return packs.map((pack) => {
    const members =
      getCapsulesForContentPack(
        pack.id,
        capsules,
      );

    return {
      id: pack.id,
      title: pack.title,
      description: pack.description ?? null,

      totalCapsules: members.length,

      publishedCapsules: members.filter(
        (capsule) =>
          capsule.status === "PUBLISHED",
      ).length,

      draftCapsules: members.filter(
        (capsule) =>
          capsule.status === "DRAFT",
      ).length,

      archivedCapsules: members.filter(
        (capsule) =>
          capsule.status === "ARCHIVED",
      ).length,
    };
  });
}

export function findContentPack(
  packs: readonly ContentPackCatalogItem[],
  contentPackId: string,
): ContentPackCatalogItem | null {
  return (
    packs.find(
      (pack) =>
        pack.id === contentPackId,
    ) ?? null
  );
}

/**
 * Preserves the existing text search contract
 * and additional properties on catalog records.
 */
export function filterContentPackCatalog<
  T extends ContentPackCatalogItem,
>(
  packs: readonly T[],
  search: string,
): T[] {
  const normalizedSearch =
    getMetadataTermKey(search);

  if (!normalizedSearch) {
    return [...packs];
  }

  return packs.filter((pack) => {
    const searchableText =
      getMetadataTermKey([
        pack.title,
        pack.description ?? "",
      ].join(" "));

    return searchableText.includes(
      normalizedSearch,
    );
  });
}

export function searchContentPackCatalog<
  T extends SearchableContentPack,
>(
  packs: readonly T[],
  filters: ContentPackCatalogFilters,
): T[] {
  const results =
    filterContentPackCatalog(
      packs,
      filters.search,
    ).filter(
      (pack) =>
        !filters.status ||
        pack.status === filters.status,
    );

  if (filters.sort === "DEFAULT") {
    return results;
  }

  return results.sort((a, b) => {
    let comparison = 0;

    switch (filters.sort) {
      case "TITLE_ASC":
        comparison =
          a.title.localeCompare(b.title);
        break;

      case "TITLE_DESC":
        comparison =
          b.title.localeCompare(a.title);
        break;

      case "CAPSULE_COUNT_DESC":
        comparison =
          b.totalCapsules - a.totalCapsules;
        break;

      case "CAPSULE_COUNT_ASC":
        comparison =
          a.totalCapsules - b.totalCapsules;
        break;
    }

    return (
      comparison ||
      a.title.localeCompare(b.title) ||
      a.id.localeCompare(b.id)
    );
  });
}
