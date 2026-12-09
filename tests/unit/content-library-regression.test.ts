import { describe, expect, it } from "vitest";

import {
  buildLibraryCatalog,
  createEmptyCatalogFilters,
  filterCapsuleCatalog,
  type CapsuleCatalogItem,
  type LibraryPackItem,
} from "@/lib/content/content-catalog";

import {
  createEmptyPedagogicalMetadata,
  resolveAuthenticMaterial,
  type PedagogicalMetadata,
} from "@/lib/content/content-metadata";

import {
  buildContentPackCatalog,
} from "@/lib/content/content-pack-catalog";

import {
  getPackPedagogicalSummary,
  matchesPackSearch,
  createEmptyPackPedagogicalFilters,
} from "@/lib/content/content-pack-pedagogy";

import {
  getCapsuleFilterChips,
  removeCapsuleFilter,
} from "@/lib/content/content-filter-chips";

import {
  sortLibraryPresentation,
  sortPackPresentation,
} from "@/lib/content/catalog-sorting";

import {
  CATALOG_ROUTES,
  rememberCatalogRoute,
  resolveCatalogReturnRoute,
} from "@/lib/content/catalog-navigation";

import {
  createCapsuleViewState,
  createPackViewState,
} from "@/app/teacher/content/components/catalog-state-provider";

function createCapsule(
  id: string,
  title: string,
  metadata: Partial<PedagogicalMetadata> = {},
  overrides: Partial<CapsuleCatalogItem> = {},
): CapsuleCatalogItem {
  return {
    id,
    versionId: `${id}-version-1`,
    versionNumber: 1,
    title,
    description: null,
    status: "PUBLISHED",

    metadata: {
      ...createEmptyPedagogicalMetadata(),
      ...metadata,
    },

    contentPackIds: ["pack-1"],
    contentPackTitles: ["Travel English"],
    resourceTypes: ["TEXT"],
    resourceCount: 1,
    hasActiveDraft: false,

    ...overrides,
  };
}

function createFixture() {
  const first = createCapsule(
    "capsule-1",
    "Airport announcements",
    {
      skills: ["Listening"],
      proficiency: [
        {
          framework: "CEFR",
          level: "A2",
        },
      ],
      audiences: ["Adults"],
      topics: ["Travel"],
      learningObjectives: [
        "Understand airport announcements",
      ],
      estimatedDurationMinutes: 20,
      pedagogicalSource: "EXTERNAL_CONTENT",
      pedagogicalResourceTypes: ["AUDIO_FILE"],
      isAuthenticMaterial: true,
    },
  );

  const second = createCapsule(
    "capsule-2",
    "Booking a hotel",
    {
      skills: ["Speaking"],
      proficiency: [
        {
          framework: "CEFR",
          level: "A2",
        },
      ],
      audiences: ["Adults"],
      topics: ["Travel"],
      estimatedDurationMinutes: 10,
      pedagogicalSource: "NATIVE_RESOURCE",
      pedagogicalResourceTypes: [
        "SPEAKING_ACTIVITY",
      ],
      isAuthenticMaterial: false,
    },
  );

  const legacy = createCapsule(
    "capsule-3",
    "Travel reading",
    {
      category: "TEACHER_MADE_MATERIAL",
      pedagogicalSource: "AUTHENTIC_MATERIAL",
      skills: ["Reading"],
      learningCycleStages: ["EXPLORE"],
      estimatedDurationMinutes: null,
    },
  );

  const draft = createCapsule(
    "capsule-4",
    "Travel vocabulary",
    {
      skills: ["Vocabulary"],
      estimatedDurationMinutes: 5,
    },
    {
      status: "DRAFT",
      versionNumber: 2,
      versionId: "capsule-4-version-2",
    },
  );

  const unrelated = createCapsule(
    "capsule-5",
    "Business presentation",
    {
      skills: ["Speaking"],
      estimatedDurationMinutes: 30,
    },
    {
      contentPackIds: ["pack-2"],
      contentPackTitles: ["Business English"],
    },
  );

  const capsules = [
    first,
    second,
    legacy,
    draft,
    unrelated,
  ];

  const packs: LibraryPackItem[] = [
    {
      id: "pack-1",
      title: "Travel English",
      description: "English for travelling.",
      status: "PUBLISHED",
    },
    {
      id: "pack-2",
      title: "Business English",
      status: "DRAFT",
    },
  ];

  return {
    capsules,
    packs,
    first,
    second,
    legacy,
    draft,
    unrelated,
  };
}

