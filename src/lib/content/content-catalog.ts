
import {
  getMetadataTermKey,
  normalizeMetadataTerms,
  resolveAuthenticMaterial,
} from "./content-metadata";

import type {
  LearningCycleStage,
  PedagogicalMetadata,
  ProficiencyReference,
} from "./content-metadata";

import type {
  ContentStatus,
  ResourceType,
} from "./content-types";

import {
  CONTENT_LEVELS,
  LEGACY_CONTENT_CATEGORY,
  getTaxonomySkillOptions,
  type ContentCategory,
  type PedagogicalSource,
  type PedagogicalResourceType,
} from "./content-taxonomy";

export type CapsuleCatalogItem = {
  id: string;
  versionId: string;
  versionNumber: number;
  title: string;
  description: string | null;
  status: ContentStatus;
  metadata: PedagogicalMetadata;
  contentPackIds: string[];
  contentPackTitles: string[];
  resourceTypes: ResourceType[];
  resourceCount: number;
  hasActiveDraft: boolean;
};

export type CapsuleCatalogFilters = {
  search: string;
  status: ContentStatus | "";
  skill: string;
  learningCycleStage: LearningCycleStage | "";
  contentPackId: string;

  resourceType?: ResourceType | "";
  languageCode?: string;
  proficiency?: ProficiencyReference;
  maxDurationMinutes?: number;

  category?: ContentCategory | "";
  pedagogicalSource?: PedagogicalSource | "";
  pedagogicalResourceType?: PedagogicalResourceType | "";
  level?: string;
  learningOutcome?: string;
  isAuthenticMaterial?: boolean;
};

export type CapsuleCatalogSummary = {
  total: number;
  published: number;
  draft: number;
  archived: number;
};

export type LibraryPackItem = {
  id: string;
  title: string;
  description?: string | null;
  status?: ContentStatus;
};

export type LibraryCatalogItem =
  | {
      kind: "capsule";
      item: CapsuleCatalogItem;
    }
  | {
      kind: "pack";
      item: LibraryPackItem;
    };

export type CatalogSort =
  | "DEFAULT"
  | "TITLE_ASC"
  | "TITLE_DESC";

export const CONTENT_STATUS_LABELS: Record<
  ContentStatus,
  string
> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  ARCHIVED: "Archived",
};

export const LEARNING_CYCLE_STAGE_LABELS: Record<
  LearningCycleStage,
  string
> = {
  EXPLORE: "Explore",
  CONNECT: "Connect",
  REFLECT: "Reflect",
  PRACTISE: "Practise",
};

export const RESOURCE_TYPE_LABELS: Record<
  ResourceType,
  string
> = {
  TEXT: "Native text",
  DOCUMENT: "Document",
  IMAGE: "Image",
  AUDIO: "Audio",
  EXTERNAL_VIDEO: "External video",
  EXTERNAL_ACTIVITY: "External activity",
  PRESENTATION: "Presentation",
  INTERACTIVE_HTML: "Interactive HTML",
};

export function createEmptyCatalogFilters():
  CapsuleCatalogFilters {
  return {
    search: "",
    status: "",
    skill: "",
    learningCycleStage: "",
    contentPackId: "",
  };
}

export function getCatalogSummary(
  items: readonly CapsuleCatalogItem[],
): CapsuleCatalogSummary {
  return {
    total: items.length,

    published: items.filter(
      (item) => item.status === "PUBLISHED",
    ).length,

    draft: items.filter(
      (item) => item.status === "DRAFT",
    ).length,

    archived: items.filter(
      (item) => item.status === "ARCHIVED",
    ).length,
  };
}

export function getCatalogSkillOptions(
  items: readonly CapsuleCatalogItem[],
): string[] {
  return normalizeMetadataTerms(
    items.flatMap(
      (item) => item.metadata.skills,
    ),
  ).sort((a, b) => a.localeCompare(b));
}

export function getCatalogTaxonomySkillOptions(
  items: readonly CapsuleCatalogItem[],
): string[] {
  return getTaxonomySkillOptions(
    getCatalogSkillOptions(items),
  );
}

export function getCatalogLanguageOptions(
  items: readonly CapsuleCatalogItem[],
): string[] {
  return normalizeMetadataTerms(
    items.flatMap((item) =>
      item.metadata.languageCode
        ? [item.metadata.languageCode]
        : [],
    ),
  ).sort((a, b) => a.localeCompare(b));
}

