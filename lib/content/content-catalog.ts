
import {
  getMetadataTermKey,
  normalizeMetadataTerms,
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
};

export type CapsuleCatalogSummary = {
  total: number;
  published: number;
  draft: number;
  archived: number;
};

export const CONTENT_STATUS_LABELS:
  Record<ContentStatus, string> = {
    DRAFT: "Draft",
    PUBLISHED: "Published",
    ARCHIVED: "Archived",
  };

export const LEARNING_CYCLE_STAGE_LABELS:
  Record<LearningCycleStage, string> = {
    EXPLORE: "Explore",
    CONNECT: "Connect",
    REFLECT: "Reflect",
    PRACTISE: "Practise",
  };

export const RESOURCE_TYPE_LABELS:
  Record<ResourceType, string> = {
    TEXT: "Native text",
    DOCUMENT: "Document",
    IMAGE: "Image",
    AUDIO: "Audio",
    EXTERNAL_VIDEO: "External video",
    EXTERNAL_ACTIVITY: "External activity",
    PRESENTATION: "Presentation",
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

export function filterCapsuleCatalog(
  items: readonly CapsuleCatalogItem[],
  filters: CapsuleCatalogFilters,
): CapsuleCatalogItem[] {
  const search =
    getMetadataTermKey(filters.search);

  const skill =
    getMetadataTermKey(filters.skill);

  return items.filter((item) => {
    if (
      filters.status !== "" &&
      item.status !== filters.status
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
      filters.learningCycleStage !== "" &&
      !item.metadata.learningCycleStages
        .includes(filters.learningCycleStage)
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
      ) !== getMetadataTermKey(
        filters.languageCode,
      )
    ) {
      return false;
    }

    const proficiency =
      filters.proficiency;

    if (
      proficiency &&
      !item.metadata.proficiency.some(
        (reference) =>
          getMetadataTermKey(
            reference.framework,
          ) === getMetadataTermKey(
            proficiency.framework,
          ) &&
          getMetadataTermKey(
            reference.level,
          ) === getMetadataTermKey(
            proficiency.level,
          ),
      )
    ) {
      return false;
    }

    if (
      filters.maxDurationMinutes !== undefined &&
      (
        item.metadata.estimatedDurationMinutes === null ||
        item.metadata.estimatedDurationMinutes >
          filters.maxDurationMinutes
      )
    ) {
      return false;
    }

    if (search !== "") {
      const searchableText =
        getMetadataTermKey([
          item.title,
          item.description ?? "",
          ...item.metadata.keywords,
          ...item.metadata.topics,
          ...item.metadata.skills,
          ...item.contentPackTitles,
        ].join(" "));

      if (!searchableText.includes(search)) {
        return false;
      }
    }

    return true;
  });
}
