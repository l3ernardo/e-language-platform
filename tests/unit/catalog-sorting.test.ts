
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  createEmptyPedagogicalMetadata,
} from "@/lib/content/content-metadata";

import type {
  CapsuleCatalogItem,
  LibraryCatalogItem,
} from "@/lib/content/content-catalog";

import type {
  SearchableContentPack,
} from "@/lib/content/content-pack-catalog";

import {
  getTextMatchPriority,
  sortLibraryPresentation,
  sortPackPresentation,
} from "@/lib/content/catalog-sorting";

function createCapsule(
  id: string,
  title: string,
  duration: number | null,
  overrides: Partial<
    CapsuleCatalogItem
  > = {},
): LibraryCatalogItem {
  return {
    kind: "capsule",

    item: {
      id,
      versionId: `${id}-version`,
      versionNumber: 1,
      title,
      description: null,
      status: "PUBLISHED",

      metadata: {
        ...createEmptyPedagogicalMetadata(),

        estimatedDurationMinutes:
          duration,
      },

      contentPackIds: [],
      contentPackTitles: [],
      resourceTypes: [],
      resourceCount: 0,
      hasActiveDraft: false,

      ...overrides,
    },
  };
}

function createPack(
  id: string,
  title: string,
  capsuleCount: number,
): SearchableContentPack {
  return {
    id,
    title,
    description: null,
    totalCapsules: capsuleCount,
    publishedCapsules: capsuleCount,
    draftCapsules: 0,
    archivedCapsules: 0,
    status: "PUBLISHED",
  };
}

function ids(
  entries: readonly LibraryCatalogItem[],
): string[] {
  return entries.map(
    (entry) => entry.item.id,
  );
}

const shortCapsule =
  createCapsule(
    "short",
    "Vocabulary",
    5,
  );

const mediumCapsule =
  createCapsule(
    "medium",
    "Listening",
    15,
  );

const longCapsule =
  createCapsule(
    "long",
    "Speaking",
    30,
  );

const unknownCapsule =
  createCapsule(
    "unknown",
    "Grammar",
    null,
  );

const mixedPack: LibraryCatalogItem = {
  kind: "pack",

  item: {
    id: "pack-1",
    title: "English Pack",
    status: "PUBLISHED",
  },
};

describe("catalog text relevance", () => {
  it("prioritizes exact title matches", () => {
    expect(
      getTextMatchPriority(
        {
          title: "Travel",
        },
        "travel",
      ),
    ).toBe(4);
  });

  it("prioritizes title prefixes", () => {
    expect(
      getTextMatchPriority(
        {
          title: "Travel English",
        },
        "travel",
      ),
    ).toBe(3);
  });

  it("recognizes title substring matches", () => {
    expect(
      getTextMatchPriority(
        {
          title: "English for Travel",
        },
        "travel",
      ),
    ).toBe(2);
  });

  it("recognizes description matches", () => {
    expect(
      getTextMatchPriority(
        {
          title: "English",
          description:
            "Useful travel vocabulary",
        },
        "travel",
      ),
    ).toBe(1);
  });

  it("returns zero for unmatched content", () => {
    expect(
      getTextMatchPriority(
        {
          title: "Grammar",
        },
        "travel",
      ),
    ).toBe(0);
  });

  it("normalizes case and whitespace", () => {
    expect(
      getTextMatchPriority(
        {
          title: "Travel English",
        },
        "  TRAVEL   ENGLISH ",
      ),
    ).toBe(4);
  });

  it("returns zero for empty search", () => {
    expect(
      getTextMatchPriority(
        {
          title: "Travel",
        },
        " ",
      ),
    ).toBe(0);
  });
});