export function getCatalogProficiencyOptions(
  items: readonly CapsuleCatalogItem[],
): ProficiencyReference[] {
  const unique = new Map<
    string,
    ProficiencyReference
  >();

  for (const item of items) {
    for (const reference of item.metadata.proficiency) {
      const key = JSON.stringify([
        getMetadataTermKey(reference.framework),
        getMetadataTermKey(reference.level),
      ]);

      if (!unique.has(key)) {
        unique.set(key, {
          ...reference,
        });
      }
    }
  }

  return [...unique.values()].sort(
    (a, b) =>
      a.framework.localeCompare(b.framework) ||
      a.level.localeCompare(b.level),
  );
}

export function getCatalogLevelOptions(
  items: readonly CapsuleCatalogItem[],
): string[] {
  return normalizeMetadataTerms([
    ...CONTENT_LEVELS,

    ...items.flatMap((item) =>
      item.metadata.proficiency.map(
        (reference) => reference.level,
      ),
    ),
  ]);
}

export function getCatalogLearningOutcomeOptions(
  items: readonly CapsuleCatalogItem[],
): string[] {
  return normalizeMetadataTerms(
    items.flatMap(
      (item) => item.metadata.learningObjectives,
    ),
  ).sort((a, b) => a.localeCompare(b));
}

/**
 * Every capsule entity belongs to the current
 * Learning Capsule discovery category.
 *
 * Historical category metadata is preserved.
 */
export function getCapsuleCategory(
  item: CapsuleCatalogItem,
): "LEARNING_CAPSULE" {
  const category = item.metadata.category;

  if (
    category === LEGACY_CONTENT_CATEGORY ||
    category === undefined ||
    category === null
  ) {
    return "LEARNING_CAPSULE";
  }

  return category;
}

/**
 * Supports current discovery categories while
 * preserving historical explicit filter callers.
 */
function matchesCapsuleCategory(
  item: CapsuleCatalogItem,
  category?: ContentCategory | "",
): boolean {
  if (!category) {
    return true;
  }

  if (category === LEGACY_CONTENT_CATEGORY) {
    return (
      item.metadata.category ===
      LEGACY_CONTENT_CATEGORY
    );
  }

  return getCapsuleCategory(item) === category;
}

export function filterCapsuleCatalog(
  items: readonly CapsuleCatalogItem[],
  filters: CapsuleCatalogFilters,
): CapsuleCatalogItem[] {
  const search =
    getMetadataTermKey(filters.search);

  const skill =
    getMetadataTermKey(filters.skill);

  const level =
    getMetadataTermKey(filters.level ?? "");

  const learningOutcome =
    getMetadataTermKey(
      filters.learningOutcome ?? "",
    );

  return items.filter((item) => {
    if (
      filters.isAuthenticMaterial !== undefined &&
      resolveAuthenticMaterial(item.metadata) !== filters.isAuthenticMaterial
    ) {
      return false;
    }

    if (
      filters.status !== "" &&
      item.status !== filters.status
    ) {
      return false;
    }

    if (
      !matchesCapsuleCategory(
        item,
        filters.category,
      )
    ) {
      return false;
    }

    if (
      filters.pedagogicalSource &&
      item.metadata.pedagogicalSource !==
        filters.pedagogicalSource
    ) {
      return false;
    }

    if (
      filters.pedagogicalResourceType &&
      !(
        item.metadata.pedagogicalResourceTypes ?? []
      ).includes(
        filters.pedagogicalResourceType,
      )
    ) {
      return false;
    }

    if (
      skill !== "" &&
      !item.metadata.skills.some(
        (value) =>
          getMetadataTermKey(value) === skill,
      )
    ) {
      return false;
    }

    if (
      level !== "" &&
      !item.metadata.proficiency.some(
        (reference) =>
          getMetadataTermKey(reference.level) ===
          level,
      )
    ) {
      return false;
    }

    if (
      learningOutcome !== "" &&
      !item.metadata.learningObjectives.some(
        (objective) =>
          getMetadataTermKey(objective) ===
          learningOutcome,
      )
    ) {
      return false;
    }

    // Retained for historical callers.
    if (
      filters.learningCycleStage !== "" &&
      !item.metadata.learningCycleStages.includes(
        filters.learningCycleStage,
      )
    ) {
      return false;
    }

    if (
      filters.contentPackId !== "" &&
      !item.contentPackIds.includes(
        filters.contentPackId,
      )
    ) {
      return false;
    }

    // Technical resource types remain supported.
    if (
      filters.resourceType &&
      !item.resourceTypes.includes(
        filters.resourceType,
      )
    ) {
      return false;
    }

    if (
      filters.languageCode &&
      getMetadataTermKey(
        item.metadata.languageCode ?? "",
      ) !==
        getMetadataTermKey(filters.languageCode)
    ) {
      return false;
    }

    const proficiency = filters.proficiency;

    if (
      proficiency &&
      !item.metadata.proficiency.some(
        (reference) =>
          getMetadataTermKey(
            reference.framework,
          ) ===
            getMetadataTermKey(
              proficiency.framework,
            ) &&
          getMetadataTermKey(reference.level) ===
            getMetadataTermKey(proficiency.level),
      )
    ) {
      return false;
    }

    if (
      filters.maxDurationMinutes !== undefined &&
      (
        item.metadata.estimatedDurationMinutes ===
          null ||
        item.metadata.estimatedDurationMinutes >
          filters.maxDurationMinutes
      )
    ) {
      return false;
    }

    if (search !== "") {
      const searchableText =
        getMetadataTermKey(
          [
            item.title,
            item.description ?? "",

            ...item.metadata.keywords,
            ...item.metadata.topics,
            ...item.metadata.skills,
            ...item.metadata.audiences,
            ...item.metadata.learningObjectives,

            ...item.metadata.proficiency.flatMap(
              (reference) => [
                reference.framework,
                reference.level,
              ],
            ),

            item.metadata.languageCode ?? "",

            ...item.contentPackTitles,
          ].join(" "),
        );

      if (!searchableText.includes(search)) {
        return false;
      }
    }

    return true;
  });
}

