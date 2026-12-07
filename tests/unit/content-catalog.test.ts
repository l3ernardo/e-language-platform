
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  createEmptyCatalogFilters,
  filterCapsuleCatalog,
  getCatalogSkillOptions,
  getCatalogSummary,
} from "@/lib/content/content-catalog";

import {
  DEVELOPMENT_CAPSULES,
} from "@/lib/content/content-catalog-fixtures";

describe("content catalog defaults", () => {
  it("creates empty filters", () => {
    expect(
      createEmptyCatalogFilters(),
    ).toEqual({
      search: "",
      status: "",
      skill: "",
      learningCycleStage: "",
      contentPackId: "",
    });
  });

  it("returns all items without filters", () => {
    expect(
      filterCapsuleCatalog(
        DEVELOPMENT_CAPSULES,
        createEmptyCatalogFilters(),
      ),
    ).toEqual(DEVELOPMENT_CAPSULES);
  });

  it("supports an empty catalog", () => {
    expect(
      filterCapsuleCatalog(
        [],
        createEmptyCatalogFilters(),
      ),
    ).toEqual([]);
  });
});

describe("content catalog summary", () => {
  it("calculates lifecycle totals", () => {
    expect(
      getCatalogSummary(
        DEVELOPMENT_CAPSULES,
      ),
    ).toEqual({
      total: 6,
      published: 4,
      draft: 2,
      archived: 0,
    });
  });

  it("returns zero totals for an empty catalog", () => {
    expect(
      getCatalogSummary([]),
    ).toEqual({
      total: 0,
      published: 0,
      draft: 0,
      archived: 0,
    });
  });

  it("does not count a published capsule's draft as another capsule", () => {
    const publishedWithDraft =
      DEVELOPMENT_CAPSULES.find(
        (capsule) =>
          capsule.status === "PUBLISHED" &&
          capsule.hasActiveDraft,
      );

    expect(
      publishedWithDraft,
    ).toBeDefined();

    expect(
      getCatalogSummary([
        publishedWithDraft!,
      ]),
    ).toEqual({
      total: 1,
      published: 1,
      draft: 0,
      archived: 0,
    });
  });
});

describe("content catalog search", () => {
  it("searches capsule titles", () => {
    const result = filterCapsuleCatalog(
      DEVELOPMENT_CAPSULES,
      {
        ...createEmptyCatalogFilters(),
        search: "restaurant",
      },
    );

    expect(
      result.map((item) => item.id),
    ).toEqual([
      "demo-capsule-002",
    ]);
  });

  it("searches descriptions", () => {
    const result = filterCapsuleCatalog(
      DEVELOPMENT_CAPSULES,
      {
        ...createEmptyCatalogFilters(),
        search: "appropriate register",
      },
    );

    expect(result).toHaveLength(1);

    expect(result[0].id).toBe(
      "demo-capsule-004",
    );
  });

  it("searches pedagogical keywords", () => {
    const result = filterCapsuleCatalog(
      DEVELOPMENT_CAPSULES,
      {
        ...createEmptyCatalogFilters(),
        search: "greetings",
      },
    );

    expect(result).toHaveLength(1);

    expect(result[0].id).toBe(
      "demo-capsule-001",
    );
  });

  it("normalizes search capitalization", () => {
    const result = filterCapsuleCatalog(
      DEVELOPMENT_CAPSULES,
      {
        ...createEmptyCatalogFilters(),
        search: "RESTAURANT",
      },
    );

    expect(result).toHaveLength(1);
  });

  it("normalizes surrounding whitespace", () => {
    const result = filterCapsuleCatalog(
      DEVELOPMENT_CAPSULES,
      {
        ...createEmptyCatalogFilters(),
        search: "  restaurant  ",
      },
    );

    expect(result).toHaveLength(1);
  });

  it("returns no items for unmatched search terms", () => {
    expect(
      filterCapsuleCatalog(
        DEVELOPMENT_CAPSULES,
        {
          ...createEmptyCatalogFilters(),
          search: "nonexistent content",
        },
      ),
    ).toEqual([]);
  });
});

