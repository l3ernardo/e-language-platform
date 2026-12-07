
import { describe, expect, it } from "vitest";

import {
  canAddContentPackMembership,
  canOpenCapsuleDraft,
  canPublishCapsuleVersion,
  getAssignableCapsuleReference,
  getCurrentDraftVersion,
  getCurrentPublishedVersion,
  getNextCapsuleVersionNumber,
  hasContentPackMembership,
  hasUniqueResourcePositions,
} from "@/lib/content/content-relationships";

import type {
  ContentPackMembership,
} from "@/lib/content/content-relationships";

import type {
  CapsuleVersion,
  ContentStatus,
  LearningResource,
} from "@/lib/content/content-types";

const capsuleId =
  "550e8400-e29b-41d4-a716-446655440001";

const anotherCapsuleId =
  "550e8400-e29b-41d4-a716-446655440002";

const contentPackId =
  "550e8400-e29b-41d4-a716-446655440003";

const anotherContentPackId =
  "550e8400-e29b-41d4-a716-446655440004";

const publishedAt =
  new Date("2026-12-07T10:00:00.000Z");

const publishedCapsule = {
  id: capsuleId,
  status: "PUBLISHED" as const,
};

const activePack = {
  id: contentPackId,
  status: "PUBLISHED" as const,
};

function createVersion(
  versionNumber: number,
  status: ContentStatus,
  overrides: Partial<CapsuleVersion> = {},
): CapsuleVersion {
  return {
    id: `version-${versionNumber}`,
    capsuleId,
    versionNumber,
    title: "Introducing yourself",
    description: null,
    status,
    publishedAt:
      status === "PUBLISHED"
        ? publishedAt
        : null,
    ...overrides,
  };
}

function createResource(
  position: number,
  overrides: Partial<LearningResource> = {},
): LearningResource {
  return {
    id: `resource-${position}`,
    capsuleVersionId: "version-1",
    title: `Resource ${position}`,
    type: "TEXT",
    source: "NATIVE",
    position,
    allowDownload: false,
    ...overrides,
  };
}

describe("content pack membership", () => {
  const memberships: ContentPackMembership[] = [
    {
      contentPackId,
      capsuleId,
    },
  ];

  it("identifies an existing membership", () => {
    expect(
      hasContentPackMembership(
        memberships,
        contentPackId,
        capsuleId,
      ),
    ).toBe(true);
  });

  it("returns false for an empty membership list", () => {
    expect(
      hasContentPackMembership(
        [],
        contentPackId,
        capsuleId,
      ),
    ).toBe(false);
  });

  it("distinguishes capsules in the same pack", () => {
    expect(
      hasContentPackMembership(
        memberships,
        contentPackId,
        anotherCapsuleId,
      ),
    ).toBe(false);
  });

  it("distinguishes packs containing the same capsule", () => {
    expect(
      hasContentPackMembership(
        memberships,
        anotherContentPackId,
        capsuleId,
      ),
    ).toBe(false);
  });

  it("allows a new membership", () => {
    expect(
      canAddContentPackMembership(
        activePack,
        publishedCapsule,
        [],
      ),
    ).toBe(true);
  });

  it("rejects duplicate pack membership", () => {
    expect(
      canAddContentPackMembership(
        activePack,
        publishedCapsule,
        memberships,
      ),
    ).toBe(false);
  });

  it("allows a capsule in multiple packs", () => {
    expect(
      canAddContentPackMembership(
        {
          ...activePack,
          id: anotherContentPackId,
        },
        publishedCapsule,
        memberships,
      ),
    ).toBe(true);
  });

  it("allows multiple capsules in the same pack", () => {
    expect(
      canAddContentPackMembership(
        activePack,
        {
          ...publishedCapsule,
          id: anotherCapsuleId,
        },
        memberships,
      ),
    ).toBe(true);
  });

  it("rejects archived content packs", () => {
    expect(
      canAddContentPackMembership(
        {
          ...activePack,
          status: "ARCHIVED",
        },
        publishedCapsule,
        [],
      ),
    ).toBe(false);
  });

  it("rejects archived capsules", () => {
    expect(
      canAddContentPackMembership(
        activePack,
        {
          ...publishedCapsule,
          status: "ARCHIVED",
        },
        [],
      ),
    ).toBe(false);
  });

  it("allows draft capsules to be organized in draft packs", () => {
    expect(
      canAddContentPackMembership(
        {
          ...activePack,
          status: "DRAFT",
        },
        {
          ...publishedCapsule,
          status: "DRAFT",
        },
        [],
      ),
    ).toBe(true);
  });
});

