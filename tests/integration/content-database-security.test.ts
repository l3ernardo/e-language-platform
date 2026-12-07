
import { randomUUID } from "node:crypto";

import { config } from "dotenv";

import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
} from "vitest";

import type {
  Prisma,
  PrismaClient,
} from "@/app/generated/prisma/client";

import {
  createContentTestDatabase,
} from "../helpers/content-test-database";

import {
  createEmptyPedagogicalMetadata,
} from "@/lib/content/content-metadata";

import {
  createAssetStorageKey,
} from "@/lib/content/asset-domain";

config({
  path: ".env.test.local",
  override: false,
});

const enabled =
  process.env.RUN_CONTENT_DB_TESTS === "true";

let db: PrismaClient;

const rollbackMarker =
  new Error("INTENTIONAL_TEST_ROLLBACK");

async function withFixture(
  operation: (
    transaction: Prisma.TransactionClient,
  ) => Promise<void>,
) {
  try {
    await db.$transaction(
      async (transaction) => {
        await operation(transaction);
        throw rollbackMarker;
      },
      {
        timeout: 15000,
      },
    );
  } catch (error) {
    if (error !== rollbackMarker) {
      throw error;
    }
  }
}

async function createTeacher(
  transaction: Prisma.TransactionClient,
) {
  const id = `security-test-${randomUUID()}`;

  return transaction.user.create({
    data: {
      id,
      name: "Security Test Teacher",
      email: `${id}@example.invalid`,
      role: "TEACHER",
    },
  });
}

async function createFixture(
  transaction: Prisma.TransactionClient,
) {
  const teacher =
    await createTeacher(transaction);

  const capsule =
    await transaction.learningCapsule.create({
      data: {
        ownerType: "TEACHER",
        ownerId: teacher.id,
        authorId: teacher.id,
        status: "DRAFT",
      },
    });

  const version =
    await transaction.capsuleVersion.create({
      data: {
        capsuleId: capsule.id,
        versionNumber: 1,
        title: "Security test capsule",
        status: "DRAFT",
        metadata: createEmptyPedagogicalMetadata(),
      },
    });

  const resource =
    await transaction.learningResource.create({
      data: {
        capsuleVersionId: version.id,
        title: "Original text",
        type: "TEXT",
        source: "NATIVE",
        text: "Original learning content.",
        position: 0,
        allowDownload: false,
      },
    });

  return {
    teacher,
    capsule,
    version,
    resource,
  };
}

async function publishFixture(
  transaction: Prisma.TransactionClient,

  fixture: Awaited<
    ReturnType<typeof createFixture>
  >,
) {
  await transaction.capsuleVersion.update({
    where: {
      id: fixture.version.id,
    },

    data: {
      status: "PUBLISHED",
      publishedAt: new Date(),
    },
  });

  await transaction.learningCapsule.update({
    where: {
      id: fixture.capsule.id,
    },

    data: {
      status: "PUBLISHED",
    },
  });
}

async function createAsset(
  transaction: Prisma.TransactionClient,
  ownerId: string,
  status:
    | "PENDING"
    | "READY"
    | "FAILED" = "READY",
) {
  const id = randomUUID();

  return transaction.managedAsset.create({
    data: {
      id,

      ownerType: "TEACHER",
      ownerId,
      authorId: ownerId,

      storageProvider: "local",
      storageKey: createAssetStorageKey(id),

      originalFilename: "security-test.pdf",
      resourceType: "DOCUMENT",
      contentType: "application/pdf",

      sizeBytes: 1024,
      checksumSha256: "a".repeat(64),

      status,
    },
  });
}

async function attachAsset(
  transaction: Prisma.TransactionClient,

  versionId: string,

  assetId: string,

  resourceType:
    | "DOCUMENT"
    | "IMAGE" = "DOCUMENT",
) {
  return transaction.learningResource.create({
    data: {
      capsuleVersionId: versionId,

      title: "Managed resource",

      type: resourceType,
      source: "FILE",

      position: 1,

      assetId,

      allowDownload: false,
    },
  });
}

