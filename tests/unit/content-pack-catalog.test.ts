
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  DEVELOPMENT_CAPSULES,
  DEVELOPMENT_CONTENT_PACKS,
} from "@/lib/content/content-catalog-fixtures";

import {
  buildContentPackCatalog,
  filterContentPackCatalog,
  findContentPack,
  getCapsulesForContentPack,
} from "@/lib/content/content-pack-catalog";

describe("content pack membership", () => {
  it("returns the members of English Foundations", () => {
    const capsules =
      getCapsulesForContentPack(
        "demo-pack-001",
        DEVELOPMENT_CAPSULES,
      );

    expect(
      capsules.map(
        (capsule) => capsule.id,
      ),
    ).toEqual([
      "demo-capsule-001",
      "demo-capsule-003",
      "demo-capsule-006",
    ]);
  });

  it("returns the members of Everyday English", () => {
    const capsules =
      getCapsulesForContentPack(
        "demo-pack-002",
        DEVELOPMENT_CAPSULES,
      );

    expect(
      capsules.map(
        (capsule) => capsule.id,
      ),
    ).toEqual([
      "demo-capsule-001",
      "demo-capsule-002",
      "demo-capsule-005",
    ]);
  });

  it("returns the members of Exam Preparation", () => {
    const capsules =
      getCapsulesForContentPack(
        "demo-pack-003",
        DEVELOPMENT_CAPSULES,
      );

    expect(capsules).toHaveLength(1);

    expect(capsules[0].id).toBe(
      "demo-capsule-004",
    );
  });

  it("returns no members for an unknown pack", () => {
    expect(
      getCapsulesForContentPack(
        "unknown-pack",
        DEVELOPMENT_CAPSULES,
      ),
    ).toEqual([]);
  });

  it("supports an empty capsule collection", () => {
    expect(
      getCapsulesForContentPack(
        "demo-pack-001",
        [],
      ),
    ).toEqual([]);
  });

  it("supports membership in multiple packs", () => {
    const first =
      getCapsulesForContentPack(
        "demo-pack-001",
        DEVELOPMENT_CAPSULES,
      );

    const second =
      getCapsulesForContentPack(
        "demo-pack-002",
        DEVELOPMENT_CAPSULES,
      );

    expect(
      first.some(
        (capsule) =>
          capsule.id ===
          "demo-capsule-001",
      ),
    ).toBe(true);

    expect(
      second.some(
        (capsule) =>
          capsule.id ===
          "demo-capsule-001",
      ),
    ).toBe(true);
  });
});