describe("capsule version numbering", () => {
  it("starts at version one", () => {
    expect(
      getNextCapsuleVersionNumber([]),
    ).toBe(1);
  });

  it("increments the highest existing version", () => {
    expect(
      getNextCapsuleVersionNumber([
        { versionNumber: 1 },
        { versionNumber: 2 },
      ]),
    ).toBe(3);
  });

  it("does not depend on array order", () => {
    expect(
      getNextCapsuleVersionNumber([
        { versionNumber: 3 },
        { versionNumber: 1 },
        { versionNumber: 2 },
      ]),
    ).toBe(4);
  });

  it("does not reuse gaps in version numbers", () => {
    expect(
      getNextCapsuleVersionNumber([
        { versionNumber: 1 },
        { versionNumber: 4 },
      ]),
    ).toBe(5);
  });

  it("rejects duplicate version numbers", () => {
    expect(
      getNextCapsuleVersionNumber([
        { versionNumber: 1 },
        { versionNumber: 1 },
      ]),
    ).toBeNull();
  });

  it.each([
    0,
    -1,
    1.5,
    NaN,
    Infinity,
    2_147_483_648,
  ])("rejects invalid version number %s", (value) => {
    expect(
      getNextCapsuleVersionNumber([
        { versionNumber: value },
      ]),
    ).toBeNull();
  });

  it("rejects version number overflow", () => {
    expect(
      getNextCapsuleVersionNumber([
        { versionNumber: 2_147_483_647 },
      ]),
    ).toBeNull();
  });
});

describe("current draft version", () => {
  it("returns null when no versions exist", () => {
    expect(
      getCurrentDraftVersion(capsuleId, []),
    ).toBeNull();
  });

  it("returns the active draft", () => {
    const draft = createVersion(2, "DRAFT");

    expect(
      getCurrentDraftVersion(
        capsuleId,
        [
          createVersion(1, "PUBLISHED"),
          draft,
        ],
      ),
    ).toEqual(draft);
  });

  it("ignores published versions", () => {
    expect(
      getCurrentDraftVersion(
        capsuleId,
        [createVersion(1, "PUBLISHED")],
      ),
    ).toBeNull();
  });

  it("ignores archived versions", () => {
    expect(
      getCurrentDraftVersion(
        capsuleId,
        [createVersion(1, "ARCHIVED")],
      ),
    ).toBeNull();
  });

  it("ignores drafts belonging to another capsule", () => {
    expect(
      getCurrentDraftVersion(
        capsuleId,
        [
          createVersion(1, "DRAFT", {
            capsuleId: anotherCapsuleId,
          }),
        ],
      ),
    ).toBeNull();
  });

  it("rejects multiple active drafts", () => {
    expect(() =>
      getCurrentDraftVersion(
        capsuleId,
        [
          createVersion(2, "DRAFT"),
          createVersion(3, "DRAFT"),
        ],
      ),
    ).toThrow(
      "A capsule cannot contain multiple active drafts.",
    );
  });
});

describe("current published version", () => {
  it("returns null for an empty version list", () => {
    expect(
      getCurrentPublishedVersion(capsuleId, []),
    ).toBeNull();
  });

  it("returns the highest published version", () => {
    const latest = createVersion(2, "PUBLISHED");

    expect(
      getCurrentPublishedVersion(
        capsuleId,
        [
          latest,
          createVersion(1, "PUBLISHED"),
        ],
      ),
    ).toEqual(latest);
  });

  it("ignores newer draft versions", () => {
    const published = createVersion(1, "PUBLISHED");

    expect(
      getCurrentPublishedVersion(
        capsuleId,
        [
          published,
          createVersion(2, "DRAFT"),
        ],
      ),
    ).toEqual(published);
  });

  it("ignores archived versions", () => {
    const published = createVersion(1, "PUBLISHED");

    expect(
      getCurrentPublishedVersion(
        capsuleId,
        [
          published,
          createVersion(2, "ARCHIVED"),
        ],
      ),
    ).toEqual(published);
  });

  it("ignores versions belonging to another capsule", () => {
    const published = createVersion(1, "PUBLISHED");

    expect(
      getCurrentPublishedVersion(
        capsuleId,
        [
          published,
          createVersion(10, "PUBLISHED", {
            capsuleId: anotherCapsuleId,
          }),
        ],
      ),
    ).toEqual(published);
  });

  it("returns null for a draft-only capsule", () => {
    expect(
      getCurrentPublishedVersion(
        capsuleId,
        [createVersion(1, "DRAFT")],
      ),
    ).toBeNull();
  });
});

