
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  createEmptyContentPackFilters,
  filterContentPackCatalog,
  searchContentPackCatalog,
  type SearchableContentPack,
} from "@/lib/content/content-pack-catalog";

const packs: SearchableContentPack[] = [
  {
    id: "pack-1",
    title: "Everyday English",
    description: "Communication and routines",
    status: "PUBLISHED",
    revision: 2,
    totalCapsules: 12,
    publishedCapsules: 10,
    draftCapsules: 2,
    archivedCapsules: 0,
  },

  {
    id: "pack-2",
    title: "English for Travel",
    description: "Airports and hotels",
    status: "DRAFT",
    revision: 1,
    totalCapsules: 5,
    publishedCapsules: 0,
    draftCapsules: 5,
    archivedCapsules: 0,
  },

  {
    id: "pack-3",
    title: "Business English",
    description: "Professional communication",
    status: "ARCHIVED",
    revision: 3,
    totalCapsules: 8,
    publishedCapsules: 0,
    draftCapsules: 0,
    archivedCapsules: 8,
  },
];

describe("dedicated Content Pack search", () => {
  it("returns all packs in default order", () => {
    expect(
      searchContentPackCatalog(
        packs,
        createEmptyContentPackFilters(),
      ),
    ).toEqual(packs);
  });

  it("searches pack titles case-insensitively", () => {
    const result = searchContentPackCatalog(
      packs,
      {
        ...createEmptyContentPackFilters(),
        search: "  TRAVEL  ",
      },
    );

    expect(
      result.map((pack) => pack.id),
    ).toEqual(["pack-2"]);
  });

  it("searches pack descriptions", () => {
    const result = searchContentPackCatalog(
      packs,
      {
        ...createEmptyContentPackFilters(),
        search: "communication",
      },
    );

    expect(
      result.map((pack) => pack.id),
    ).toEqual(["pack-1", "pack-3"]);
  });

  it("filters by the pack's own status", () => {
    const result = searchContentPackCatalog(
      packs,
      {
        ...createEmptyContentPackFilters(),
        status: "DRAFT",
      },
    );

    expect(
      result.map((pack) => pack.id),
    ).toEqual(["pack-2"]);
  });

  it("combines text search and status", () => {
    const result = searchContentPackCatalog(
      packs,
      {
        ...createEmptyContentPackFilters(),
        search: "communication",
        status: "ARCHIVED",
      },
    );

    expect(
      result.map((pack) => pack.id),
    ).toEqual(["pack-3"]);
  });

  it("returns an empty result for unmatched search", () => {
    expect(
      searchContentPackCatalog(
        packs,
        {
          ...createEmptyContentPackFilters(),
          search: "nonexistent",
        },
      ),
    ).toEqual([]);
  });

  it("treats whitespace-only search as empty", () => {
    expect(
      searchContentPackCatalog(
        packs,
        {
          ...createEmptyContentPackFilters(),
          search: "   ",
        },
      ),
    ).toEqual(packs);
  });

  it("sorts titles in ascending order", () => {
    const result = searchContentPackCatalog(
      packs,
      {
        ...createEmptyContentPackFilters(),
        sort: "TITLE_ASC",
      },
    );

    expect(
      result.map((pack) => pack.id),
    ).toEqual([
      "pack-3",
      "pack-2",
      "pack-1",
    ]);
  });

  it("sorts titles in descending order", () => {
    const result = searchContentPackCatalog(
      packs,
      {
        ...createEmptyContentPackFilters(),
        sort: "TITLE_DESC",
      },
    );

    expect(
      result.map((pack) => pack.id),
    ).toEqual([
      "pack-1",
      "pack-2",
      "pack-3",
    ]);
  });

  it("sorts by most capsules", () => {
    const result = searchContentPackCatalog(
      packs,
      {
        ...createEmptyContentPackFilters(),
        sort: "CAPSULE_COUNT_DESC",
      },
    );

    expect(
      result.map((pack) => pack.totalCapsules),
    ).toEqual([12, 8, 5]);
  });

  it("sorts by fewest capsules", () => {
    const result = searchContentPackCatalog(
      packs,
      {
        ...createEmptyContentPackFilters(),
        sort: "CAPSULE_COUNT_ASC",
      },
    );

    expect(
      result.map((pack) => pack.totalCapsules),
    ).toEqual([5, 8, 12]);
  });

  it("does not mutate the supplied catalog", () => {
    const original = JSON.stringify(packs);

    searchContentPackCatalog(
      packs,
      {
        ...createEmptyContentPackFilters(),
        sort: "TITLE_ASC",
      },
    );

    expect(
      JSON.stringify(packs),
    ).toBe(original);
  });

  it("preserves status and revision properties", () => {
    const result =
      filterContentPackCatalog(
        packs,
        "travel",
      );

    expect(result[0].status).toBe("DRAFT");
    expect(result[0].revision).toBe(1);
  });

  it("handles an empty catalog", () => {
    expect(
      searchContentPackCatalog(
        [],
        createEmptyContentPackFilters(),
      ),
    ).toEqual([]);
  });
});