describe("content pack catalog construction", () => {
  it("constructs all available packs", () => {
    const packs =
      buildContentPackCatalog(
        DEVELOPMENT_CONTENT_PACKS,
        DEVELOPMENT_CAPSULES,
      );

    expect(packs).toHaveLength(3);
  });

  it("calculates lifecycle counts for each pack", () => {
    const packs =
      buildContentPackCatalog(
        DEVELOPMENT_CONTENT_PACKS,
        DEVELOPMENT_CAPSULES,
      );

    expect(packs[0]).toMatchObject({
      id: "demo-pack-001",

      totalCapsules: 3,

      publishedCapsules: 2,

      draftCapsules: 1,

      archivedCapsules: 0,
    });
  });

  it("does not count active drafts as additional capsules", () => {
    const packs =
      buildContentPackCatalog(
        DEVELOPMENT_CONTENT_PACKS,
        DEVELOPMENT_CAPSULES,
      );

    expect(packs[0].totalCapsules)
      .toBe(3);

    expect(packs[0].draftCapsules)
      .toBe(1);
  });

  it("counts the same membership independently in different packs", () => {
    const packs =
      buildContentPackCatalog(
        DEVELOPMENT_CONTENT_PACKS,
        DEVELOPMENT_CAPSULES,
      );

    const totalMemberships = packs.reduce(
      (total, pack) =>
        total + pack.totalCapsules,
      0,
    );

    expect(totalMemberships).toBe(7);

    expect(DEVELOPMENT_CAPSULES)
      .toHaveLength(6);
  });

  it("supports a pack without capsules", () => {
    const packs =
      buildContentPackCatalog(
        [
          {
            id: "empty-pack",
            title: "Empty Pack",
          },
        ],
        DEVELOPMENT_CAPSULES,
      );

    expect(packs).toEqual([
      {
        id: "empty-pack",

        title: "Empty Pack",

        description: null,

        totalCapsules: 0,

        publishedCapsules: 0,

        draftCapsules: 0,

        archivedCapsules: 0,
      },
    ]);
  });

  it("supports an empty pack catalog", () => {
    expect(
      buildContentPackCatalog(
        [],
        DEVELOPMENT_CAPSULES,
      ),
    ).toEqual([]);
  });

  it("preserves pack descriptions", () => {
    const packs =
      buildContentPackCatalog(
        [
          {
            id: "custom-pack",

            title: "Custom Pack",

            description:
              "A reusable collection.",
          },
        ],
        [],
      );

    expect(packs[0].description)
      .toBe("A reusable collection.");
  });

  it("includes archived members in the appropriate count", () => {
    const archivedCapsule = {
      ...DEVELOPMENT_CAPSULES[0],

      status: "ARCHIVED" as const,
    };

    const packs =
      buildContentPackCatalog(
        DEVELOPMENT_CONTENT_PACKS,
        [archivedCapsule],
      );

    expect(packs[0]).toMatchObject({
      totalCapsules: 1,

      publishedCapsules: 0,

      draftCapsules: 0,

      archivedCapsules: 1,
    });
  });

  it("does not mutate capsule fixtures", () => {
    const snapshot =
      structuredClone(
        DEVELOPMENT_CAPSULES,
      );

    buildContentPackCatalog(
      DEVELOPMENT_CONTENT_PACKS,
      DEVELOPMENT_CAPSULES,
    );

    expect(DEVELOPMENT_CAPSULES)
      .toEqual(snapshot);
  });
});

describe("content pack lookup", () => {
  const packs =
    buildContentPackCatalog(
      DEVELOPMENT_CONTENT_PACKS,
      DEVELOPMENT_CAPSULES,
    );

  it("finds an existing pack by identifier", () => {
    expect(
      findContentPack(
        packs,
        "demo-pack-002",
      )?.title,
    ).toBe("Everyday English");
  });

  it("returns null for an unknown identifier", () => {
    expect(
      findContentPack(
        packs,
        "missing-pack",
      ),
    ).toBeNull();
  });

  it("does not use the title as an identifier", () => {
    expect(
      findContentPack(
        packs,
        "Everyday English",
      ),
    ).toBeNull();
  });

  it("supports an empty catalog", () => {
    expect(
      findContentPack(
        [],
        "demo-pack-001",
      ),
    ).toBeNull();
  });
});

describe("content pack search", () => {
  const packs =
    buildContentPackCatalog(
      DEVELOPMENT_CONTENT_PACKS,
      DEVELOPMENT_CAPSULES,
    );

  it("returns all packs without a search term", () => {
    expect(
      filterContentPackCatalog(
        packs,
        "",
      ),
    ).toEqual(packs);
  });

  it("searches by title", () => {
    const result =
      filterContentPackCatalog(
        packs,
        "exam",
      );

    expect(result).toHaveLength(1);

    expect(result[0].id).toBe(
      "demo-pack-003",
    );
  });

  it("normalizes capitalization", () => {
    expect(
      filterContentPackCatalog(
        packs,
        "ENGLISH",
      ),
    ).toHaveLength(2);
  });

  it("normalizes surrounding whitespace", () => {
    expect(
      filterContentPackCatalog(
        packs,
        "  exam  ",
      ),
    ).toHaveLength(1);
  });

  it("returns no results for unmatched terms", () => {
    expect(
      filterContentPackCatalog(
        packs,
        "nonexistent",
      ),
    ).toEqual([]);
  });

  it("searches pack descriptions", () => {
    const customPacks =
      buildContentPackCatalog(
        [
          {
            id: "custom-pack",

            title: "Learning Collection",

            description:
              "Practice for oral exams",
          },
        ],
        [],
      );

    expect(
      filterContentPackCatalog(
        customPacks,
        "oral exams",
      ),
    ).toHaveLength(1);
  });

  it("supports searching an empty catalog", () => {
    expect(
      filterContentPackCatalog(
        [],
        "English",
      ),
    ).toEqual([]);
  });
});