describe("opening a new capsule draft", () => {
  it("allows a new draft for a published capsule", () => {
    expect(
      canOpenCapsuleDraft(
        publishedCapsule,
        [createVersion(1, "PUBLISHED")],
      ),
    ).toBe(true);
  });

  it("rejects an additional active draft", () => {
    expect(
      canOpenCapsuleDraft(
        publishedCapsule,
        [
          createVersion(1, "PUBLISHED"),
          createVersion(2, "DRAFT"),
        ],
      ),
    ).toBe(false);
  });

  it("rejects an archived capsule", () => {
    expect(
      canOpenCapsuleDraft(
        {
          ...publishedCapsule,
          status: "ARCHIVED",
        },
        [createVersion(1, "PUBLISHED")],
      ),
    ).toBe(false);
  });

  it("rejects an unpublished capsule", () => {
    expect(
      canOpenCapsuleDraft(
        {
          ...publishedCapsule,
          status: "DRAFT",
        },
        [createVersion(1, "DRAFT")],
      ),
    ).toBe(false);
  });

  it("requires an existing published version", () => {
    expect(
      canOpenCapsuleDraft(
        publishedCapsule,
        [],
      ),
    ).toBe(false);
  });

  it("ignores drafts belonging to other capsules", () => {
    expect(
      canOpenCapsuleDraft(
        publishedCapsule,
        [
          createVersion(1, "PUBLISHED"),
          createVersion(2, "DRAFT", {
            capsuleId: anotherCapsuleId,
          }),
        ],
      ),
    ).toBe(true);
  });

  it("rejects an exhausted version sequence", () => {
    expect(
      canOpenCapsuleDraft(
        publishedCapsule,
        [
          createVersion(
            2_147_483_647,
            "PUBLISHED",
          ),
        ],
      ),
    ).toBe(false);
  });

  it("rejects inconsistent duplicate version numbers", () => {
    expect(
      canOpenCapsuleDraft(
        publishedCapsule,
        [
          createVersion(1, "PUBLISHED"),
          createVersion(1, "PUBLISHED", {
            id: "duplicate-version",
          }),
        ],
      ),
    ).toBe(false);
  });
});

describe("assignable capsule references", () => {
  it("returns the current published version reference", () => {
    expect(
      getAssignableCapsuleReference(
        publishedCapsule,
        [
          createVersion(1, "PUBLISHED"),
          createVersion(2, "PUBLISHED"),
        ],
      ),
    ).toEqual({
      capsuleId,
      capsuleVersionId: "version-2",
    });
  });

  it("does not assign an unpublished draft", () => {
    expect(
      getAssignableCapsuleReference(
        publishedCapsule,
        [createVersion(1, "DRAFT")],
      ),
    ).toBeNull();
  });

  it("retains the published selection while a draft is edited", () => {
    expect(
      getAssignableCapsuleReference(
        publishedCapsule,
        [
          createVersion(1, "PUBLISHED"),
          createVersion(2, "DRAFT"),
        ],
      ),
    ).toEqual({
      capsuleId,
      capsuleVersionId: "version-1",
    });
  });

  it("rejects archived capsules", () => {
    expect(
      getAssignableCapsuleReference(
        {
          ...publishedCapsule,
          status: "ARCHIVED",
        },
        [createVersion(1, "PUBLISHED")],
      ),
    ).toBeNull();
  });

  it("rejects draft capsules", () => {
    expect(
      getAssignableCapsuleReference(
        {
          ...publishedCapsule,
          status: "DRAFT",
        },
        [createVersion(1, "PUBLISHED")],
      ),
    ).toBeNull();
  });

  it("never returns a version from another capsule", () => {
    expect(
      getAssignableCapsuleReference(
        publishedCapsule,
        [
          createVersion(1, "PUBLISHED", {
            capsuleId: anotherCapsuleId,
          }),
        ],
      ),
    ).toBeNull();
  });
});

describe("resource position invariants", () => {
  it("accepts an empty resource collection", () => {
    expect(
      hasUniqueResourcePositions([]),
    ).toBe(true);
  });

  it("accepts unique positions", () => {
    expect(
      hasUniqueResourcePositions([
        { position: 0 },
        { position: 1 },
        { position: 2 },
      ]),
    ).toBe(true);
  });

  it("allows gaps between positions", () => {
    expect(
      hasUniqueResourcePositions([
        { position: 0 },
        { position: 10 },
        { position: 20 },
      ]),
    ).toBe(true);
  });

  it("does not require sorted resource positions", () => {
    expect(
      hasUniqueResourcePositions([
        { position: 2 },
        { position: 0 },
        { position: 1 },
      ]),
    ).toBe(true);
  });

  it("rejects duplicate positions", () => {
    expect(
      hasUniqueResourcePositions([
        { position: 0 },
        { position: 0 },
      ]),
    ).toBe(false);
  });

  it.each([
    -1,
    1.5,
    NaN,
    Infinity,
    2_147_483_648,
  ])("rejects invalid position %s", (position) => {
    expect(
      hasUniqueResourcePositions([
        { position },
      ]),
    ).toBe(false);
  });
});

