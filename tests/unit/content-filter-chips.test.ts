
import { describe, expect, it } from "vitest";

import {
  createEmptyCatalogFilters,
} from "@/lib/content/content-catalog";

import {
  createEmptyContentPackFilters,
} from "@/lib/content/content-pack-catalog";

import {
  getCapsuleFilterChips,
  removeCapsuleFilter,
  getPackFilterChips,
  removePackFilter,
} from "@/lib/content/content-filter-chips";

describe("capsule catalog filter chips", () => {
  it("returns no chips for default filters", () => {
    expect(
      getCapsuleFilterChips(createEmptyCatalogFilters()),
    ).toEqual([]);
  });

  it("ignores whitespace-only search", () => {
    expect(
      getCapsuleFilterChips({
        ...createEmptyCatalogFilters(),
        search: "   ",
      }),
    ).toEqual([]);
  });

  it("creates chips for the main filters", () => {
    const chips = getCapsuleFilterChips({
      ...createEmptyCatalogFilters(),
      search: "Travel",
      category: "LEARNING_CAPSULE",
      skill: "Speaking",
      level: "A2",
      pedagogicalResourceType: "SPEAKING_ACTIVITY",
    });

    expect(chips.map((chip) => chip.key)).toEqual([
      "search",
      "category",
      "skill",
      "level",
      "pedagogicalResourceType",
    ]);
  });

  it("recognizes authentic material", () => {
    expect(
      getCapsuleFilterChips({
        ...createEmptyCatalogFilters(),
        isAuthenticMaterial: true,
      }),
    ).toEqual([
      {
        key: "isAuthenticMaterial",
        label: "Authentic material",
      },
    ]);
  });

  it("recognizes explicit false as an active filter", () => {
    expect(
      getCapsuleFilterChips({
        ...createEmptyCatalogFilters(),
        isAuthenticMaterial: false,
      }),
    ).toEqual([
      {
        key: "isAuthenticMaterial",
        label: "Not authentic",
      },
    ]);
  });

  it("uses the approved source label", () => {
    const chips = getCapsuleFilterChips({
      ...createEmptyCatalogFilters(),
      pedagogicalSource: "NATIVE_RESOURCE",
    });

    expect(chips[0].label).toBe(
      "Source: Platform Content",
    );
  });

  it("creates a readable duration chip", () => {
    const chips = getCapsuleFilterChips({
      ...createEmptyCatalogFilters(),
      maxDurationMinutes: 15,
    });

    expect(chips[0].label).toBe(
      "Up to 15 minutes",
    );
  });

  it("uses the selected pack title", () => {
    expect(
      getCapsuleFilterChips(
        {
          ...createEmptyCatalogFilters(),
          contentPackId: "pack-1",
        },
        [
          {
            id: "pack-1",
            title: "Everyday English",
          },
        ],
      ),
    ).toEqual([
      {
        key: "contentPackId",
        label: "Pack: Everyday English",
      },
    ]);
  });

  it("does not expose a fixed pack scope as removable", () => {
    expect(
      getCapsuleFilterChips(
        {
          ...createEmptyCatalogFilters(),
          contentPackId: "pack-1",
        },
        [],
        "pack-1",
      ),
    ).toEqual([]);
  });

  it("removes only the selected filter without mutating the original", () => {
    const original = {
      ...createEmptyCatalogFilters(),
      search: "Travel",
      skill: "Speaking",
      level: "A2",
    };

    const updated = removeCapsuleFilter(
      original,
      "skill",
    );

    expect(updated.search).toBe("Travel");
    expect(updated.skill).toBe("");
    expect(updated.level).toBe("A2");
    expect(original.skill).toBe("Speaking");
  });

  it("removes explicit false without affecting source", () => {
    const updated = removeCapsuleFilter(
      {
        ...createEmptyCatalogFilters(),
        pedagogicalSource: "EXTERNAL_CONTENT",
        isAuthenticMaterial: false,
      },
      "isAuthenticMaterial",
    );

    expect(updated.isAuthenticMaterial).toBeUndefined();

    expect(updated.pedagogicalSource).toBe(
      "EXTERNAL_CONTENT",
    );
  });

  it("restores the original pack scope", () => {
    const updated = removeCapsuleFilter(
      {
        ...createEmptyCatalogFilters(),
        contentPackId: "pack-2",
      },
      "contentPackId",
      "pack-1",
    );

    expect(updated.contentPackId).toBe("pack-1");
  });

  it("removes a duration filter", () => {
    const updated = removeCapsuleFilter(
      {
        ...createEmptyCatalogFilters(),
        maxDurationMinutes: 10,
      },
      "maxDurationMinutes",
    );

    expect(updated.maxDurationMinutes).toBeUndefined();
  });

  it("returns no active chips after removing all user filters", () => {
    const filters = {
      ...createEmptyCatalogFilters(),
      contentPackId: "pack-1",
      search: "Travel",
      skill: "Speaking",
      isAuthenticMaterial: false,
    };

    const chips = getCapsuleFilterChips(
      filters,
      [],
      "pack-1",
    );

    let updated = removeCapsuleFilter(
      filters,
      "search",
      "pack-1",
    );

    for (const chip of chips) {
      updated = removeCapsuleFilter(
        updated,
        chip.key,
        "pack-1",
      );
    }

    expect(updated.contentPackId).toBe("pack-1");

    expect(
      getCapsuleFilterChips(updated, [], "pack-1"),
    ).toEqual([]);

    expect(filters.search).toBe("Travel");
  });
});

describe("Content Pack filter chips", () => {
  it("returns no chips for default filters", () => {
    expect(
      getPackFilterChips(createEmptyContentPackFilters()),
    ).toEqual([]);
  });

  it("creates search and status chips", () => {
    expect(
      getPackFilterChips({
        ...createEmptyContentPackFilters(),
        search: "Travel",
        status: "PUBLISHED",
      }),
    ).toEqual([
      {
        key: "search",
        label: "Search: Travel",
      },
      {
        key: "status",
        label: "Status: Published",
      },
    ]);
  });

  it("preserves sorting when removing search", () => {
    const updated = removePackFilter(
      {
        search: "Travel",
        status: "PUBLISHED",
        sort: "TITLE_ASC",
      },
      "search",
    );

    expect(updated).toEqual({
      search: "",
      status: "PUBLISHED",
      sort: "TITLE_ASC",
    });
  });

  it("preserves search when removing status", () => {
    const updated = removePackFilter(
      {
        search: "Travel",
        status: "DRAFT",
        sort: "DEFAULT",
      },
      "status",
    );

    expect(updated).toEqual({
      search: "Travel",
      status: "",
      sort: "DEFAULT",
    });
  });

  it("does not treat sorting as a removable filter", () => {
    expect(
      getPackFilterChips({
        ...createEmptyContentPackFilters(),
        sort: "CAPSULE_COUNT_DESC",
      }),
    ).toEqual([]);
  });
});
