
import {
  CONTENT_STATUS_LABELS,
  LEARNING_CYCLE_STAGE_LABELS,
  RESOURCE_TYPE_LABELS,
  type CapsuleCatalogFilters,
  type LibraryPackItem,
} from "./content-catalog";

import {
  CONTENT_CATEGORY_LABELS,
  PEDAGOGICAL_SOURCE_LABELS,
  PEDAGOGICAL_RESOURCE_TYPE_LABELS,
} from "./content-taxonomy";

import type {
  ContentPackCatalogFilters,
} from "./content-pack-catalog";

export type FilterChip<Key extends string> = {
  key: Key;
  label: string;
};

export function getCapsuleFilterChips(
  filters: CapsuleCatalogFilters,
  contentPacks: readonly LibraryPackItem[] = [],
  initialContentPackId = "",
): FilterChip<keyof CapsuleCatalogFilters>[] {
  const chips: FilterChip<
    keyof CapsuleCatalogFilters
  >[] = [];

  if (filters.search.trim()) {
    chips.push({
      key: "search",
      label: `Search: ${filters.search.trim()}`,
    });
  }

  if (filters.category) {
    chips.push({
      key: "category",
      label:
        CONTENT_CATEGORY_LABELS[filters.category],
    });
  }

  if (filters.skill) {
    chips.push({
      key: "skill",
      label: `Skill: ${filters.skill}`,
    });
  }

  if (filters.level) {
    chips.push({
      key: "level",
      label: `Level: ${filters.level}`,
    });
  }

  if (filters.pedagogicalResourceType) {
    chips.push({
      key: "pedagogicalResourceType",
      label:
        PEDAGOGICAL_RESOURCE_TYPE_LABELS[
          filters.pedagogicalResourceType
        ],
    });
  }

  if (filters.status) {
    chips.push({
      key: "status",
      label:
        `Status: ${CONTENT_STATUS_LABELS[filters.status]}`,
    });
  }

  if (filters.maxDurationMinutes !== undefined) {
    chips.push({
      key: "maxDurationMinutes",
      label:
        `Up to ${filters.maxDurationMinutes} minutes`,
    });
  }

  if (filters.learningOutcome) {
    chips.push({
      key: "learningOutcome",
      label:
        `Outcome: ${filters.learningOutcome}`,
    });
  }

  if (filters.pedagogicalSource) {
    chips.push({
      key: "pedagogicalSource",
      label:
        `Source: ${PEDAGOGICAL_SOURCE_LABELS[filters.pedagogicalSource]}`,
    });
  }

  if (filters.isAuthenticMaterial !== undefined) {
    chips.push({
      key: "isAuthenticMaterial",
      label: filters.isAuthenticMaterial
        ? "Authentic material"
        : "Not authentic",
    });
  }

  if (filters.languageCode) {
    chips.push({
      key: "languageCode",
      label:
        `Language: ${filters.languageCode}`,
    });
  }

  if (
    filters.contentPackId &&
    filters.contentPackId !== initialContentPackId
  ) {
    const pack = contentPacks.find(
      (item) => item.id === filters.contentPackId,
    );

    chips.push({
      key: "contentPackId",
      label: `Pack: ${pack?.title ?? "Selected pack"}`,
    });
  }

  if (filters.learningCycleStage) {
    chips.push({
      key: "learningCycleStage",
      label:
        LEARNING_CYCLE_STAGE_LABELS[
          filters.learningCycleStage
        ],
    });
  }

  if (filters.resourceType) {
    chips.push({
      key: "resourceType",
      label:
        RESOURCE_TYPE_LABELS[filters.resourceType],
    });
  }

  if (filters.proficiency) {
    chips.push({
      key: "proficiency",
      label:
        `${filters.proficiency.framework} ${filters.proficiency.level}`,
    });
  }

  return chips;
}

export function removeCapsuleFilter(
  filters: CapsuleCatalogFilters,
  key: keyof CapsuleCatalogFilters,
  initialContentPackId = "",
): CapsuleCatalogFilters {
  switch (key) {
    case "search":
    case "status":
    case "skill":
    case "learningCycleStage":
      return {
        ...filters,
        [key]: "",
      };

    case "contentPackId":
      return {
        ...filters,
        contentPackId: initialContentPackId,
      };

    default: {
      const next = { ...filters };
      delete next[key];
      return next;
    }
  }
}

export type PackFilterKey =
  "search" | "status";

export function getPackFilterChips(
  filters: ContentPackCatalogFilters,
): FilterChip<PackFilterKey>[] {
  const chips: FilterChip<PackFilterKey>[] = [];

  if (filters.search.trim()) {
    chips.push({
      key: "search",
      label: `Search: ${filters.search.trim()}`,
    });
  }

  if (filters.status) {
    chips.push({
      key: "status",
      label:
        `Status: ${CONTENT_STATUS_LABELS[filters.status]}`,
    });
  }

  return chips;
}

export function removePackFilter(
  filters: ContentPackCatalogFilters,
  key: PackFilterKey,
): ContentPackCatalogFilters {
  return {
    ...filters,
    [key]: "",
  };
}
