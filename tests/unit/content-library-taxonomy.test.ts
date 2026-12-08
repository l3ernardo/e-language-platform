import {
  describe,
  expect,
  it,
} from "vitest";

import {
  createEmptyPedagogicalMetadata,
} from "@/lib/content/content-metadata";

import {
  buildLibraryCatalog,
  createEmptyCatalogFilters,
  filterCapsuleCatalog,
  getCapsuleCategory,
  getCatalogLevelOptions,
  getCatalogTaxonomySkillOptions,
  getCatalogLearningOutcomeOptions,
  type CapsuleCatalogItem,
  type LibraryPackItem,
} from "@/lib/content/content-catalog";

function capsule(
  overrides: Partial<CapsuleCatalogItem> = {},
): CapsuleCatalogItem {
  return {
    id: "capsule-1",
    versionId: "version-1",
    versionNumber: 1,

    title: "Introducing yourself",
    description: "An introductory lesson.",

    status: "PUBLISHED",

    metadata: {
      ...createEmptyPedagogicalMetadata(),

      languageCode: "en",

      skills: [
        "Speaking",
        "Listening",
      ],

      proficiency: [
        {
          framework: "CEFR",
          level: "A1",
        },
      ],

      learningObjectives: [
        "Introduce yourself in English.",
      ],

      estimatedDurationMinutes: 10,

      category: "LEARNING_CAPSULE",

      pedagogicalSource:
        "NATIVE_RESOURCE",

      pedagogicalResourceTypes: [
        "INTERACTIVE_TASK",
      ],
    },

    contentPackIds: ["pack-1"],

    contentPackTitles: [
      "English Starter Pack",
    ],

    resourceTypes: [
      "EXTERNAL_ACTIVITY",
    ],

    resourceCount: 1,

    hasActiveDraft: false,

    ...overrides,
  };
}

const pack: LibraryPackItem = {
  id: "pack-1",
  title: "English Starter Pack",
  description: "English beginner materials.",
  status: "PUBLISHED",
};

