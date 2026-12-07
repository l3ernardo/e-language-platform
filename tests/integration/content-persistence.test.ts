
import { randomUUID } from "node:crypto";

import { config } from "dotenv";

import {
  beforeAll,
  afterAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import type {
  PrismaClient,
} from "@/app/generated/prisma/client";

import {
  createContentTestDatabase,
} from "../helpers/content-test-database";

config({
  path: ".env.test.local",
  override: false,
});

const context = vi.hoisted(() => ({
  teacherId: "",
  database: null as unknown as PrismaClient,
}));

vi.mock("@/lib/prisma", () => ({
  get prisma() {
    return context.database;
  },
}));

vi.mock(
  "@/lib/students/require-teacher",
  () => ({
    requireTeacher: async () => ({
      id: context.teacherId,
      role: "TEACHER",
    }),
  }),
);

import {
  createCapsuleDraft,
  saveCapsuleDraft,
  publishCapsuleVersion,
  openNewCapsuleVersion,
  archiveLearningCapsule,
} from "@/lib/content/capsule-service";

import {
  createContentPack,
  updateContentPack,
  archiveContentPack,
} from "@/lib/content/content-pack-service";

import {
  getContentLibraryCatalog,
  getCapsuleEditorData,
  getContentPackDetails,
} from "@/lib/content/content-query-service";

import {
  createEmptyPedagogicalMetadata,
} from "@/lib/content/content-metadata";

const integrationEnabled =
  process.env.RUN_CONTENT_DB_TESTS === "true";

const runId = randomUUID();

const teacherA = `content-test-a-${runId}`;
const teacherB = `content-test-b-${runId}`;

function draftPayload(title = "Test capsule") {
  return {
    title,

    description: "Integration test content.",

    contentPackIds: [] as string[],

    metadata: {
      ...createEmptyPedagogicalMetadata(),
      languageCode: "en",
      skills: ["Speaking"],
      learningCycleStages: ["EXPLORE" as const],
      estimatedDurationMinutes: 10,
    },

    resources: [
      {
        title: "Native resource",
        description: null,
        source: "NATIVE" as const,
        type: "TEXT" as const,
        text: "Original learning material.",
        position: 0,
        allowDownload: false as const,
      },
    ],
  };
}

async function createDraft(
  title = "Test capsule",
) {
  context.teacherId = teacherA;

  const result =
    await createCapsuleDraft(
      draftPayload(title),
    );

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data;
}

function versionIdentity(
  draft: {
    capsuleId: string;
    capsuleVersionId: string;
    revision: number;
  },
) {
  return {
    capsuleId: draft.capsuleId,
    capsuleVersionId: draft.capsuleVersionId,
    revision: draft.revision,
  };
}

describe.skipIf(!integrationEnabled)(
  "Content Library PostgreSQL integration",
  () => {
    beforeAll(async () => {
      context.database =
        createContentTestDatabase();

      await context.database.$connect();

      await context.database.user.createMany({
        data: [
          {
            id: teacherA,
            name: "Integration Teacher A",
            email: `${teacherA}@example.invalid`,
            role: "TEACHER",
          },
          {
            id: teacherB,
            name: "Integration Teacher B",
            email: `${teacherB}@example.invalid`,
            role: "TEACHER",
          },
        ],
      });

      context.teacherId = teacherA;
    });

    afterAll(async () => {
      if (!context.database) return;

      const db = context.database;

      const owners = [teacherA, teacherB];

      try {
        await db.$transaction([
          db.learningResource.deleteMany({
            where: {
              capsuleVersion: {
                capsule: {
                  ownerId: {
                    in: owners,
                  },
                },
              },
            },
          }),

          db.contentPackMembership.deleteMany({
            where: {
              OR: [
                {
                  capsule: {
                    ownerId: {
                      in: owners,
                    },
                  },
                },
                {
                  contentPack: {
                    ownerId: {
                      in: owners,
                    },
                  },
                },
              ],
            },
          }),

          db.capsuleVersion.deleteMany({
            where: {
              capsule: {
                ownerId: {
                  in: owners,
                },
              },
            },
          }),

          db.learningCapsule.deleteMany({
            where: {
              ownerId: {
                in: owners,
              },
            },
          }),

          db.contentPack.deleteMany({
            where: {
              ownerId: {
                in: owners,
              },
            },
          }),

          db.managedAsset.deleteMany({
            where: {
              ownerId: {
                in: owners,
              },
            },
          }),

          db.user.deleteMany({
            where: {
              id: {
                in: owners,
              },
            },
          }),
        ]);
      } finally {
        await db.$disconnect();
      }
    });

    it("creates and retrieves a persisted draft", async () => {
      const draft = await createDraft(
        "Persisted learning capsule",
      );

      const retrieved =
        await getCapsuleEditorData(
          draft.capsuleId,
        );

      expect(retrieved).not.toBeNull();

      expect(retrieved?.versionStatus)
        .toBe("DRAFT");

      expect(retrieved?.initialState.title)
        .toBe("Persisted learning capsule");

      expect(retrieved?.initialState.resources)
        .toHaveLength(1);
    });

    it("persists draft updates", async () => {
      const draft = await createDraft();

      const result =
        await saveCapsuleDraft({
          ...draftPayload("Updated capsule"),
          ...versionIdentity(draft),
        });

      expect(result.success).toBe(true);

      const retrieved =
        await getCapsuleEditorData(
          draft.capsuleId,
        );

      expect(retrieved?.initialState.title)
        .toBe("Updated capsule");

      expect(retrieved?.revision)
        .toBe(draft.revision + 1);
    });

    it("rejects stale revisions", async () => {
      const draft = await createDraft();

      const input = {
        ...draftPayload("First update"),
        ...versionIdentity(draft),
      };

      expect(
        (await saveCapsuleDraft(input))
          .success,
      ).toBe(true);

      const staleResult =
        await saveCapsuleDraft({
          ...input,
          title: "Stale update",
        });

      expect(staleResult).toMatchObject({
        success: false,
        code: "CONFLICT",
      });
    });

    it("isolates capsule reads between teachers", async () => {
      const draft = await createDraft();

      context.teacherId = teacherB;

      expect(
        await getCapsuleEditorData(
          draft.capsuleId,
        ),
      ).toBeNull();

      const catalog =
        await getContentLibraryCatalog();

      expect(
        catalog.some(
          (item) =>
            item.id === draft.capsuleId,
        ),
      ).toBe(false);
    });

    it("rejects another teacher's draft mutation", async () => {
      const draft = await createDraft();

      context.teacherId = teacherB;

      const result =
        await saveCapsuleDraft({
          ...draftPayload(
            "Unauthorized modification",
          ),
          ...versionIdentity(draft),
        });

      expect(result).toMatchObject({
        success: false,
        code: "NOT_FOUND",
      });

      context.teacherId = teacherA;

      const retrieved =
        await getCapsuleEditorData(
          draft.capsuleId,
        );

      expect(retrieved?.initialState.title)
        .toBe("Test capsule");
    });

    it("serializes simultaneous draft updates", async () => {
      const draft = await createDraft();

      const results = await Promise.all([
        saveCapsuleDraft({
          ...draftPayload("Concurrent update A"),
          ...versionIdentity(draft),
        }),

        saveCapsuleDraft({
          ...draftPayload("Concurrent update B"),
          ...versionIdentity(draft),
        }),
      ]);

      expect(
        results.filter(
          (result) => result.success,
        ),
      ).toHaveLength(1);

      expect(
        results.filter(
          (result) =>
            !result.success &&
            result.code === "CONFLICT",
        ),
      ).toHaveLength(1);
    });

    it("publishes a valid draft", async () => {
      const draft = await createDraft();

      const result =
        await publishCapsuleVersion(
          versionIdentity(draft),
        );

      expect(result.success).toBe(true);

      const retrieved =
        await getCapsuleEditorData(
          draft.capsuleId,
        );

      expect(retrieved?.capsuleStatus)
        .toBe("PUBLISHED");

      expect(retrieved?.versionStatus)
        .toBe("PUBLISHED");
    });

    it("rejects editing a published version", async () => {
      const draft = await createDraft();

      const published =
        await publishCapsuleVersion(
          versionIdentity(draft),
        );

      if (!published.success) {
        throw new Error(
          published.message,
        );
      }

      const result =
        await saveCapsuleDraft({
          ...draftPayload("Forbidden update"),
          ...versionIdentity(
            published.data,
          ),
        });

      expect(result).toMatchObject({
        success: false,
        code: "INVALID_STATUS",
      });
    });

    it("rejects publication without resources", async () => {
      context.teacherId = teacherA;

      const created =
        await createCapsuleDraft({
          ...draftPayload(),
          resources: [],
        });

      if (!created.success) {
        throw new Error(created.message);
      }

      const result =
        await publishCapsuleVersion(
          versionIdentity(created.data),
        );

      expect(result).toMatchObject({
        success: false,
        code: "PUBLICATION_NOT_READY",
      });
    });

    it("preserves published version contents", async () => {
      const original =
        await createDraft("Original version");

      const published =
        await publishCapsuleVersion(
          versionIdentity(original),
        );

      if (!published.success) {
        throw new Error(
          published.message,
        );
      }

      const opened =
        await openNewCapsuleVersion({
          capsuleId:
            original.capsuleId,

          sourceVersionId:
            original.capsuleVersionId,

          revision:
            published.data.revision,
        });

      if (!opened.success) {
        throw new Error(opened.message);
      }

      const updated =
        await saveCapsuleDraft({
          ...draftPayload("Second version"),
          ...versionIdentity(opened.data),
        });

      expect(updated.success).toBe(true);

      const firstVersion =
        await getCapsuleEditorData(
          original.capsuleId,
          original.capsuleVersionId,
        );

      const secondVersion =
        await getCapsuleEditorData(
          original.capsuleId,
          opened.data.capsuleVersionId,
        );

      expect(firstVersion?.initialState.title)
        .toBe("Original version");

      expect(firstVersion?.versionStatus)
        .toBe("PUBLISHED");

      expect(secondVersion?.initialState.title)
        .toBe("Second version");

      expect(secondVersion?.versionNumber)
        .toBe(2);
    });

    it("prevents simultaneous active draft creation", async () => {
      const draft = await createDraft();

      const published =
        await publishCapsuleVersion(
          versionIdentity(draft),
        );

      if (!published.success) {
        throw new Error(
          published.message,
        );
      }

      const request = {
        capsuleId: draft.capsuleId,
        sourceVersionId:
          draft.capsuleVersionId,
        revision:
          published.data.revision,
      };

      const results = await Promise.all([
        openNewCapsuleVersion(request),
        openNewCapsuleVersion(request),
      ]);

      expect(
        results.filter(
          (result) => result.success,
        ),
      ).toHaveLength(1);

      const activeDrafts =
        await context.database
          .capsuleVersion.count({
            where: {
              capsuleId: draft.capsuleId,
              status: "DRAFT",
            },
          });

      expect(activeDrafts).toBe(1);
    });

    it("enforces the single draft database constraint", async () => {
      const draft = await createDraft();

      await expect(
        context.database
          .capsuleVersion.create({
            data: {
              capsuleId: draft.capsuleId,
              title: "Duplicate draft",
              versionNumber: 2,
              status: "DRAFT",
              metadata: {},
            },
          }),
      ).rejects.toThrow();
    });

    it("archives a capsule and rejects further edits", async () => {
      const draft = await createDraft();

      const archived =
        await archiveLearningCapsule({
          capsuleId: draft.capsuleId,
          revision: draft.revision,
        });

      if (!archived.success) {
        throw new Error(
          archived.message,
        );
      }

      const updated =
        await saveCapsuleDraft({
          ...draftPayload("Archived update"),

          ...versionIdentity(draft),

          revision:
            archived.data.revision,
        });

      expect(updated).toMatchObject({
        success: false,
        code: "INVALID_STATUS",
      });
    });

    it("creates and retrieves a Content Pack", async () => {
      context.teacherId = teacherA;

      const result =
        await createContentPack({
          title: "Integration Content Pack",
          description: "Test collection.",
        });

      if (!result.success) {
        throw new Error(
          result.message,
        );
      }

      const retrieved =
        await getContentPackDetails(
          result.data.id,
        );

      expect(retrieved?.title)
        .toBe("Integration Content Pack");
    });

    it("rejects unauthorized pack membership", async () => {
      context.teacherId = teacherA;

      const pack =
        await createContentPack({
          title: "Private Teacher A Pack",
        });

      if (!pack.success) {
        throw new Error(pack.message);
      }

      context.teacherId = teacherB;

      const created =
        await createCapsuleDraft({
          ...draftPayload(),
          contentPackIds: [
            pack.data.id,
          ],
        });

      expect(created).toMatchObject({
        success: false,
        code: "INVALID_MEMBERSHIP",
      });

      expect(
        await getContentPackDetails(
          pack.data.id,
        ),
      ).toBeNull();
    });

    it("rejects unauthorized Content Pack editing", async () => {
      context.teacherId = teacherA;

      const pack =
        await createContentPack({
          title: "Owned collection",
        });

      if (!pack.success) {
        throw new Error(pack.message);
      }

      context.teacherId = teacherB;

      const result =
        await updateContentPack({
          contentPackId: pack.data.id,
          revision: pack.data.revision,
          title: "Unauthorized update",
          description: null,
        });

      expect(result).toMatchObject({
        success: false,
        code: "NOT_FOUND",
      });
    });

    it("rejects new membership in archived packs", async () => {
      context.teacherId = teacherA;

      const pack =
        await createContentPack({
          title: "Archived collection",
        });

      if (!pack.success) {
        throw new Error(pack.message);
      }

      const archived =
        await archiveContentPack({
          contentPackId: pack.data.id,
          revision: pack.data.revision,
        });

      expect(archived.success).toBe(true);

      const result =
        await createCapsuleDraft({
          ...draftPayload(),

          contentPackIds: [
            pack.data.id,
          ],
        });

      expect(result).toMatchObject({
        success: false,
        code: "INVALID_MEMBERSHIP",
      });
    });

    it("rejects content mutations for suspended teachers", async () => {
      context.teacherId = teacherB;

      await context.database.user.update({
        where: {
          id: teacherB,
        },

        data: {
          banned: true,
          banExpires: null,
        },
      });

      try {
        const result =
          await createCapsuleDraft(
            draftPayload(),
          );

        expect(result).toMatchObject({
          success: false,
          code: "FORBIDDEN",
        });
      } finally {
        await context.database.user.update({
          where: {
            id: teacherB,
          },

          data: {
            banned: false,
          },
        });
      }
    });

    it("rejects database resources with invalid payloads", async () => {
      const draft = await createDraft();

      await expect(
        context.database.learningResource.create({
          data: {
            capsuleVersionId:
              draft.capsuleVersionId,

            title: "Invalid resource",
            type: "TEXT",
            source: "NATIVE",
            position: 10,
            text: null,
          },
        }),
      ).rejects.toThrow();
    });
  },
);