describe("Content Library cross-feature regression", () => {
  it("searches capsules and packs together", () => {
    const { capsules, packs } =
      createFixture();

    const results = buildLibraryCatalog(
      capsules,
      packs,
      {
        ...createEmptyCatalogFilters(),
        search: "Travel",
      },
    );

    expect(
      results.some(
        (entry) => entry.kind === "capsule",
      ),
    ).toBe(true);

    expect(
      results.some(
        (entry) => entry.kind === "pack",
      ),
    ).toBe(true);
  });

  it("preserves category isolation", () => {
    const { capsules, packs } =
      createFixture();

    const results = buildLibraryCatalog(
      capsules,
      packs,
      {
        ...createEmptyCatalogFilters(),
        category: "CONTENT_PACK",
      },
    );

    expect(results).toHaveLength(2);

    expect(
      results.every(
        (entry) => entry.kind === "pack",
      ),
    ).toBe(true);
  });

  it("includes historical materials in the capsule category", () => {
    const { capsules, packs } =
      createFixture();

    const results = buildLibraryCatalog(
      capsules,
      packs,
      {
        ...createEmptyCatalogFilters(),
        category: "LEARNING_CAPSULE",
      },
    );

    expect(
      results.map((entry) => entry.item.id),
    ).toContain("capsule-3");

    expect(
      results.every(
        (entry) => entry.kind === "capsule",
      ),
    ).toBe(true);
  });

  it("does not rewrite historical authenticity metadata", () => {
    const { legacy } = createFixture();

    expect(
      resolveAuthenticMaterial(
        legacy.metadata,
      ),
    ).toBe(true);

    expect(
      legacy.metadata.pedagogicalSource,
    ).toBe("AUTHENTIC_MATERIAL");

    expect(
      legacy.metadata.learningCycleStages,
    ).toEqual(["EXPLORE"]);

    expect(
      legacy.metadata.category,
    ).toBe("TEACHER_MADE_MATERIAL");
  });

  it("distinguishes explicit false from unknown authenticity", () => {
    const { capsules } = createFixture();

    const results = filterCapsuleCatalog(
      capsules,
      {
        ...createEmptyCatalogFilters(),
        isAuthenticMaterial: false,
      },
    );

    expect(
      results.map((item) => item.id),
    ).toEqual(["capsule-2"]);
  });

  it("keeps source independent of authenticity", () => {
    const { capsules } = createFixture();

    const results = filterCapsuleCatalog(
      capsules,
      {
        ...createEmptyCatalogFilters(),
        pedagogicalSource: "EXTERNAL_CONTENT",
        isAuthenticMaterial: true,
      },
    );

    expect(
      results.map((item) => item.id),
    ).toEqual(["capsule-1"]);
  });

  it("preserves filters after removing a chip", () => {
    const original = {
      ...createEmptyCatalogFilters(),
      search: "Travel",
      skill: "Listening",
      level: "A2",
      isAuthenticMaterial: true,
    };

    const updated = removeCapsuleFilter(
      original,
      "skill",
    );

    expect(updated.skill).toBe("");
    expect(updated.level).toBe("A2");
    expect(updated.search).toBe("Travel");
    expect(updated.isAuthenticMaterial).toBe(true);

    expect(original.skill).toBe("Listening");
  });

  it("preserves fixed pack scope", () => {
    const filters = {
      ...createEmptyCatalogFilters(),
      contentPackId: "pack-1",
      level: "A2",
    };

    const chips = getCapsuleFilterChips(
      filters,
      [],
      "pack-1",
    );

    expect(
      chips.some(
        (chip) =>
          chip.key === "contentPackId",
      ),
    ).toBe(false);

    const updated = removeCapsuleFilter(
      filters,
      "level",
      "pack-1",
    );

    expect(updated.contentPackId).toBe("pack-1");
  });

  it("does not include unrelated pack members", () => {
    const { capsules } = createFixture();

    const summary =
      getPackPedagogicalSummary(
        "pack-1",
        capsules,
      );

    expect(summary.capsuleCount).toBe(4);
    expect(summary.publishedCount).toBe(3);
    expect(summary.draftCount).toBe(1);
  });

  it("keeps pack statistics consistent with pedagogical summaries", () => {
    const { capsules, packs } =
      createFixture();

    const catalog = buildContentPackCatalog(
      packs,
      capsules,
    );

    for (const pack of catalog) {
      const summary =
        getPackPedagogicalSummary(
          pack.id,
          capsules,
        );

      expect(pack.totalCapsules).toBe(
        summary.capsuleCount,
      );

      expect(pack.publishedCapsules).toBe(
        summary.publishedCount,
      );

      expect(pack.draftCapsules).toBe(
        summary.draftCount,
      );

      expect(pack.archivedCapsules).toBe(
        summary.archivedCount,
      );
    }
  });

  it("requires pedagogical criteria to match one member", () => {
    const { first, second, packs } =
      createFixture();

    expect(
      matchesPackSearch(
        packs[0],
        [first, second],
        "Airport",
        {
          ...createEmptyPackPedagogicalFilters(),
          skill: "Speaking",
        },
      ),
    ).toBe(false);
  });

  it("matches search and filters on the same capsule", () => {
    const { first, second, packs } =
      createFixture();

    expect(
      matchesPackSearch(
        packs[0],
        [first, second],
        "Airport",
        {
          skill: "Listening",
          level: "A2",
          audience: "Adults",
        },
      ),
    ).toBe(true);
  });

  it("combines filtering and duration sorting", () => {
    const { capsules, packs } =
      createFixture();

    const results = buildLibraryCatalog(
      capsules,
      packs,
      {
        ...createEmptyCatalogFilters(),
        category: "LEARNING_CAPSULE",
        contentPackId: "pack-1",
        status: "PUBLISHED",
      },
    );

    expect(
      sortLibraryPresentation(
        results,
        "DURATION_ASC",
      ).map((entry) => entry.item.id),
    ).toEqual([
      "capsule-2",
      "capsule-1",
      "capsule-3",
    ]);
  });

  it("sorts collections by actual membership counts", () => {
    const { capsules, packs } =
      createFixture();

    const catalog = buildContentPackCatalog(
      packs,
      capsules,
    );

    expect(
      sortPackPresentation(
        catalog,
        "CAPSULE_COUNT_DESC",
      ).map((pack) => pack.id),
    ).toEqual([
      "pack-1",
      "pack-2",
    ]);
  });

  it("preserves capsule version identities through search and sorting", () => {
    const { capsules, packs, first } =
      createFixture();

    const results = buildLibraryCatalog(
      capsules,
      packs,
      createEmptyCatalogFilters(),
    );

    const sorted = sortLibraryPresentation(
      results,
      "TITLE_ASC",
    );

    const result = sorted.find(
      (entry) =>
        entry.kind === "capsule" &&
        entry.item.id === first.id,
    );

    expect(result?.kind).toBe("capsule");

    if (result?.kind === "capsule") {
      expect(result.item.versionId).toBe(
        first.versionId,
      );

      expect(result.item.versionNumber).toBe(
        first.versionNumber,
      );
    }
  });

  it("does not mutate source content during catalog operations", () => {
    const { capsules, packs } =
      createFixture();

    const original = JSON.stringify({
      capsules,
      packs,
    });

    const results = buildLibraryCatalog(
      capsules,
      packs,
      {
        ...createEmptyCatalogFilters(),
        search: "Travel",
      },
    );

    sortLibraryPresentation(
      results,
      "RELEVANCE",
      "Travel",
    );

    buildContentPackCatalog(
      packs,
      capsules,
    );

    getPackPedagogicalSummary(
      "pack-1",
      capsules,
    );

    expect(
      JSON.stringify({
        capsules,
        packs,
      }),
    ).toBe(original);
  });
});

