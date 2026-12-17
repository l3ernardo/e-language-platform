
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
} from "@/generated/prisma/client";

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

vi.mock(
  "@/lib/storage/storage-factory",
  () => ({
    createConfiguredStorageProvider: () => ({
      name: "local",
      deleteObject: vi.fn()
        .mockResolvedValue(undefined),
    }),
  }),
);

vi.mock(
  "@/lib/auth-authorization",
  () => ({
    getCurrentUser: async () => ({
      id: context.teacherId,
      role: "TEACHER",
    }),
  }),
);

vi.mock(
  "@/lib/content/asset-upload-policy",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("@/lib/content/asset-upload-policy")
      >();

    return {
      ...actual,

      isDevelopmentAssetAccessEnabled:
        () => true,

      assertDevelopmentAssetAccess:
        () => undefined,
    };
  },
);

import {
  createCapsuleDraft,
  saveCapsuleDraft,
  publishCapsuleVersion,
  openNewCapsuleVersion,
} from "@/lib/content/capsule-service";

import {
  deleteManagedAsset,
} from "@/lib/content/managed-asset-service";

import {
  createAssetStorageKey,
} from "@/lib/content/asset-domain";

import {
  createEmptyPedagogicalMetadata,
} from "@/lib/content/content-metadata";

const enabled =
  process.env.RUN_CONTENT_DB_TESTS === "true";

const runId = randomUUID();

const teacherA =
  `asset-test-a-${runId}`;

const teacherB =
  `asset-test-b-${runId}`;

async function createAsset(
  ownerId = teacherA,

  status:
    | "PENDING"
    | "READY"
    | "FAILED"
    | "DELETING"
    | "DELETED" = "READY",
) {
  const id = randomUUID();

  return context.database.managedAsset.create({
    data: {
      id,
      ownerType: "TEACHER",
      ownerId,
      authorId: ownerId,
      storageProvider: "local",
      storageKey: createAssetStorageKey(id),
      originalFilename: "test.pdf",
      resourceType: "DOCUMENT",
      contentType: "application/pdf",
      sizeBytes: 1024,
      checksumSha256: "a".repeat(64),
      status,
    },
  });
}

function assetDraft(assetId: string) {
  return {
    title: "Asset integration capsule",

    description: null,

    contentPackIds: [],

    metadata:
      createEmptyPedagogicalMetadata(),

    resources: [
      {
        title: "Test document",
        source: "FILE",
        type: "DOCUMENT",
        position: 0,
        assetId,
        allowDownload: false,
      },
    ],
  };
}

