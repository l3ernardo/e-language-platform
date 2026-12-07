
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  createCapsuleDraftSchema,
  saveCapsuleDraftSchema,
  archiveContentPackSchema,
  contentEntityIdSchema,
  MAX_DRAFT_RESOURCES,
  MAX_CAPSULE_PACK_MEMBERSHIPS,
} from "@/lib/validations/content-draft.schema";

import {
  ContentServiceError,
  contentSuccess,
  normalizeContentMutationError,
} from "@/lib/content/content-service-errors";

const capsuleId =
  "550e8400-e29b-41d4-a716-446655440001";

const versionId =
  "550e8400-e29b-41d4-a716-446655440002";

const packId =
  "550e8400-e29b-41d4-a716-446655440003";

const anotherPackId =
  "550e8400-e29b-41d4-a716-446655440004";

function nativeResource(
  position = 0,
  text = "Example text.",
) {
  return {
    title: "Learning resource",

    description: null,

    source: "NATIVE",

    type: "TEXT",

    text,

    position,

    allowDownload: false,
  };
}

function validDraft() {
  return {
    title: "Introducing yourself",

    description: "Example capsule.",

    contentPackIds: [packId],

    metadata: {
      languageCode: "en",

      skills: ["Speaking"],

      estimatedDurationMinutes: 10,

      learningCycleStages: [
        "EXPLORE",
      ],
    },

    resources: [
      nativeResource(),
    ],
  };
}

describe("capsule draft persistence contracts", () => {
  it("accepts a complete draft", () => {
    expect(
      createCapsuleDraftSchema.safeParse(
        validDraft(),
      ).success,
    ).toBe(true);
  });

  it("accepts an incomplete draft", () => {
    expect(
      createCapsuleDraftSchema.safeParse({
        title: "Incomplete draft",

        contentPackIds: [],

        metadata: {},

        resources: [],
      }).success,
    ).toBe(true);
  });

  it("normalizes the draft title", () => {
    const result =
      createCapsuleDraftSchema.parse({
        ...validDraft(),

        title: "  Example capsule  ",
      });

    expect(result.title)
      .toBe("Example capsule");
  });

  it("rejects empty titles", () => {
    expect(
      createCapsuleDraftSchema.safeParse({
        ...validDraft(),

        title: " ",
      }).success,
    ).toBe(false);
  });

  it("accepts multiple Content Packs", () => {
    expect(
      createCapsuleDraftSchema.safeParse({
        ...validDraft(),

        contentPackIds: [
          packId,
          anotherPackId,
        ],
      }).success,
    ).toBe(true);
  });

  it("rejects duplicate Content Pack identifiers", () => {
    expect(
      createCapsuleDraftSchema.safeParse({
        ...validDraft(),

        contentPackIds: [
          packId,
          packId,
        ],
      }).success,
    ).toBe(false);
  });

  it("rejects fixture identifiers", () => {
    expect(
      createCapsuleDraftSchema.safeParse({
        ...validDraft(),

        contentPackIds: [
          "demo-pack-001",
        ],
      }).success,
    ).toBe(false);
  });

  it("rejects excessive pack memberships", () => {
    expect(
      createCapsuleDraftSchema.safeParse({
        ...validDraft(),

        contentPackIds: Array.from(
          {
            length:
              MAX_CAPSULE_PACK_MEMBERSHIPS + 1,
          },

          (_, index) =>
            `550e8400-e29b-41d4-a716-${String(index).padStart(12, "0")}`,
        ),
      }).success,
    ).toBe(false);
  });

  it("accepts ordered resources", () => {
    expect(
      createCapsuleDraftSchema.safeParse({
        ...validDraft(),

        resources: [
          nativeResource(0),
          nativeResource(1),
          nativeResource(2),
        ],
      }).success,
    ).toBe(true);
  });

  it("rejects duplicate resource positions", () => {
    expect(
      createCapsuleDraftSchema.safeParse({
        ...validDraft(),

        resources: [
          nativeResource(0),
          nativeResource(0),
        ],
      }).success,
    ).toBe(false);
  });

  it("rejects unordered resource positions", () => {
    expect(
      createCapsuleDraftSchema.safeParse({
        ...validDraft(),

        resources: [
          nativeResource(1),
          nativeResource(0),
        ],
      }).success,
    ).toBe(false);
  });

  it("rejects gaps in draft resource positions", () => {
    expect(
      createCapsuleDraftSchema.safeParse({
        ...validDraft(),

        resources: [
          nativeResource(0),
          nativeResource(2),
        ],
      }).success,
    ).toBe(false);
  });

  it("rejects excessive resource counts", () => {
    expect(
      createCapsuleDraftSchema.safeParse({
        ...validDraft(),

        resources: Array.from(
          {
            length: MAX_DRAFT_RESOURCES + 1,
          },

          (_, index) =>
            nativeResource(index),
        ),
      }).success,
    ).toBe(false);
  });

  it("rejects excessive aggregate text length", () => {
    expect(
      createCapsuleDraftSchema.safeParse({
        ...validDraft(),

        resources: Array.from(
          { length: 6 },

          (_, index) =>
            nativeResource(
              index,
              "a".repeat(100_000),
            ),
        ),
      }).success,
    ).toBe(false);
  });

  it("rejects insecure external resources", () => {
    expect(
      createCapsuleDraftSchema.safeParse({
        ...validDraft(),

        resources: [
          {
            title: "Video",

            type: "EXTERNAL_VIDEO",

            source: "EXTERNAL",

            url: "http://example.com",

            position: 0,

            allowDownload: false,
          },
        ],
      }).success,
    ).toBe(false);
  });

  it("accepts a valid external resource", () => {
    expect(
      createCapsuleDraftSchema.safeParse({
        ...validDraft(),

        resources: [
          {
            title: "Activity",

            type: "EXTERNAL_ACTIVITY",

            source: "EXTERNAL",

            url: "https://example.com/activity",

            position: 0,

            allowDownload: false,
          },
        ],
      }).success,
    ).toBe(true);
  });

  it.each([
    ["ownerId", "another-teacher"],
    ["authorId", "another-user"],
    ["status", "PUBLISHED"],
    ["versionNumber", 10],
    ["publishedAt", "2026-12-07"],
    ["revision", 0],
  ])(
    "rejects client-controlled %s during creation",
    (field, value) => {
      expect(
        createCapsuleDraftSchema.safeParse({
          ...validDraft(),

          [field]: value,
        }).success,
      ).toBe(false);
    },
  );
});