describe("Content Library view isolation", () => {
  it("initializes independent Discover and Capsule states", () => {
    const discover =
      createCapsuleViewState();

    const capsules =
      createCapsuleViewState();

    discover.filters.search = "Travel";
    discover.view = "list";
    discover.sort = "RELEVANCE";
    discover.page = 2;

    expect(capsules.filters.search).toBe("");
    expect(capsules.view).toBe("grid");
    expect(capsules.sort).toBe("DEFAULT");
    expect(capsules.page).toBe(1);
  });

  it("isolates scoped pack filters", () => {
    const main =
      createCapsuleViewState();

    const pack =
      createCapsuleViewState("pack-1");

    pack.filters.skill = "Speaking";

    expect(main.filters.skill).toBe("");
    expect(main.filters.contentPackId).toBe("");
    expect(pack.filters.contentPackId).toBe(
      "pack-1",
    );
  });

  it("initializes independent Content Pack preferences", () => {
    const packs = createPackViewState();
    const capsules = createCapsuleViewState();

    packs.filters.audience = "Adults";
    packs.filters.sort = "CAPSULE_COUNT_DESC";
    packs.view = "list";

    expect(capsules.view).toBe("grid");
    expect(capsules.sort).toBe("DEFAULT");
  });

  it("restores the Discover navigation destination", () => {
    const previous = rememberCatalogRoute(
      CATALOG_ROUTES.discover,
      null,
    );

    expect(
      resolveCatalogReturnRoute(
        "/teacher/content/capsules/capsule-1",
        previous,
      ),
    ).toBe(CATALOG_ROUTES.discover);
  });

  it("restores the Content Packs destination", () => {
    const previous = rememberCatalogRoute(
      CATALOG_ROUTES.packs,
      null,
    );

    expect(
      resolveCatalogReturnRoute(
        "/teacher/content/packs/pack-1",
        previous,
      ),
    ).toBe(CATALOG_ROUTES.packs);
  });

  it("uses safe destinations after direct navigation", () => {
    expect(
      resolveCatalogReturnRoute(
        "/teacher/content/capsules/capsule-1",
        null,
      ),
    ).toBe(CATALOG_ROUTES.capsules);

    expect(
      resolveCatalogReturnRoute(
        "/teacher/content/packs/pack-1",
        null,
      ),
    ).toBe(CATALOG_ROUTES.packs);
  });
});