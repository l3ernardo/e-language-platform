
import {
  getMetadataTermKey,
} from "./content-metadata";

import type {
  CapsuleCatalogItem,
} from "./content-catalog";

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
 * A capsule belonging to multiple packs contributes
 * to the count of each pack independently.
 *
 * The supplied data must already be authorized.
 */
export function buildContentPackCatalog(
  packs:
    readonly ContentPackCatalogDefinition[],

  capsules:
    readonly CapsuleCatalogItem[],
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

      description:
        pack.description ?? null,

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
  packs:
    readonly ContentPackCatalogItem[],

  contentPackId: string,
): ContentPackCatalogItem | null {
  return (
    packs.find(
      (pack) =>
        pack.id === contentPackId,
    ) ?? null
  );
}

export function filterContentPackCatalog(
  packs:
    readonly ContentPackCatalogItem[],

  search: string,
): ContentPackCatalogItem[] {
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