describe("content catalog status filtering", () => {
  it("returns published capsules", () => {
    const result = filterCapsuleCatalog(
      DEVELOPMENT_CAPSULES,
      {
        ...createEmptyCatalogFilters(),
        status: "PUBLISHED",
      },
    );

    expect(result).toHaveLength(4);

    expect(
      result.every(
        (item) =>
          item.status === "PUBLISHED",
      ),
    ).toBe(true);
  });

  it("returns draft capsules", () => {
    const result = filterCapsuleCatalog(
      DEVELOPMENT_CAPSULES,
      {
        ...createEmptyCatalogFilters(),
        status: "DRAFT",
      },
    );

    expect(result).toHaveLength(2);
  });

  it("returns an empty result when no archived capsules exist", () => {
    expect(
      filterCapsuleCatalog(
        DEVELOPMENT_CAPSULES,
        {
          ...createEmptyCatalogFilters(),
          status: "ARCHIVED",
        },
      ),
    ).toEqual([]);
  });
});

describe("pedagogical filtering", () => {
  it("filters by skill", () => {
    const result = filterCapsuleCatalog(
      DEVELOPMENT_CAPSULES,
      {
        ...createEmptyCatalogFilters(),
        skill: "Speaking",
      },
    );

    expect(result).toHaveLength(3);
  });

  it("normalizes skill comparisons", () => {
    const result = filterCapsuleCatalog(
      DEVELOPMENT_CAPSULES,
      {
        ...createEmptyCatalogFilters(),
        skill: " speaking ",
      },
    );

    expect(result).toHaveLength(3);
  });

  it("filters by Learning Cycle stage", () => {
    const result = filterCapsuleCatalog(
      DEVELOPMENT_CAPSULES,
      {
        ...createEmptyCatalogFilters(),
        learningCycleStage: "EXPLORE",
      },
    );

    expect(result).toHaveLength(2);
  });

  it("includes capsules suitable for multiple stages", () => {
    const result = filterCapsuleCatalog(
      DEVELOPMENT_CAPSULES,
      {
        ...createEmptyCatalogFilters(),
        learningCycleStage: "PRACTISE",
      },
    );

    expect(
      result.some(
        (item) =>
          item.id === "demo-capsule-001",
      ),
    ).toBe(true);
  });

  it("filters by Content Pack membership", () => {
    const result = filterCapsuleCatalog(
      DEVELOPMENT_CAPSULES,
      {
        ...createEmptyCatalogFilters(),
        contentPackId: "demo-pack-002",
      },
    );

    expect(result).toHaveLength(3);
  });

  it("supports combined filters", () => {
    const result = filterCapsuleCatalog(
      DEVELOPMENT_CAPSULES,
      {
        ...createEmptyCatalogFilters(),
        status: "PUBLISHED",
        skill: "Speaking",
        learningCycleStage: "CONNECT",
      },
    );

    expect(result).toHaveLength(1);

    expect(result[0].id).toBe(
      "demo-capsule-002",
    );
  });

  it("combines search and pack filtering", () => {
    const result = filterCapsuleCatalog(
      DEVELOPMENT_CAPSULES,
      {
        ...createEmptyCatalogFilters(),
        search: "introducing",
        contentPackId: "demo-pack-002",
      },
    );

    expect(result).toHaveLength(1);
  });
});

describe("catalog classification options", () => {
  it("derives unique sorted skills from content", () => {
    expect(
      getCatalogSkillOptions(
        DEVELOPMENT_CAPSULES,
      ),
    ).toEqual([
      "Grammar",
      "Listening",
      "Speaking",
      "Writing",
    ]);
  });

  it("supports an empty skill vocabulary", () => {
    expect(
      getCatalogSkillOptions([]),
    ).toEqual([]);
  });

  it("does not modify the supplied catalog", () => {
    const snapshot =
      structuredClone(
        DEVELOPMENT_CAPSULES,
      );

    filterCapsuleCatalog(
      DEVELOPMENT_CAPSULES,
      {
        ...createEmptyCatalogFilters(),
        status: "PUBLISHED",
      },
    );

    getCatalogSkillOptions(
      DEVELOPMENT_CAPSULES,
    );

    expect(
      DEVELOPMENT_CAPSULES,
    ).toEqual(snapshot);
  });
});
