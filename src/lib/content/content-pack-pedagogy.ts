import {
  getMetadataTermKey,
  normalizeMetadataTerms,
} from "./content-metadata";

import {
  createEmptyCatalogFilters,
  filterCapsuleCatalog,
  type CapsuleCatalogItem,
} from "./content-catalog";

import {
  getCapsulesForContentPack,
} from "./content-pack-catalog";

export type PackPedagogicalFilters = {
  skill: string;
  level: string;
  audience: string;
};

export type PackPedagogicalSummary = {
  levels: string[];
  skills: string[];
  audiences: string[];
  learningOutcomes: string[];
  topics: string[];
  resourceCount: number;
  capsuleCount: number;
  publishedCount: number;
  draftCount: number;
  archivedCount: number;
};

export function createEmptyPackPedagogicalFilters():
  PackPedagogicalFilters {
  return {
    skill: "",
    level: "",
    audience: "",
  };
}

export function summarizePackMembers(
  members: readonly CapsuleCatalogItem[],
): PackPedagogicalSummary {
  return {
    levels: normalizeMetadataTerms(
      members.flatMap((member) =>
        member.metadata.proficiency.map(
          (reference) => reference.level,
        ),
      ),
    ),

    skills: normalizeMetadataTerms(
      members.flatMap(
        (member) => member.metadata.skills,
      ),
    ),

    audiences: normalizeMetadataTerms(
      members.flatMap(
        (member) => member.metadata.audiences,
      ),
    ),

    learningOutcomes: normalizeMetadataTerms(
      members.flatMap(
        (member) =>
          member.metadata.learningObjectives,
      ),
    ),

    topics: normalizeMetadataTerms(
      members.flatMap(
        (member) => member.metadata.topics,
      ),
    ),

    resourceCount: members.reduce(
      (total, member) =>
        total + member.resourceCount,
      0,
    ),

    capsuleCount: members.length,

    publishedCount: members.filter(
      (member) => member.status === "PUBLISHED",
    ).length,

    draftCount: members.filter(
      (member) => member.status === "DRAFT",
    ).length,

    archivedCount: members.filter(
      (member) => member.status === "ARCHIVED",
    ).length,
  };
}

export function getPackPedagogicalSummary(
  packId: string,
  capsules: readonly CapsuleCatalogItem[],
): PackPedagogicalSummary {
  return summarizePackMembers(
    getCapsulesForContentPack(
      packId,
      capsules,
    ),
  );
}

export function hasPackPedagogicalFilters(
  filters: PackPedagogicalFilters,
): boolean {
  return Boolean(
    filters.skill.trim() ||
    filters.level.trim() ||
    filters.audience.trim(),
  );
}

export function matchesPackPedagogicalFilters(
  members: readonly CapsuleCatalogItem[],
  filters: PackPedagogicalFilters,
): boolean {
  if (!hasPackPedagogicalFilters(filters)) {
    return true;
  }

  const candidates = filterCapsuleCatalog(
    members,
    {
      ...createEmptyCatalogFilters(),
      skill: filters.skill,
      level: filters.level,
    },
  );

  const audience = getMetadataTermKey(
    filters.audience,
  );

  return candidates.some(
    (member) =>
      !audience ||
      member.metadata.audiences.some(
        (value) =>
          getMetadataTermKey(value) === audience,
      ),
  );
}

export function matchesPackSearch(
  pack: {
    title: string;
    description?: string | null;
  },
  members: readonly CapsuleCatalogItem[],
  search: string,
  filters: PackPedagogicalFilters,
): boolean {
  const query = getMetadataTermKey(search);

  const packText = getMetadataTermKey(
    [
      pack.title,
      pack.description ?? "",
    ].join(" "),
  );

  if (!query || packText.includes(query)) {
    return matchesPackPedagogicalFilters(
      members,
      filters,
    );
  }

  const matchingMembers =
    filterCapsuleCatalog(
      members,
      {
        ...createEmptyCatalogFilters(),
        search,
      },
    );

  if (matchingMembers.length === 0) {
    return false;
  }

  return matchesPackPedagogicalFilters(
    matchingMembers,
    filters,
  );
}