describe("saving existing drafts", () => {
  const input = {
    ...validDraft(),

    capsuleId,

    capsuleVersionId: versionId,

    revision: 0,
  };

  it("accepts a valid save request", () => {
    expect(
      saveCapsuleDraftSchema.safeParse(
        input,
      ).success,
    ).toBe(true);
  });

  it("requires capsule identity", () => {
    expect(
      saveCapsuleDraftSchema.safeParse({
        ...input,

        capsuleId: undefined,
      }).success,
    ).toBe(false);
  });

  it("requires version identity", () => {
    expect(
      saveCapsuleDraftSchema.safeParse({
        ...input,

        capsuleVersionId: undefined,
      }).success,
    ).toBe(false);
  });

  it("requires a revision", () => {
    expect(
      saveCapsuleDraftSchema.safeParse({
        ...input,

        revision: undefined,
      }).success,
    ).toBe(false);
  });

  it.each([
    -1,
    1.5,
    NaN,
    Infinity,
    2_147_483_648,
  ])(
    "rejects invalid revision %s",
    (revision) => {
      expect(
        saveCapsuleDraftSchema.safeParse({
          ...input,
          revision,
        }).success,
      ).toBe(false);
    },
  );

  it("rejects unexpected mutation properties", () => {
    expect(
      saveCapsuleDraftSchema.safeParse({
        ...input,

        ownerId: "another-teacher",
      }).success,
    ).toBe(false);
  });
});

describe("Content Pack archive validation", () => {
  it("accepts a valid archive request", () => {
    expect(
      archiveContentPackSchema.safeParse({
        contentPackId: packId,

        revision: 0,
      }).success,
    ).toBe(true);
  });

  it("rejects missing revision", () => {
    expect(
      archiveContentPackSchema.safeParse({
        contentPackId: packId,
      }).success,
    ).toBe(false);
  });

  it("rejects client-controlled status", () => {
    expect(
      archiveContentPackSchema.safeParse({
        contentPackId: packId,

        revision: 0,

        status: "ARCHIVED",
      }).success,
    ).toBe(false);
  });
});

describe("content identifiers", () => {
  it("accepts valid UUID identifiers", () => {
    expect(
      contentEntityIdSchema.safeParse(
        capsuleId,
      ).success,
    ).toBe(true);
  });

  it.each([
    "",
    "invalid",
    "demo-capsule-001",
    "../private",
  ])(
    "rejects invalid identifier %s",
    (value) => {
      expect(
        contentEntityIdSchema.safeParse(
          value,
        ).success,
      ).toBe(false);
    },
  );
});

describe("content service result contracts", () => {
  it("returns successful results", () => {
    expect(
      contentSuccess({
        id: capsuleId,
      }),
    ).toEqual({
      success: true,

      data: {
        id: capsuleId,
      },
    });
  });

  it("preserves domain error codes", () => {
    expect(
      normalizeContentMutationError(
        new ContentServiceError(
          "NOT_FOUND",
          "Content not found.",
        ),
      ),
    ).toEqual({
      success: false,

      code: "NOT_FOUND",

      message: "Content not found.",
    });
  });

  it.each([
    "P2002",
    "P2034",
  ])(
    "normalizes Prisma conflict %s",
    (code) => {
      expect(
        normalizeContentMutationError({
          code,
        }),
      ).toMatchObject({
        success: false,

        code: "CONFLICT",
      });
    },
  );

  it("normalizes missing Prisma records", () => {
    expect(
      normalizeContentMutationError({
        code: "P2025",
      }),
    ).toMatchObject({
      success: false,

      code: "NOT_FOUND",
    });
  });
});
