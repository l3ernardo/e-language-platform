
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  appendEditorResource,
  createCapsuleEditorFromCatalog,
  createEmptyCapsuleEditor,
  getDraftPublicationReadiness,
  hasEditorChanges,
  moveEditorResource,
  normalizeEditorResources,
  removeEditorResource,
  replaceEditorResource,
  toggleEditorPack,
  validateCapsuleEditor,
} from "@/lib/content/capsule-editor";

import type {
  EditorResource,
} from "@/lib/content/capsule-editor";

import {
  createEmptyCatalogFilters,
  filterCapsuleCatalog,
  getCatalogLanguageOptions,
  getCatalogProficiencyOptions,
} from "@/lib/content/content-catalog";

import {
  DEVELOPMENT_CAPSULES,
} from "@/lib/content/content-catalog-fixtures";

function createResource(
  id: string,
  position = 0,
): EditorResource {
  return {
    id,
    resource: {
      title: `Resource ${id}`,
      description: null,
      type: "TEXT",
      source: "NATIVE",
      text: "Example learning content.",
      position,
      allowDownload: false,
    },
  };
}

function validEditorState() {
  return {
    ...createEmptyCapsuleEditor(),
    title: "Example capsule",
    resources: [
      createResource("first"),
    ],
  };
}

describe("capsule editor initialization", () => {
  it("creates an empty editor", () => {
    const state = createEmptyCapsuleEditor();

    expect(state.title).toBe("");
    expect(state.resources).toEqual([]);
    expect(state.contentPackIds).toEqual([]);
    expect(state.metadata.skills).toEqual([]);
  });

  it("creates independent metadata", () => {
    const first = createEmptyCapsuleEditor();
    const second = createEmptyCapsuleEditor();

    first.metadata.skills.push("Speaking");

    expect(second.metadata.skills).toEqual([]);
  });

  it("initializes an editor from a catalog item", () => {
    const capsule = DEVELOPMENT_CAPSULES[0];

    const state =
      createCapsuleEditorFromCatalog(capsule);

    expect(state.title).toBe(capsule.title);

    expect(state.metadata)
      .toEqual(capsule.metadata);

    expect(state.contentPackIds)
      .toEqual(capsule.contentPackIds);
  });

  it("does not mutate catalog metadata", () => {
    const capsule = DEVELOPMENT_CAPSULES[0];

    const state =
      createCapsuleEditorFromCatalog(capsule);

    state.metadata.skills.push("New skill");

    expect(capsule.metadata.skills)
      .not.toContain("New skill");
  });

  it("does not fabricate missing resource payloads", () => {
    const state =
      createCapsuleEditorFromCatalog(
        DEVELOPMENT_CAPSULES[0],
      );

    expect(state.resources).toEqual([]);
  });
});

describe("editor change detection", () => {
  it("detects unchanged editor state", () => {
    const state = validEditorState();

    expect(
      hasEditorChanges(
        state,
        structuredClone(state),
      ),
    ).toBe(false);
  });

  it("detects changed titles", () => {
    const state = validEditorState();

    expect(
      hasEditorChanges(state, {
        ...state,
        title: "Updated capsule",
      }),
    ).toBe(true);
  });

  it("detects metadata changes", () => {
    const state = validEditorState();
    const updated = structuredClone(state);

    updated.metadata.skills.push("Writing");

    expect(
      hasEditorChanges(state, updated),
    ).toBe(true);
  });

  it("detects resource additions", () => {
    const state = validEditorState();

    expect(
      hasEditorChanges(state, {
        ...state,
        resources: appendEditorResource(
          state.resources,
          createResource("second"),
        ),
      }),
    ).toBe(true);
  });

  it("detects pack membership changes", () => {
    const state = validEditorState();

    expect(
      hasEditorChanges(state, {
        ...state,
        contentPackIds: ["pack-1"],
      }),
    ).toBe(true);
  });
});

