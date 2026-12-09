
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  buildLibraryCatalog,
  createEmptyCatalogFilters,
  filterCapsuleCatalog,
  type CapsuleCatalogItem,
  type LibraryPackItem,
} from "@/lib/content/content-catalog";

import {
  createEmptyPedagogicalMetadata,
  type PedagogicalMetadata,
} from "@/lib/content/content-metadata";

function capsule(
  id: string,
  metadata: Partial<PedagogicalMetadata> = {},
  contentPackIds: string[] = [],
): CapsuleCatalogItem {
  return {
    id,
    versionId: `${id}-version-1`,
    versionNumber: 1,
    title: `Material ${id}`,
    description: null,
    status: "PUBLISHED",

    metadata: {
      ...createEmptyPedagogicalMetadata(),
      ...metadata,
    },

    contentPackIds,
    contentPackTitles: [],
    resourceTypes: ["TEXT"],
    resourceCount: 1,
    hasActiveDraft: false,
  };
}

const capsules = [
  capsule("authentic", {
    pedagogicalSource: "EXTERNAL_CONTENT",
    isAuthenticMaterial: true,
  }),

  capsule("non-authentic", {
    pedagogicalSource: "EXTERNAL_CONTENT",
    isAuthenticMaterial: false,
  }),

  capsule("unclassified", {
    pedagogicalSource: "EXTERNAL_CONTENT",
  }),

  capsule("legacy", {
    pedagogicalSource: "AUTHENTIC_MATERIAL",
  }),

  capsule("teacher", {
    pedagogicalSource: "TEACHER_MADE_RESOURCE",
    isAuthenticMaterial: true,
  }),
];

describe("authentic material catalog filtering", () => {
  it("returns all records without an authenticity filter", () => {
    expect(
      filterCapsuleCatalog(
        capsules,
        createEmptyCatalogFilters(),
      ),
    ).toHaveLength(5);
  });

  it("returns explicit and historical authentic materials", () => {
    const results = filterCapsuleCatalog(
      capsules,
      {
        ...createEmptyCatalogFilters(),
        isAuthenticMaterial: true,
      },
    );

    expect(
      results.map((item) => item.id),
    ).toEqual([
      "authentic",
      "legacy",
      "teacher",
    ]);
  });

  it("returns only explicitly non-authentic materials", () => {
    const results = filterCapsuleCatalog(
      capsules,
      {
        ...createEmptyCatalogFilters(),
        isAuthenticMaterial: false,
      },
    );

    expect(
      results.map((item) => item.id),
    ).toEqual(["non-authentic"]);
  });

  it("combines authenticity and source independently", () => {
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
    ).toEqual(["authentic"]);
  });

  it("combines explicit false with source filtering", () => {
    const results = filterCapsuleCatalog(
      capsules,
      {
        ...createEmptyCatalogFilters(),
        pedagogicalSource: "EXTERNAL_CONTENT",
        isAuthenticMaterial: false,
      },
    );

    expect(
      results.map((item) => item.id),
    ).toEqual(["non-authentic"]);
  });

  it("respects explicit false on historical records", () => {
    const historical = capsule("historical", {
      pedagogicalSource: "AUTHENTIC_MATERIAL",
      isAuthenticMaterial: false,
    });

    const results = filterCapsuleCatalog(
      [historical],
      {
        ...createEmptyCatalogFilters(),
        isAuthenticMaterial: false,
      },
    );

    expect(results).toEqual([historical]);
  });

  it("excludes unclassified materials from both explicit filters", () => {
    const unknown = capsule("unknown", {
      isAuthenticMaterial: null,
    });

    for (const value of [true, false]) {
      expect(
        filterCapsuleCatalog(
          [unknown],
          {
            ...createEmptyCatalogFilters(),
            isAuthenticMaterial: value,
          },
        ),
      ).toEqual([]);
    }
  });
});

describe("authentic material pack filtering", () => {
  const packs: LibraryPackItem[] = [
    {
      id: "authentic-pack",
      title: "Authentic pack",
      status: "PUBLISHED",
    },
    {
      id: "non-authentic-pack",
      title: "Non-authentic pack",
      status: "PUBLISHED",
    },
    {
      id: "unknown-pack",
      title: "Unknown pack",
      status: "PUBLISHED",
    },
  ];

  const members = [
    capsule(
      "member-1",
      { isAuthenticMaterial: true },
      ["authentic-pack"],
    ),

    capsule(
      "member-2",
      { isAuthenticMaterial: false },
      ["non-authentic-pack"],
    ),

    capsule(
      "member-3",
      {},
      ["unknown-pack"],
    ),
  ];

  it("returns packs containing authentic members", () => {
    const results = buildLibraryCatalog(
      members,
      packs,
      {
        ...createEmptyCatalogFilters(),
        category: "CONTENT_PACK",
        isAuthenticMaterial: true,
      },
    );

    expect(
      results.map((entry) => entry.item.id),
    ).toEqual(["authentic-pack"]);
  });

  it("returns packs containing explicitly non-authentic members", () => {
    const results = buildLibraryCatalog(
      members,
      packs,
      {
        ...createEmptyCatalogFilters(),
        category: "CONTENT_PACK",
        isAuthenticMaterial: false,
      },
    );

    expect(
      results.map((entry) => entry.item.id),
    ).toEqual(["non-authentic-pack"]);
  });

  it("requires combined filters to match the same pack member", () => {
    const mixedMembers = [
      capsule(
        "mixed-1",
        {
          isAuthenticMaterial: true,
          skills: ["Reading"],
        },
        ["authentic-pack"],
      ),

      capsule(
        "mixed-2",
        {
          isAuthenticMaterial: false,
          skills: ["Speaking"],
        },
        ["authentic-pack"],
      ),
    ];

    const results = buildLibraryCatalog(
      mixedMembers,
      packs,
      {
        ...createEmptyCatalogFilters(),
        category: "CONTENT_PACK",
        isAuthenticMaterial: true,
        skill: "Speaking",
      },
    );

    expect(results).toEqual([]);
  });
});