describe("library presentation sorting", () => {
  it("preserves default order", () => {
    const items = [
      longCapsule,
      shortCapsule,
      mediumCapsule,
    ];

    expect(
      sortLibraryPresentation(
        items,
        "DEFAULT",
      ),
    ).toEqual(items);
  });

  it("sorts titles ascending", () => {
    expect(
      ids(
        sortLibraryPresentation(
          [
            shortCapsule,
            longCapsule,
            mediumCapsule,
          ],
          "TITLE_ASC",
        ),
      ),
    ).toEqual([
      "medium",
      "long",
      "short",
    ]);
  });

  it("sorts titles descending", () => {
    expect(
      ids(
        sortLibraryPresentation(
          [
            mediumCapsule,
            shortCapsule,
            longCapsule,
          ],
          "TITLE_DESC",
        ),
      ),
    ).toEqual([
      "short",
      "long",
      "medium",
    ]);
  });

  it("sorts shortest durations first", () => {
    expect(
      ids(
        sortLibraryPresentation(
          [
            longCapsule,
            shortCapsule,
            mediumCapsule,
          ],
          "DURATION_ASC",
        ),
      ),
    ).toEqual([
      "short",
      "medium",
      "long",
    ]);
  });

  it("sorts longest durations first", () => {
    expect(
      ids(
        sortLibraryPresentation(
          [
            shortCapsule,
            longCapsule,
            mediumCapsule,
          ],
          "DURATION_DESC",
        ),
      ),
    ).toEqual([
      "long",
      "medium",
      "short",
    ]);
  });

  it("places unknown durations last in ascending order", () => {
    expect(
      ids(
        sortLibraryPresentation(
          [
            unknownCapsule,
            longCapsule,
            shortCapsule,
          ],
          "DURATION_ASC",
        ),
      ),
    ).toEqual([
      "short",
      "long",
      "unknown",
    ]);
  });

  it("places unknown durations last in descending order", () => {
    expect(
      ids(
        sortLibraryPresentation(
          [
            unknownCapsule,
            shortCapsule,
            longCapsule,
          ],
          "DURATION_DESC",
        ),
      ),
    ).toEqual([
      "long",
      "short",
      "unknown",
    ]);
  });

  it("does not fabricate pack durations", () => {
    expect(
      ids(
        sortLibraryPresentation(
          [
            mixedPack,
            longCapsule,
            shortCapsule,
          ],
          "DURATION_ASC",
        ),
      ),
    ).toEqual([
      "short",
      "long",
      "pack-1",
    ]);
  });

  it("ranks exact titles above partial matches", () => {
    const exact =
      createCapsule(
        "exact",
        "Travel",
        15,
      );

    const partial =
      createCapsule(
        "partial",
        "English for Travel",
        15,
      );

    expect(
      ids(
        sortLibraryPresentation(
          [partial, exact],
          "RELEVANCE",
          "travel",
        ),
      ),
    ).toEqual([
      "exact",
      "partial",
    ]);
  });

  it("recognizes metadata-only relevance", () => {
    const metadataMatch =
      createCapsule(
        "metadata",
        "Airport announcements",
        15,
        {
          metadata: {
            ...createEmptyPedagogicalMetadata(),
            keywords: ["travel"],
          },
        },
      );

    const unrelated =
      createCapsule(
        "unrelated",
        "Basic grammar",
        15,
      );

    expect(
      ids(
        sortLibraryPresentation(
          [
            unrelated,
            metadataMatch,
          ],
          "RELEVANCE",
          "travel",
        ),
      ),
    ).toEqual([
      "metadata",
      "unrelated",
    ]);
  });

  it("preserves default order for empty relevance search", () => {
    const items = [
      longCapsule,
      shortCapsule,
    ];

    expect(
      sortLibraryPresentation(
        items,
        "RELEVANCE",
        "",
      ),
    ).toEqual(items);
  });

  it("preserves query order when timestamps are unavailable", () => {
    const items = [
      longCapsule,
      mediumCapsule,
      shortCapsule,
    ];

    expect(
      sortLibraryPresentation(
        items,
        "RECENTLY_UPDATED",
      ),
    ).toEqual(items);
  });

  it("uses actual timestamps when supplied", () => {
    const older =
      createCapsule(
        "older",
        "Older capsule",
        10,
      );

    const newer =
      createCapsule(
        "newer",
        "Newer capsule",
        10,
      );

    Object.assign(
      older.item,
      {
        updatedAt:
          "2026-01-01T00:00:00Z",
      },
    );

    Object.assign(
      newer.item,
      {
        updatedAt:
          "2026-12-01T00:00:00Z",
      },
    );

    expect(
      ids(
        sortLibraryPresentation(
          [older, newer],
          "RECENTLY_UPDATED",
        ),
      ),
    ).toEqual([
      "newer",
      "older",
    ]);
  });

  it("does not mutate the original array", () => {
    const items = [
      longCapsule,
      shortCapsule,
    ];

    sortLibraryPresentation(
      items,
      "DURATION_ASC",
    );

    expect(
      ids(items),
    ).toEqual([
      "long",
      "short",
    ]);
  });

  it("uses identifiers to resolve title ties", () => {
    const first =
      createCapsule(
        "a",
        "Same title",
        10,
      );

    const second =
      createCapsule(
        "b",
        "Same title",
        10,
      );

    expect(
      ids(
        sortLibraryPresentation(
          [second, first],
          "TITLE_ASC",
        ),
      ),
    ).toEqual(["a", "b"]);
  });

  it("supports empty results", () => {
    expect(
      sortLibraryPresentation(
        [],
        "DURATION_ASC",
      ),
    ).toEqual([]);
  });
});