describe("content library taxonomy", () => {
  it("classifies legacy capsules correctly", () => {
    const item = capsule({
      metadata:
        createEmptyPedagogicalMetadata(),
    });

    expect(
      getCapsuleCategory(item),
    ).toBe("LEARNING_CAPSULE");
  });

  it("filters by category", () => {
    const first = capsule();

    const second = capsule({
      id: "capsule-2",

      metadata: {
        ...first.metadata,

        category: "TEACHER_MADE_MATERIAL",
      },
    });

    const results =
      filterCapsuleCatalog(
        [first, second],
        {
          ...createEmptyCatalogFilters(),

          category:
            "TEACHER_MADE_MATERIAL",
        },
      );

    expect(
      results.map((item) => item.id),
    ).toEqual(["capsule-2"]);
  });

  it("filters by pedagogical source", () => {
    const item = capsule();

    expect(
      filterCapsuleCatalog(
        [item],
        {
          ...createEmptyCatalogFilters(),

          pedagogicalSource:
            "NATIVE_RESOURCE",
        },
      ),
    ).toHaveLength(1);

    expect(
      filterCapsuleCatalog(
        [item],
        {
          ...createEmptyCatalogFilters(),

          pedagogicalSource:
            "AUTHENTIC_MATERIAL",
        },
      ),
    ).toHaveLength(0);
  });

  it("does not invent sources for old content", () => {
    const item = capsule({
      metadata:
        createEmptyPedagogicalMetadata(),
    });

    expect(
      filterCapsuleCatalog(
        [item],
        {
          ...createEmptyCatalogFilters(),

          pedagogicalSource:
            "NATIVE_RESOURCE",
        },
      ),
    ).toHaveLength(0);
  });

  it("filters pedagogical resource types independently of delivery types", () => {
    const item = capsule();

    expect(
      filterCapsuleCatalog(
        [item],
        {
          ...createEmptyCatalogFilters(),

          pedagogicalResourceType:
            "INTERACTIVE_TASK",
        },
      ),
    ).toHaveLength(1);

    expect(
      filterCapsuleCatalog(
        [item],
        {
          ...createEmptyCatalogFilters(),

          pedagogicalResourceType:
            "VIDEO_LESSON",
        },
      ),
    ).toHaveLength(0);
  });

  it("filters levels case-insensitively", () => {
    expect(
      filterCapsuleCatalog(
        [capsule()],
        {
          ...createEmptyCatalogFilters(),
          level: "a1",
        },
      ),
    ).toHaveLength(1);
  });

  it("filters learning outcomes", () => {
    expect(
      filterCapsuleCatalog(
        [capsule()],
        {
          ...createEmptyCatalogFilters(),

          learningOutcome:
            "Introduce yourself in English.",
        },
      ),
    ).toHaveLength(1);
  });

  it("includes learning outcomes in search", () => {
    expect(
      filterCapsuleCatalog(
        [capsule()],
        {
          ...createEmptyCatalogFilters(),

          search: "yourself in English",
        },
      ),
    ).toHaveLength(1);
  });

  it("preserves maximum duration semantics", () => {
    expect(
      filterCapsuleCatalog(
        [capsule()],
        {
          ...createEmptyCatalogFilters(),
          maxDurationMinutes: 5,
        },
      ),
    ).toHaveLength(0);

    expect(
      filterCapsuleCatalog(
        [capsule()],
        {
          ...createEmptyCatalogFilters(),
          maxDurationMinutes: 10,
        },
      ),
    ).toHaveLength(1);
  });

  it("combines multiple filters", () => {
    expect(
      filterCapsuleCatalog(
        [capsule()],
        {
          ...createEmptyCatalogFilters(),

          skill: "Speaking",
          level: "A1",

          pedagogicalSource:
            "NATIVE_RESOURCE",

          pedagogicalResourceType:
            "INTERACTIVE_TASK",

          maxDurationMinutes: 15,
        },
      ),
    ).toHaveLength(1);
  });

  it("provides standard levels for empty libraries", () => {
    expect(
      getCatalogLevelOptions([]),
    ).toEqual([
      "Beginner",
      "A1",
      "A2",
      "B1",
      "B2",
      "C1",
    ]);
  });

  it("provides standard skills for empty libraries", () => {
    expect(
      getCatalogTaxonomySkillOptions([]),
    ).toContain("Grammar");
  });

  it("derives learning outcomes from existing content", () => {
    expect(
      getCatalogLearningOutcomeOptions([
        capsule(),
      ]),
    ).toEqual([
      "Introduce yourself in English.",
    ]);
  });

  it("includes capsules and packs in the same catalog", () => {
    const results =
      buildLibraryCatalog(
        [capsule()],
        [pack],

        createEmptyCatalogFilters(),
      );

    expect(
      results.map((entry) => entry.kind),
    ).toEqual([
      "capsule",
      "pack",
    ]);
  });

  it("filters Content Packs independently", () => {
    const results =
      buildLibraryCatalog(
        [capsule()],
        [pack],

        {
          ...createEmptyCatalogFilters(),
          category: "CONTENT_PACK",
        },
      );

    expect(results).toEqual([
      {
        kind: "pack",
        item: pack,
      },
    ]);
  });

  it("matches pack metadata through member materials", () => {
    const results =
      buildLibraryCatalog(
        [capsule()],
        [pack],

        {
          ...createEmptyCatalogFilters(),

          category: "CONTENT_PACK",
          skill: "Speaking",
          level: "A1",
        },
      );

    expect(results).toHaveLength(1);
    expect(results[0].kind).toBe("pack");
  });

  it("does not match packs without matching members", () => {
    const results =
      buildLibraryCatalog(
        [capsule()],
        [pack],

        {
          ...createEmptyCatalogFilters(),

          category: "CONTENT_PACK",
          skill: "Writing",
        },
      );

    expect(results).toHaveLength(0);
  });

  it("requires one member to match all selected metadata criteria", () => {
    const first = capsule();

    const second = capsule({
      id: "capsule-2",

      metadata: {
        ...first.metadata,

        skills: ["Writing"],

        proficiency: [
          {
            framework: "CEFR",
            level: "B2",
          },
        ],
      },
    });

    const results =
      buildLibraryCatalog(
        [first, second],
        [pack],

        {
          ...createEmptyCatalogFilters(),

          category: "CONTENT_PACK",
          skill: "Speaking",
          level: "B2",
        },
      );

    expect(results).toHaveLength(0);
  });

  it("uses the pack status rather than member status", () => {
    const results =
      buildLibraryCatalog(
        [capsule()],
        [
          {
            ...pack,
            status: "DRAFT",
          },
        ],

        {
          ...createEmptyCatalogFilters(),

          category: "CONTENT_PACK",
          status: "PUBLISHED",
        },
      );

    expect(results).toHaveLength(0);
  });

  it("finds packs by their own title", () => {
    const results =
      buildLibraryCatalog(
        [],
        [pack],

        {
          ...createEmptyCatalogFilters(),

          category: "CONTENT_PACK",
          search: "starter",
        },
      );

    expect(results).toHaveLength(1);
  });

  it("sorts combined results by title ascending", () => {
    const results =
      buildLibraryCatalog(
        [capsule()],
        [pack],

        createEmptyCatalogFilters(),

        "TITLE_ASC",
      );

    expect(
      results.map(
        (entry) => entry.item.title,
      ),
    ).toEqual([
      "English Starter Pack",
      "Introducing yourself",
    ]);
  });

  it("sorts combined results by title descending", () => {
    const results =
      buildLibraryCatalog(
        [capsule()],
        [pack],

        createEmptyCatalogFilters(),

        "TITLE_DESC",
      );

    expect(
      results.map(
        (entry) => entry.item.title,
      ),
    ).toEqual([
      "Introducing yourself",
      "English Starter Pack",
    ]);
  });

  it("does not mutate the source catalog", () => {
    const items = [
      capsule({
        title: "Zebra",
      }),

      capsule({
        id: "capsule-2",
        title: "Apple",
      }),
    ];

    buildLibraryCatalog(
      items,
      [],
      createEmptyCatalogFilters(),
      "TITLE_ASC",
    );

    expect(
      items.map((item) => item.title),
    ).toEqual([
      "Zebra",
      "Apple",
    ]);
  });
});