describe.skipIf(!enabled)(
  "Managed Asset PostgreSQL references",
  () => {
    beforeAll(async () => {
      context.database =
        createContentTestDatabase();

      await context.database.$connect();

      await context.database.user.createMany({
        data: [
          {
            id: teacherA,
            name: "Asset Teacher A",
            email: `${teacherA}@example.invalid`,
            role: "TEACHER",
          },

          {
            id: teacherB,
            name: "Asset Teacher B",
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
              capsule: {
                ownerId: {
                  in: owners,
                },
              },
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

    it("persists authorized asset references", async () => {
      context.teacherId = teacherA;

      const asset = await createAsset();

      const result =
        await createCapsuleDraft(
          assetDraft(asset.id),
        );

      if (!result.success) {
        throw new Error(result.message);
      }

      const resources =
        await context.database
          .learningResource.findMany({
            where: {
              capsuleVersionId:
                result.data.capsuleVersionId,
            },
          });

      expect(resources).toHaveLength(1);

      expect(resources[0].assetId)
        .toBe(asset.id);
    });

    it("rejects another teacher's asset", async () => {
      context.teacherId = teacherA;

      const asset =
        await createAsset(teacherB);

      const result =
        await createCapsuleDraft(
          assetDraft(asset.id),
        );

      expect(result).toMatchObject({
        success: false,
        code: "ASSET_NOT_READY",
      });
    });

    it.each([
      "PENDING",
      "FAILED",
      "DELETING",
      "DELETED",
    ] as const)(
      "rejects asset references with status %s",
      async (status) => {
        context.teacherId = teacherA;

        const asset =
          await createAsset(
            teacherA,
            status,
          );

        const result =
          await createCapsuleDraft(
            assetDraft(asset.id),
          );

        expect(result).toMatchObject({
          success: false,
          code: "ASSET_NOT_READY",
        });
      },
    );

    it("rejects asset type mismatches", async () => {
      context.teacherId = teacherA;

      const asset = await createAsset();

      const draft = assetDraft(asset.id);

      draft.resources[0].type = "IMAGE";

      const result =
        await createCapsuleDraft(draft);

      expect(result).toMatchObject({
        success: false,
        code: "ASSET_NOT_READY",
      });
    });

    it("preserves historical references after draft changes", async () => {
      context.teacherId = teacherA;

      const asset = await createAsset();

      const original =
        await createCapsuleDraft(
          assetDraft(asset.id),
        );

      if (!original.success) {
        throw new Error(
          original.message,
        );
      }

      const published =
        await publishCapsuleVersion({
          capsuleId:
            original.data.capsuleId,

          capsuleVersionId:
            original.data.capsuleVersionId,

          revision:
            original.data.revision,
        });

      if (!published.success) {
        throw new Error(
          published.message,
        );
      }

      const opened =
        await openNewCapsuleVersion({
          capsuleId:
            original.data.capsuleId,

          sourceVersionId:
            original.data.capsuleVersionId,

          revision:
            published.data.revision,
        });

      if (!opened.success) {
        throw new Error(opened.message);
      }

      const saved =
        await saveCapsuleDraft({
          ...assetDraft(asset.id),

          resources: [],

          capsuleId:
            opened.data.capsuleId,

          capsuleVersionId:
            opened.data.capsuleVersionId,

          revision:
            opened.data.revision,
        });

      expect(saved.success).toBe(true);

      const retainedReferences =
        await context.database
          .learningResource.findMany({
            where: {
              assetId: asset.id,
            },
          });

      expect(retainedReferences)
        .toHaveLength(1);

      expect(
        retainedReferences[0].capsuleVersionId,
      ).toBe(
        original.data.capsuleVersionId,
      );

      await expect(
        deleteManagedAsset({
          assetId: asset.id,
          revision: asset.revision,
        }),
      ).rejects.toMatchObject({
        code: "INVALID_STATUS",
      });
    });

    it("retains distinct interactive HTML assets across published versions", async () => {
      context.teacherId = teacherA;
      const db = context.database;

      async function createHtmlAsset(filename: string) {
        const id = randomUUID();
        return db.managedAsset.create({
          data: {
            id,
            ownerType: "TEACHER",
            ownerId: teacherA,
            authorId: teacherA,
            storageProvider: "local",
            storageKey: createAssetStorageKey(id),
            originalFilename: filename,
            resourceType: "INTERACTIVE_HTML",
            contentType: "text/html",
            sizeBytes: 1024,
            checksumSha256: "a".repeat(64),
            status: "READY",
          },
        });
      }

      function htmlDraft(assetId: string) {
        const draft = assetDraft(assetId);
        draft.resources[0].type = "INTERACTIVE_HTML";
        draft.resources[0].title = "Interactive lesson";
        return draft;
      }

      const first = await createHtmlAsset("lesson-v01.html");
      const second = await createHtmlAsset("lesson-v02.html");
      const original = await createCapsuleDraft(htmlDraft(first.id));
      if (!original.success) throw new Error(original.message);
      const published = await publishCapsuleVersion({
        capsuleId: original.data.capsuleId,
        capsuleVersionId: original.data.capsuleVersionId,
        revision: original.data.revision,
      });
      if (!published.success) throw new Error(published.message);

      const opened = await openNewCapsuleVersion({
        capsuleId: original.data.capsuleId,
        sourceVersionId: original.data.capsuleVersionId,
        revision: published.data.revision,
      });
      if (!opened.success) throw new Error(opened.message);

      const cloned = await db.learningResource.findMany({
        where: { capsuleVersionId: opened.data.capsuleVersionId },
      });
      expect(cloned).toHaveLength(1);
      expect(cloned[0]).toMatchObject({ assetId: first.id, type: "INTERACTIVE_HTML" });

      const saved = await saveCapsuleDraft({
        ...htmlDraft(second.id),
        capsuleId: opened.data.capsuleId,
        capsuleVersionId: opened.data.capsuleVersionId,
        revision: opened.data.revision,
      });
      if (!saved.success) throw new Error(saved.message);

      const originalVersionId = original.data.capsuleVersionId;
      const replacementVersionId = opened.data.capsuleVersionId;

      async function verifyReferences() {
        for (const [versionId, assetId] of [
          [originalVersionId, first.id],
          [replacementVersionId, second.id],
        ]) {
          const resources = await db.learningResource.findMany({
            where: { capsuleVersionId: versionId },
          });
          expect(resources).toHaveLength(1);
          expect(resources[0]).toMatchObject({ assetId, type: "INTERACTIVE_HTML", source: "FILE" });
        }
      }

      await verifyReferences();
      const republished = await publishCapsuleVersion({
        capsuleId: opened.data.capsuleId,
        capsuleVersionId: opened.data.capsuleVersionId,
        revision: saved.data.revision,
      });
      if (!republished.success) throw new Error(republished.message);
      await verifyReferences();

      for (const asset of [first, second]) {
        await expect(deleteManagedAsset({ assetId: asset.id, revision: asset.revision }))
          .rejects.toMatchObject({ code: "INVALID_STATUS" });
        expect(await db.managedAsset.findUniqueOrThrow({ where: { id: asset.id } }))
          .toMatchObject({ status: "READY" });
      }
    });

    it("deletes an unreferenced asset", async () => {
      context.teacherId = teacherA;

      const asset = await createAsset();

      const result =
        await deleteManagedAsset({
          assetId: asset.id,
          revision: asset.revision,
        });

      expect(result.status)
        .toBe("DELETED");

      const stored =
        await context.database
          .managedAsset.findUniqueOrThrow({
            where: {
              id: asset.id,
            },
          });

      expect(stored.status)
        .toBe("DELETED");
    });

    it("rejects deletion by another teacher", async () => {
      const asset =
        await createAsset(teacherA);

      context.teacherId = teacherB;

      await expect(
        deleteManagedAsset({
          assetId: asset.id,
          revision: asset.revision,
        }),
      ).rejects.toMatchObject({
        code: "NOT_FOUND",
      });
    });

    it("protects referenced assets against physical database deletion", async () => {
      context.teacherId = teacherA;

      const asset = await createAsset();

      const created =
        await createCapsuleDraft(
          assetDraft(asset.id),
        );

      expect(created.success).toBe(true);

      await expect(
        context.database.managedAsset.delete({
          where: {
            id: asset.id,
          },
        }),
      ).rejects.toThrow();
    });

    it("serializes asset attachment and deletion", async () => {
      context.teacherId = teacherA;

      const asset = await createAsset();

      const [
        attachment,
        deletion,
      ] = await Promise.allSettled([
        createCapsuleDraft(
          assetDraft(asset.id),
        ),

        deleteManagedAsset({
          assetId: asset.id,
          revision: asset.revision,
        }),
      ]);

      const attachmentSucceeded =
        attachment.status === "fulfilled" &&
        attachment.value.success;

      const deletionSucceeded =
        deletion.status === "fulfilled" &&
        deletion.value.status === "DELETED";

      expect(
        Number(attachmentSucceeded) +
        Number(deletionSucceeded),
      ).toBe(1);

      const stored =
        await context.database
          .managedAsset.findUniqueOrThrow({
            where: {
              id: asset.id,
            },

            include: {
              _count: {
                select: {
                  resources: true,
                },
              },
            },
          });

      if (attachmentSucceeded) {
        expect(stored.status)
          .toBe("READY");

        expect(stored._count.resources)
          .toBe(1);
      } else {
        expect(stored.status)
          .toBe("DELETED");

        expect(stored._count.resources)
          .toBe(0);
      }
    });
  },
);