describe("editor resource ordering", () => {
  it("normalizes resource positions", () => {
    const resources = normalizeEditorResources([
      createResource("first", 10),
      createResource("second", 20),
    ]);

    expect(
      resources.map(
        (item) => item.resource.position,
      ),
    ).toEqual([0, 1]);
  });

  it("appends resources in order", () => {
    const resources = appendEditorResource(
      [createResource("first")],
      createResource("second"),
    );

    expect(
      resources.map(
        (item) => item.resource.position,
      ),
    ).toEqual([0, 1]);
  });

  it("rejects duplicate resource identifiers", () => {
    expect(() =>
      appendEditorResource(
        [createResource("first")],
        createResource("first"),
      ),
    ).toThrow();
  });

  it("removes resources and normalizes positions", () => {
    const resources = removeEditorResource(
      [
        createResource("first", 0),
        createResource("second", 1),
        createResource("third", 2),
      ],
      "second",
    );

    expect(
      resources.map((item) => item.id),
    ).toEqual(["first", "third"]);

    expect(
      resources.map(
        (item) => item.resource.position,
      ),
    ).toEqual([0, 1]);
  });

  it("moves resources up", () => {
    const resources = moveEditorResource(
      [
        createResource("first", 0),
        createResource("second", 1),
      ],
      "second",
      -1,
    );

    expect(
      resources.map((item) => item.id),
    ).toEqual(["second", "first"]);
  });

  it("moves resources down", () => {
    const resources = moveEditorResource(
      [
        createResource("first", 0),
        createResource("second", 1),
      ],
      "first",
      1,
    );

    expect(
      resources.map((item) => item.id),
    ).toEqual(["second", "first"]);
  });

  it("does not move beyond the first position", () => {
    const resources = [
      createResource("first"),
      createResource("second", 1),
    ];

    expect(
      moveEditorResource(
        resources,
        "first",
        -1,
      ),
    ).toEqual(resources);
  });

  it("does not move beyond the last position", () => {
    const resources = [
      createResource("first"),
      createResource("second", 1),
    ];

    expect(
      moveEditorResource(
        resources,
        "second",
        1,
      ),
    ).toEqual(resources);
  });

  it("supports unknown resource identifiers", () => {
    const resources = [
      createResource("first"),
    ];

    expect(
      moveEditorResource(
        resources,
        "missing",
        1,
      ),
    ).toEqual(resources);
  });

  it("replaces a resource without changing its identifier", () => {
    const resources = replaceEditorResource(
      [createResource("first")],
      "first",
      createResource("updated", 10).resource,
    );

    expect(resources[0].id).toBe("first");

    expect(resources[0].resource.title)
      .toBe("Resource updated");

    expect(resources[0].resource.position)
      .toBe(0);
  });

  it("does not mutate existing resource order", () => {
    const resources = [
      createResource("first", 0),
      createResource("second", 1),
    ];

    const snapshot =
      structuredClone(resources);

    moveEditorResource(
      resources,
      "second",
      -1,
    );

    expect(resources).toEqual(snapshot);
  });
});

describe("editor pack membership", () => {
  it("adds a Content Pack", () => {
    expect(
      toggleEditorPack([], "pack-1"),
    ).toEqual(["pack-1"]);
  });

  it("removes an existing Content Pack", () => {
    expect(
      toggleEditorPack(
        ["pack-1", "pack-2"],
        "pack-1",
      ),
    ).toEqual(["pack-2"]);
  });

  it("supports multiple memberships", () => {
    expect(
      toggleEditorPack(
        ["pack-1"],
        "pack-2",
      ),
    ).toEqual([
      "pack-1",
      "pack-2",
    ]);
  });
});

describe("editor validation", () => {
  it("accepts a valid editor state", () => {
    expect(
      validateCapsuleEditor(validEditorState()),
    ).toEqual({
      valid: true,
      errors: [],
    });
  });

  it("rejects an empty title", () => {
    expect(
      validateCapsuleEditor(
        createEmptyCapsuleEditor(),
      ).valid,
    ).toBe(false);
  });

  it("accepts drafts without resources", () => {
    expect(
      validateCapsuleEditor({
        ...createEmptyCapsuleEditor(),
        title: "Incomplete draft",
      }).valid,
    ).toBe(true);
  });

  it("rejects an excessively long title", () => {
    expect(
      validateCapsuleEditor({
        ...validEditorState(),
        title: "a".repeat(201),
      }).valid,
    ).toBe(false);
  });

  it("rejects invalid resource positions", () => {
    expect(
      validateCapsuleEditor({
        ...validEditorState(),
        resources: [
          createResource("first", 5),
        ],
      }).valid,
    ).toBe(false);
  });

  it("rejects duplicate resource identifiers", () => {
    expect(
      validateCapsuleEditor({
        ...validEditorState(),
        resources: [
          createResource("first", 0),
          createResource("first", 1),
        ],
      }).valid,
    ).toBe(false);
  });

  it("rejects duplicate pack memberships", () => {
    expect(
      validateCapsuleEditor({
        ...validEditorState(),
        contentPackIds: [
          "pack-1",
          "pack-1",
        ],
      }).valid,
    ).toBe(false);
  });

  it("rejects invalid pedagogical metadata", () => {
    const state = validEditorState();

    state.metadata.estimatedDurationMinutes = -1;

    expect(
      validateCapsuleEditor(state).valid,
    ).toBe(false);
  });

  it("rejects invalid resource payloads", () => {
    const state = validEditorState();

    state.resources = [
      {
        id: "invalid-resource",
        resource: {
          title: "External video",
          source: "EXTERNAL",
          type: "EXTERNAL_VIDEO",
          url: "http://example.com/video",
          position: 0,
          allowDownload: false,
        },
      },
    ];

    expect(
      validateCapsuleEditor(state).valid,
    ).toBe(false);
  });
});

