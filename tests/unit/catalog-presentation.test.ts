
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  CATALOG_VIEW_MODES,
  DEFAULT_CATALOG_VIEW,
  isCatalogViewMode,
  resolveCatalogViewMode,
  getCatalogContainerClass,
  getCatalogCardClass,
} from "@/lib/content/catalog-presentation";

import {
  createCapsuleViewState,
  createPackViewState,
} from "@/app/teacher/content/components/catalog-state-provider";

describe("catalog presentation", () => {
  it("supports grid and list views", () => {
    expect(
      CATALOG_VIEW_MODES,
    ).toEqual([
      "grid",
      "list",
    ]);
  });

  it("defaults to grid", () => {
    expect(
      DEFAULT_CATALOG_VIEW,
    ).toBe("grid");
  });

  it.each(["grid", "list"])(
    "accepts the %s view",
    (view) => {
      expect(
        isCatalogViewMode(view),
      ).toBe(true);
    },
  );

  it.each([
    null,
    undefined,
    "",
    "table",
    "GRID",
    1,
    {},
  ])(
    "rejects unsupported view value %j",
    (value) => {
      expect(
        isCatalogViewMode(value),
      ).toBe(false);
    },
  );

  it("resolves unsupported views to grid", () => {
    expect(
      resolveCatalogViewMode("table"),
    ).toBe("grid");
  });

  it("preserves a valid list preference", () => {
    expect(
      resolveCatalogViewMode("list"),
    ).toBe("list");
  });

  it("uses responsive columns for grid", () => {
    const classes =
      getCatalogContainerClass(
        "grid",
      );

    expect(classes).toContain(
      "grid-cols-1",
    );

    expect(classes).toContain(
      "@min-[36rem]:grid-cols-2",
    );

    expect(classes).toContain(
      "@min-[64rem]:grid-cols-3",
    );
  });

  it("uses a single column for list view", () => {
    const classes =
      getCatalogContainerClass(
        "list",
      );

    expect(classes).toContain(
      "grid-cols-1",
    );

    expect(classes).not.toContain(
      "@min-[36rem]:grid-cols-2",
    );
  });

  it("uses vertical grid cards", () => {
    expect(
      getCatalogCardClass("grid"),
    ).toContain("flex-col");
  });

  it("uses responsive horizontal list cards", () => {
    const classes =
      getCatalogCardClass("list");

    expect(classes).toContain(
      "flex-col",
    );

    expect(classes).toContain(
      "@min-[54rem]:flex-row",
    );
  });

  it("preserves shared card styling", () => {
    for (
      const view of CATALOG_VIEW_MODES
    ) {
      const classes =
        getCatalogCardClass(view);

      expect(classes).toContain(
        "rounded-xl",
      );

      expect(classes).toContain(
        "border",
      );

      expect(classes).toContain(
        "min-w-0",
      );
    }
  });
});

describe("catalog presentation state", () => {
  it("initializes the capsule view", () => {
    const state =
      createCapsuleViewState();

    expect(state.view).toBe("grid");
    expect(state.sort).toBe("DEFAULT");
    expect(state.page).toBe(1);

    expect(
      state.showMoreFilters,
    ).toBe(false);

    expect(
      state.filters.contentPackId,
    ).toBe("");
  });

  it("initializes the pack view", () => {
    const state =
      createPackViewState();

    expect(state.view).toBe("grid");

    expect(
      state.filters.sort,
    ).toBe("DEFAULT");

    expect(state.page).toBe(1);
  });

  it("preserves the fixed pack scope", () => {
    const state =
      createCapsuleViewState(
        "pack-1",
      );

    expect(
      state.filters.contentPackId,
    ).toBe("pack-1");
  });

  it("creates independent capsule view states", () => {
    const discover =
      createCapsuleViewState();

    const capsules =
      createCapsuleViewState();

    discover.view = "list";
    discover.filters.search = "Travel";
    discover.page = 2;

    expect(capsules.view).toBe("grid");

    expect(
      capsules.filters.search,
    ).toBe("");

    expect(capsules.page).toBe(1);
  });

  it("creates independent pack view states", () => {
    const first =
      createPackViewState();

    const second =
      createPackViewState();

    first.view = "list";

    first.filters.search =
      "Everyday English";

    expect(second.view).toBe("grid");

    expect(
      second.filters.search,
    ).toBe("");
  });
});