describe.skipIf(!enabled)(
  "Content Library database security constraints",
  () => {
    beforeAll(async () => {
      db = createContentTestDatabase();

      await db.$connect();
    });

    afterAll(async () => {
      if (db) {
        await db.$disconnect();
      }
    });

    it("permits ordinary draft editing", async () => {
      await withFixture(async (transaction) => {
        const fixture =
          await createFixture(transaction);

        const updated =
          await transaction.capsuleVersion.update({
            where: {
              id: fixture.version.id,
            },

            data: {
              title: "Updated draft",
            },
          });

        expect(updated.title)
          .toBe("Updated draft");
      });
    });

    it("rejects direct updates to published versions", async () => {
      await expect(
        withFixture(async (transaction) => {
          const fixture =
            await createFixture(transaction);

          await publishFixture(
            transaction,
            fixture,
          );

          await transaction.capsuleVersion.update({
            where: {
              id: fixture.version.id,
            },

            data: {
              title: "Unauthorized replacement",
            },
          });
        }),
      ).rejects.toThrow(
        /Published capsule versions are immutable/i,
      );
    });

    it("rejects reverting a published version to draft", async () => {
      await expect(
        withFixture(async (transaction) => {
          const fixture =
            await createFixture(transaction);

          await publishFixture(
            transaction,
            fixture,
          );

          await transaction.capsuleVersion.update({
            where: {
              id: fixture.version.id,
            },

            data: {
              status: "DRAFT",
              publishedAt: null,
            },
          });
        }),
      ).rejects.toThrow(
        /Published capsule versions are immutable/i,
      );
    });

    it("rejects version identity changes", async () => {
      await expect(
        withFixture(async (transaction) => {
          const fixture =
            await createFixture(transaction);

          await transaction.capsuleVersion.update({
            where: {
              id: fixture.version.id,
            },

            data: {
              versionNumber: 2,
            },
          });
        }),
      ).rejects.toThrow(
        /Capsule version identity cannot be changed/i,
      );
    });

    it("rejects updates to archived versions", async () => {
      await expect(
        withFixture(async (transaction) => {
          const fixture =
            await createFixture(transaction);

          await transaction.capsuleVersion.update({
            where: {
              id: fixture.version.id,
            },

            data: {
              status: "ARCHIVED",
            },
          });

          await transaction.capsuleVersion.update({
            where: {
              id: fixture.version.id,
            },

            data: {
              title: "Modified archive",
            },
          });
        }),
      ).rejects.toThrow(
        /Archived capsule versions are immutable/i,
      );
    });

    it("rejects modifying published resources", async () => {
      await expect(
        withFixture(async (transaction) => {
          const fixture =
            await createFixture(transaction);

          await publishFixture(
            transaction,
            fixture,
          );

          await transaction.learningResource.update({
            where: {
              id: fixture.resource.id,
            },

            data: {
              text: "Unauthorized resource update",
            },
          });
        }),
      ).rejects.toThrow(
        /Resources in retained versions cannot be modified/i,
      );
    });

    it("rejects adding resources to published versions", async () => {
      await expect(
        withFixture(async (transaction) => {
          const fixture =
            await createFixture(transaction);

          await publishFixture(
            transaction,
            fixture,
          );

          await transaction.learningResource.create({
            data: {
              capsuleVersionId:
                fixture.version.id,

              title: "Unauthorized resource",

              type: "TEXT",
              source: "NATIVE",

              text: "Additional content",

              position: 1,
              allowDownload: false,
            },
          });
        }),
      ).rejects.toThrow(
        /Resources in retained versions cannot be modified/i,
      );
    });

    it("permits valid same-owner asset references", async () => {
      await withFixture(async (transaction) => {
        const fixture =
          await createFixture(transaction);

        const asset =
          await createAsset(
            transaction,
            fixture.teacher.id,
          );

        const resource =
          await attachAsset(
            transaction,
            fixture.version.id,
            asset.id,
          );

        expect(resource.assetId)
          .toBe(asset.id);
      });
    });

    it("rejects cross-owner asset references", async () => {
      await expect(
        withFixture(async (transaction) => {
          const fixture =
            await createFixture(transaction);

          const otherTeacher =
            await createTeacher(transaction);

          const asset =
            await createAsset(
              transaction,
              otherTeacher.id,
            );

          await attachAsset(
            transaction,
            fixture.version.id,
            asset.id,
          );
        }),
      ).rejects.toThrow(
        /Cross-owner asset references are prohibited/i,
      );
    });

    it("rejects assets that are not ready", async () => {
      await expect(
        withFixture(async (transaction) => {
          const fixture =
            await createFixture(transaction);

          const asset =
            await createAsset(
              transaction,
              fixture.teacher.id,
              "PENDING",
            );

          await attachAsset(
            transaction,
            fixture.version.id,
            asset.id,
          );
        }),
      ).rejects.toThrow(
        /Referenced asset is not ready/i,
      );
    });

    it("rejects mismatched asset types", async () => {
      await expect(
        withFixture(async (transaction) => {
          const fixture =
            await createFixture(transaction);

          const asset =
            await createAsset(
              transaction,
              fixture.teacher.id,
            );

          await attachAsset(
            transaction,
            fixture.version.id,
            asset.id,
            "IMAGE",
          );
        }),
      ).rejects.toThrow(
        /Asset resource type does not match/i,
      );
    });

    it("prevents referenced asset deletion transitions", async () => {
      await expect(
        withFixture(async (transaction) => {
          const fixture =
            await createFixture(transaction);

          const asset =
            await createAsset(
              transaction,
              fixture.teacher.id,
            );

          await attachAsset(
            transaction,
            fixture.version.id,
            asset.id,
          );

          await transaction.managedAsset.update({
            where: {
              id: asset.id,
            },

            data: {
              status: "DELETING",
            },
          });
        }),
      ).rejects.toThrow(
        /Referenced managed assets must remain ready/i,
      );
    });

    it("rejects invalid asset status transitions", async () => {
      await expect(
        withFixture(async (transaction) => {
          const teacher =
            await createTeacher(transaction);

          const asset =
            await createAsset(
              transaction,
              teacher.id,
            );

          await transaction.managedAsset.update({
            where: {
              id: asset.id,
            },

            data: {
              status: "DELETED",
            },
          });
        }),
      ).rejects.toThrow(
        /Invalid managed asset status transition/i,
      );
    });

    it("rejects asset checksum modification", async () => {
      await expect(
        withFixture(async (transaction) => {
          const teacher =
            await createTeacher(transaction);

          const asset =
            await createAsset(
              transaction,
              teacher.id,
            );

          await transaction.managedAsset.update({
            where: {
              id: asset.id,
            },

            data: {
              checksumSha256: "b".repeat(64),
            },
          });
        }),
      ).rejects.toThrow(
        /Managed asset identity and binary metadata are immutable/i,
      );
    });

    it("rejects capsule ownership changes", async () => {
      await expect(
        withFixture(async (transaction) => {
          const fixture =
            await createFixture(transaction);

          const otherTeacher =
            await createTeacher(transaction);

          await transaction.learningCapsule.update({
            where: {
              id: fixture.capsule.id,
            },

            data: {
              ownerId: otherTeacher.id,
            },
          });
        }),
      ).rejects.toThrow(
        /Content ownership identity cannot be changed/i,
      );
    });

    it("rejects cross-owner Content Pack memberships", async () => {
      await expect(
        withFixture(async (transaction) => {
          const fixture =
            await createFixture(transaction);

          const otherTeacher =
            await createTeacher(transaction);

          const pack =
            await transaction.contentPack.create({
              data: {
                title: "Another teacher's pack",

                ownerType: "TEACHER",

                ownerId: otherTeacher.id,

                authorId: otherTeacher.id,
              },
            });

          await transaction.contentPackMembership.create({
            data: {
              capsuleId: fixture.capsule.id,
              contentPackId: pack.id,
            },
          });
        }),
      ).rejects.toThrow(
        /Cross-owner Content Pack memberships are prohibited/i,
      );
    });

    it("permits valid Content Pack membership", async () => {
      await withFixture(async (transaction) => {
        const fixture =
          await createFixture(transaction);

        const pack =
          await transaction.contentPack.create({
            data: {
              title: "Owned collection",

              ownerType: "TEACHER",

              ownerId: fixture.teacher.id,

              authorId: fixture.teacher.id,
            },
          });

        const membership =
          await transaction.contentPackMembership.create({
            data: {
              capsuleId: fixture.capsule.id,
              contentPackId: pack.id,
            },
          });

        expect(membership.capsuleId)
          .toBe(fixture.capsule.id);
      });
    });

    it("rejects new memberships in archived packs", async () => {
      await expect(
        withFixture(async (transaction) => {
          const fixture =
            await createFixture(transaction);

          const pack =
            await transaction.contentPack.create({
              data: {
                title: "Archived collection",

                ownerType: "TEACHER",

                ownerId: fixture.teacher.id,

                authorId: fixture.teacher.id,

                status: "ARCHIVED",
              },
            });

          await transaction.contentPackMembership.create({
            data: {
              capsuleId: fixture.capsule.id,
              contentPackId: pack.id,
            },
          });
        }),
      ).rejects.toThrow(
        /Archived content cannot receive new memberships/i,
      );
    });
  },
);