describe("structural publication readiness", () => {
  it("accepts valid structural content", () => {
    expect(
      getDraftPublicationReadiness(
        validEditorState(),
      ).valid,
    ).toBe(true);
  });

  it("requires at least one resource", () => {
    expect(
      getDraftPublicationReadiness({
        ...validEditorState(),
        resources: [],
      }).valid,
    ).toBe(false);
  });

  it("preserves existing validation failures", () => {
    const result =
      getDraftPublicationReadiness(
        createEmptyCapsuleEditor(),
      );

    expect(result.valid).toBe(false);

    expect(result.errors.length)
      .toBeGreaterThan(1);
  });
});

describe("additional catalog filters", () => {
  it("derives available languages", () => {
    expect(
      getCatalogLanguageOptions(
        DEVELOPMENT_CAPSULES,
      ),
    ).toEqual(["en"]);
  });

  it("derives unique framework-level pairs", () => {
    expect(
      getCatalogProficiencyOptions(
        DEVELOPMENT_CAPSULES,
      ),
    ).toEqual([
      { framework: "CEFR", level: "A1" },
      { framework: "CEFR", level: "A2" },
      { framework: "CEFR", level: "B2" },
    ]);
  });

  it("filters by managed resource type", () => {
    const result = filterCapsuleCatalog(
      DEVELOPMENT_CAPSULES,
      {
        ...createEmptyCatalogFilters(),
        resourceType: "AUDIO",
      },
    );

    expect(
      result.map((item) => item.id),
    ).toEqual([
      "demo-capsule-005",
    ]);
  });

  it("filters by language", () => {
    expect(
      filterCapsuleCatalog(
        DEVELOPMENT_CAPSULES,
        {
          ...createEmptyCatalogFilters(),
          languageCode: "en",
        },
      ),
    ).toHaveLength(6);
  });

  it("rejects unmatched language filters", () => {
    expect(
      filterCapsuleCatalog(
        DEVELOPMENT_CAPSULES,
        {
          ...createEmptyCatalogFilters(),
          languageCode: "fr",
        },
      ),
    ).toEqual([]);
  });

  it("filters by framework and proficiency level", () => {
    expect(
      filterCapsuleCatalog(
        DEVELOPMENT_CAPSULES,
        {
          ...createEmptyCatalogFilters(),
          proficiency: {
            framework: "CEFR",
            level: "A1",
          },
        },
      ),
    ).toHaveLength(3);
  });

  it("does not match the same level from another framework", () => {
    expect(
      filterCapsuleCatalog(
        DEVELOPMENT_CAPSULES,
        {
          ...createEmptyCatalogFilters(),
          proficiency: {
            framework: "Custom",
            level: "A1",
          },
        },
      ),
    ).toEqual([]);
  });

  it("filters by maximum duration", () => {
    expect(
      filterCapsuleCatalog(
        DEVELOPMENT_CAPSULES,
        {
          ...createEmptyCatalogFilters(),
          maxDurationMinutes: 10,
        },
      ),
    ).toHaveLength(4);
  });

  it("excludes unspecified durations from duration filters", () => {
    const capsule = {
      ...DEVELOPMENT_CAPSULES[0],

      metadata: {
        ...DEVELOPMENT_CAPSULES[0].metadata,
        estimatedDurationMinutes: null,
      },
    };

    expect(
      filterCapsuleCatalog(
        [capsule],
        {
          ...createEmptyCatalogFilters(),
          maxDurationMinutes: 10,
        },
      ),
    ).toEqual([]);
  });

  it("combines resource and proficiency filters", () => {
    expect(
      filterCapsuleCatalog(
        DEVELOPMENT_CAPSULES,
        {
          ...createEmptyCatalogFilters(),
          resourceType: "DOCUMENT",
          proficiency: {
            framework: "CEFR",
            level: "B2",
          },
        },
      ).map((item) => item.id),
    ).toEqual([
      "demo-capsule-004",
    ]);
  });
});
