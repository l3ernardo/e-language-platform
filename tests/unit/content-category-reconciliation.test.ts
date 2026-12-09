
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  CONTENT_CATEGORIES,
  CONTENT_CATEGORY_LABELS,
  LEGACY_CONTENT_CATEGORY,
  resolveDiscoveryCategory,
} from "@/lib/content/content-taxonomy";

import {
  buildLibraryCatalog,
  createEmptyCatalogFilters,
  filterCapsuleCatalog,
  getCapsuleCategory,
  type CapsuleCatalogItem,
  type LibraryPackItem,
} from "@/lib/content/content-catalog";

import {
  createEmptyPedagogicalMetadata,
  type PedagogicalMetadata,
} from "@/lib/content/content-metadata";

import {
  pedagogicalMetadataSchema,
} from "@/lib/validations/content-metadata.schema";

function createCapsule(
  id: string,
  metadata: Partial<PedagogicalMetadata> = {},
): CapsuleCatalogItem {
  return {
    id,
    versionId: `${id}-version-1`,
    versionNumber: 1,
    title: `Test capsule ${id}`,
    description: null,
    status: "PUBLISHED",

    metadata: {
      ...createEmptyPedagogicalMetadata(),
      ...metadata,
    },

    contentPackIds: [],
    contentPackTitles: [],
    resourceTypes: ["TEXT"],
    resourceCount: 1,
    hasActiveDraft: false,
  };
}