describe("pack presentation sorting", () => {
  const small =
    createPack(
      "small",
      "Business English",
      3,
    );

  const medium =
    createPack(
      "medium",
      "Everyday English",
      6,
    );

  const large =
    createPack(
      "large",
      "Travel English",
      12,
    );

  it("sorts by capsule count ascending", () => {
    expect(
      sortPackPresentation(
        [large, small, medium],
        "CAPSULE_COUNT_ASC",
      ).map((pack) => pack.id),
    ).toEqual([
      "small",
      "medium",
      "large",
    ]);
  });

  it("sorts by capsule count descending", () => {
    expect(
      sortPackPresentation(
        [medium, large, small],
        "CAPSULE_COUNT_DESC",
      ).map((pack) => pack.id),
    ).toEqual([
      "large",
      "medium",
      "small",
    ]);
  });

  it("sorts by title ascending", () => {
    expect(
      sortPackPresentation(
        [large, medium, small],
        "TITLE_ASC",
      ).map((pack) => pack.id),
    ).toEqual([
      "small",
      "medium",
      "large",
    ]);
  });

  it("sorts by title descending", () => {
    expect(
      sortPackPresentation(
        [small, medium, large],
        "TITLE_DESC",
      ).map((pack) => pack.id),
    ).toEqual([
      "large",
      "medium",
      "small",
    ]);
  });

  it("prioritizes matching pack titles", () => {
    expect(
      sortPackPresentation(
        [
          medium,
          small,
          large,
        ],
        "RELEVANCE",
        "travel",
      )[0].id,
    ).toBe("large");
  });

  it("preserves order for an empty search", () => {
    const items = [
      medium,
      large,
      small,
    ];

    expect(
      sortPackPresentation(
        items,
        "RELEVANCE",
        "",
      ),
    ).toEqual(items);
  });

  it("preserves order without timestamps", () => {
    const items = [
      large,
      small,
      medium,
    ];

    expect(
      sortPackPresentation(
        items,
        "RECENTLY_UPDATED",
      ),
    ).toEqual(items);
  });

  it("preserves additional pack properties", () => {
    const pack = {
      ...small,
      revision: 5,
      customValue: "preserved",
    };

    const results =
      sortPackPresentation(
        [pack],
        "TITLE_ASC",
      );

    expect(
      results[0].revision,
    ).toBe(5);

    expect(
      results[0].customValue,
    ).toBe("preserved");
  });

  it("does not mutate the original array", () => {
    const items = [
      large,
      small,
      medium,
    ];

    sortPackPresentation(
      items,
      "TITLE_ASC",
    );

    expect(
      items.map((pack) => pack.id),
    ).toEqual([
      "large",
      "small",
      "medium",
    ]);
  });

  it("supports empty results", () => {
    expect(
      sortPackPresentation(
        [],
        "TITLE_ASC",
      ),
    ).toEqual([]);
  });
});