function matchesPack(
  pack: LibraryPackItem,
  capsules: readonly CapsuleCatalogItem[],
  filters: CapsuleCatalogFilters,
): boolean {
  if (
    filters.category &&
    filters.category !== "CONTENT_PACK"
  ) {
    return false;
  }

  if (
    filters.status &&
    pack.status !== filters.status
  ) {
    return false;
  }

  if (
    filters.contentPackId &&
    pack.id !== filters.contentPackId
  ) {
    return false;
  }

  const search =
    getMetadataTermKey(filters.search);

  const packMatchesSearch =
    search === "" ||
    getMetadataTermKey(
      [
        pack.title,
        pack.description ?? "",
      ].join(" "),
    ).includes(search);

  const hasMetadataFilters = Boolean(
    filters.isAuthenticMaterial !== undefined ||
    filters.skill ||
      filters.level ||
      filters.learningOutcome ||
      filters.pedagogicalSource ||
      filters.pedagogicalResourceType ||
      filters.languageCode ||
      filters.proficiency ||
      filters.resourceType ||
      filters.learningCycleStage ||
      filters.maxDurationMinutes !== undefined,
  );

  if (
    packMatchesSearch &&
    !hasMetadataFilters
  ) {
    return true;
  }

  const members = capsules.filter(
    (capsule) =>
      capsule.contentPackIds.includes(pack.id),
  );

  return (
    filterCapsuleCatalog(
      members,
      {
        ...filters,

        // Status belongs to the pack itself.
        status: "",

        // Pack members remain capsule entities.
        category: "",

        contentPackId: "",

        search: packMatchesSearch
          ? ""
          : filters.search,
      },
    ).length > 0
  );
}

export function buildLibraryCatalog(
  capsules: readonly CapsuleCatalogItem[],
  packs: readonly LibraryPackItem[],
  filters: CapsuleCatalogFilters,
  sort: CatalogSort = "DEFAULT",
): LibraryCatalogItem[] {
  const capsuleItems: LibraryCatalogItem[] =
    filterCapsuleCatalog(
      capsules,
      filters,
    ).map((item) => ({
      kind: "capsule",
      item,
    }));

  const packItems: LibraryCatalogItem[] =
    packs
      .filter((pack) =>
        matchesPack(
          pack,
          capsules,
          filters,
        ),
      )
      .map((item) => ({
        kind: "pack",
        item,
      }));

  const results = [
    ...capsuleItems,
    ...packItems,
  ];

  if (sort === "DEFAULT") {
    return results;
  }

  const direction =
    sort === "TITLE_ASC" ? 1 : -1;

  return results.sort(
    (a, b) =>
      direction *
        a.item.title.localeCompare(
          b.item.title,
        ) ||
      a.item.id.localeCompare(b.item.id),
  );
}