describe("capsule publication invariants", () => {
  const draftCapsule = {
    id: capsuleId,
    status: "DRAFT" as const,
  };

  const draft = createVersion(1, "DRAFT");

  it("allows initial publication of a valid draft", () => {
    expect(
      canPublishCapsuleVersion(
        draftCapsule,
        draft,
        [createResource(0)],
      ),
    ).toBe(true);
  });

  it("allows publication of a new version for a published capsule", () => {
    expect(
      canPublishCapsuleVersion(
        publishedCapsule,
        createVersion(2, "DRAFT"),
        [
          createResource(0, {
            capsuleVersionId: "version-2",
          }),
        ],
      ),
    ).toBe(true);
  });

  it("allows multiple ordered resources", () => {
    expect(
      canPublishCapsuleVersion(
        draftCapsule,
        draft,
        [
          createResource(0),
          createResource(1),
          createResource(2),
        ],
      ),
    ).toBe(true);
  });

  it("rejects an empty capsule", () => {
    expect(
      canPublishCapsuleVersion(
        draftCapsule,
        draft,
        [],
      ),
    ).toBe(false);
  });

  it("rejects an empty title", () => {
    expect(
      canPublishCapsuleVersion(
        draftCapsule,
        {
          ...draft,
          title: " ",
        },
        [createResource(0)],
      ),
    ).toBe(false);
  });

  it("rejects archived capsules", () => {
    expect(
      canPublishCapsuleVersion(
        {
          ...draftCapsule,
          status: "ARCHIVED",
        },
        draft,
        [createResource(0)],
      ),
    ).toBe(false);
  });

  it("rejects republishing a published version", () => {
    expect(
      canPublishCapsuleVersion(
        publishedCapsule,
        createVersion(1, "PUBLISHED"),
        [createResource(0)],
      ),
    ).toBe(false);
  });

  it("rejects archived versions", () => {
    expect(
      canPublishCapsuleVersion(
        draftCapsule,
        createVersion(1, "ARCHIVED"),
        [createResource(0)],
      ),
    ).toBe(false);
  });

  it("rejects a version belonging to another capsule", () => {
    expect(
      canPublishCapsuleVersion(
        draftCapsule,
        {
          ...draft,
          capsuleId: anotherCapsuleId,
        },
        [createResource(0)],
      ),
    ).toBe(false);
  });

  it("rejects a draft with a publication timestamp", () => {
    expect(
      canPublishCapsuleVersion(
        draftCapsule,
        {
          ...draft,
          publishedAt,
        },
        [createResource(0)],
      ),
    ).toBe(false);
  });

  it("rejects invalid version numbers", () => {
    expect(
      canPublishCapsuleVersion(
        draftCapsule,
        {
          ...draft,
          versionNumber: 0,
        },
        [createResource(0)],
      ),
    ).toBe(false);
  });

  it("rejects resources belonging to another version", () => {
    expect(
      canPublishCapsuleVersion(
        draftCapsule,
        draft,
        [
          createResource(0),
          createResource(1, {
            capsuleVersionId: "version-2",
          }),
        ],
      ),
    ).toBe(false);
  });

  it("rejects duplicate resource positions", () => {
    expect(
      canPublishCapsuleVersion(
        draftCapsule,
        draft,
        [
          createResource(0),
          createResource(0, {
            id: "another-resource",
          }),
        ],
      ),
    ).toBe(false);
  });

  it("rejects duplicate resource identifiers", () => {
    expect(
      canPublishCapsuleVersion(
        draftCapsule,
        draft,
        [
          createResource(0),
          createResource(1, {
            id: "resource-0",
          }),
        ],
      ),
    ).toBe(false);
  });

  it("rejects invalid resource positions", () => {
    expect(
      canPublishCapsuleVersion(
        draftCapsule,
        draft,
        [createResource(-1)],
      ),
    ).toBe(false);
  });
});

describe("historical version preservation", () => {
  it("selecting a newer version does not modify the historical version", () => {
    const historical = Object.freeze(
      createVersion(1, "PUBLISHED"),
    );

    const latest =
      createVersion(2, "PUBLISHED");

    const versions = Object.freeze([
      historical,
      latest,
    ]);

    expect(
      getAssignableCapsuleReference(
        publishedCapsule,
        versions,
      ),
    ).toEqual({
      capsuleId,
      capsuleVersionId: latest.id,
    });

    expect(historical.versionNumber).toBe(1);
    expect(historical.status).toBe("PUBLISHED");
    expect(historical.id).toBe("version-1");
    expect(historical.publishedAt).toEqual(
      publishedAt,
    );
  });
});