describe("Content Library category reconciliation", () => {
  it("exposes only the two approved discovery categories", () => {
    expect(CONTENT_CATEGORIES).toEqual([
      "LEARNING_CAPSULE",
      "CONTENT_PACK",
    ]);
  });

  it("provides the approved category labels", () => {
    expect(
      CONTENT_CATEGORIES.map(
        (category) =>
          CONTENT_CATEGORY_LABELS[category],
      ),
    ).toEqual([
      "Learning Capsule",
      "Content Pack",
    ]);
  });

  it("resolves historical teacher-made categories for discovery", () => {
    expect(
      resolveDiscoveryCategory(
        LEGACY_CONTENT_CATEGORY,
      ),
    ).toBe("LEARNING_CAPSULE");
  });

  it("preserves Content Pack as its own category", () => {
    expect(
      resolveDiscoveryCategory("CONTENT_PACK"),
    ).toBe("CONTENT_PACK");
  });

  it("resolves an unclassified capsule as a Learning Capsule", () => {
    const capsule = createCapsule("unclassified");

    expect(
      getCapsuleCategory(capsule),
    ).toBe("LEARNING_CAPSULE");
  });

  it("presents a historical teacher-made capsule as a Learning Capsule", () => {
    const capsule = createCapsule("legacy", {
      category: "TEACHER_MADE_MATERIAL",
    });

    expect(
      getCapsuleCategory(capsule),
    ).toBe("LEARNING_CAPSULE");
  });

  it("includes historical and current capsules in the Learning Capsule filter", () => {
    const capsules = [
      createCapsule("current", {
        category: "LEARNING_CAPSULE",
      }),

      createCapsule("legacy", {
        category: "TEACHER_MADE_MATERIAL",
      }),

      createCapsule("unclassified"),
    ];

    const results = filterCapsuleCatalog(
      capsules,
      {
        ...createEmptyCatalogFilters(),
        category: "LEARNING_CAPSULE",
      },
    );

    expect(
      results.map((item) => item.id),
    ).toEqual([
      "current",
      "legacy",
      "unclassified",
    ]);
  });

  it("does not return capsule entities under the Content Pack filter", () => {
    const capsules = [
      createCapsule("current"),
      createCapsule("legacy", {
        category: "TEACHER_MADE_MATERIAL",
      }),
    ];

    const results = filterCapsuleCatalog(
      capsules,
      {
        ...createEmptyCatalogFilters(),
        category: "CONTENT_PACK",
      },
    );

    expect(results).toEqual([]);
  });

  it("returns only packs when the Content Pack category is selected", () => {
    const capsules = [
      createCapsule("capsule"),
    ];

    const packs: LibraryPackItem[] = [
      {
        id: "pack-1",
        title: "Test Content Pack",
        description: "A test collection.",
        status: "PUBLISHED",
      },
    ];

    const results = buildLibraryCatalog(
      capsules,
      packs,
      {
        ...createEmptyCatalogFilters(),
        category: "CONTENT_PACK",
      },
    );

    expect(results).toEqual([
      {
        kind: "pack",
        item: packs[0],
      },
    ]);
  });

  it("excludes pack entries from the Learning Capsule category", () => {
    const capsules = [
      createCapsule("current"),

      createCapsule("legacy", {
        category: "TEACHER_MADE_MATERIAL",
      }),
    ];

    const packs: LibraryPackItem[] = [
      {
        id: "pack-1",
        title: "Test Content Pack",
        status: "PUBLISHED",
      },
    ];

    const results = buildLibraryCatalog(
      capsules,
      packs,
      {
        ...createEmptyCatalogFilters(),
        category: "LEARNING_CAPSULE",
      },
    );

    expect(
      results.map((entry) => entry.kind),
    ).toEqual([
      "capsule",
      "capsule",
    ]);
  });

  it("retains compatibility with an explicit historical category filter", () => {
    const capsules = [
      createCapsule("current"),

      createCapsule("legacy", {
        category: "TEACHER_MADE_MATERIAL",
      }),
    ];

    const results = filterCapsuleCatalog(
      capsules,
      {
        ...createEmptyCatalogFilters(),
        category: "TEACHER_MADE_MATERIAL",
      },
    );

    expect(
      results.map((item) => item.id),
    ).toEqual(["legacy"]);
  });

  it("preserves historical metadata validation", () => {
    const result =
      pedagogicalMetadataSchema.parse({
        category: "TEACHER_MADE_MATERIAL",
        pedagogicalSource:
          "TEACHER_MADE_RESOURCE",
      });

    expect(result.category).toBe(
      "TEACHER_MADE_MATERIAL",
    );

    expect(result.pedagogicalSource).toBe(
      "TEACHER_MADE_RESOURCE",
    );
  });

  it("does not modify stored metadata while resolving catalog categories", () => {
    const capsule = createCapsule("legacy", {
      category: "TEACHER_MADE_MATERIAL",
      pedagogicalSource:
        "TEACHER_MADE_RESOURCE",
    });

    const before =
      JSON.stringify(capsule.metadata);

    getCapsuleCategory(capsule);

    filterCapsuleCatalog(
      [capsule],
      {
        ...createEmptyCatalogFilters(),
        category: "LEARNING_CAPSULE",
      },
    );

    expect(
      JSON.stringify(capsule.metadata),
    ).toBe(before);
  });

  it("does not infer provenance from historical category metadata", () => {
    const capsule = createCapsule("legacy", {
      category: "TEACHER_MADE_MATERIAL",
    });

    getCapsuleCategory(capsule);

    expect(
      capsule.metadata.pedagogicalSource,
    ).toBeUndefined();
  });

  it("preserves source filtering independently of discovery category", () => {
    const capsules = [
      createCapsule("platform", {
        pedagogicalSource: "NATIVE_RESOURCE",
      }),

      createCapsule("teacher", {
        category: "TEACHER_MADE_MATERIAL",
        pedagogicalSource:
          "TEACHER_MADE_RESOURCE",
      }),
    ];

    const results = filterCapsuleCatalog(
      capsules,
      {
        ...createEmptyCatalogFilters(),
        category: "LEARNING_CAPSULE",
        pedagogicalSource:
          "TEACHER_MADE_RESOURCE",
      },
    );

    expect(
      results.map((item) => item.id),
    ).toEqual(["teacher"]);
  });
});
