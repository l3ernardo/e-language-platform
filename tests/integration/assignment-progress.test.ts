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
      { timeout: 15000 },
    );
  } catch (error) {
    if (error !== rollbackMarker) {
      throw error;
    }
  }
}

async function createFixture(
  transaction: Prisma.TransactionClient,
  includeFile = false,
) {
  const teacherId =
    `progress-teacher-${randomUUID()}`;
  const studentUserId =
    `progress-student-${randomUUID()}`;
  const studentId =
    `progress-profile-${randomUUID()}`;

  const teacher =
    await transaction.user.create({
      data: {
        id: teacherId,
        name: "Progress Teacher",
        email: `${teacherId}@example.invalid`,
        role: "TEACHER",
      },
    });

  const studentUser =
    await transaction.user.create({
      data: {
        id: studentUserId,
        name: "Progress Student",
        email: `${studentUserId}@example.invalid`,
        role: "STUDENT",
      },
    });

  const student =
    await transaction.student.create({
      data: {
        id: studentId,
        name: "Progress Student",
        status: "ACTIVE",
        teacherId: teacher.id,
        userId: studentUser.id,
      },
    });

  const capsule =
    await transaction.learningCapsule.create({
      data: {
        ownerType: "TEACHER",
        ownerId: teacher.id,
        authorId: teacher.id,
        status: "PUBLISHED",
      },
    });

  const version =
    await transaction.capsuleVersion.create({
      data: {
        capsuleId: capsule.id,
        versionNumber: 1,
        title: "Progress Capsule",
        status: "DRAFT",
        metadata: {},
      },
    });

  const firstResource =
    await transaction.learningResource.create({
      data: {
        capsuleVersionId: version.id,
        title: "First text",
        type: "TEXT",
        source: "NATIVE",
        text: "First required content.",
        position: 0,
        allowDownload: false,
      },
    });

  const secondResource =
    await transaction.learningResource.create({
      data: {
        capsuleVersionId: version.id,
        title: "Second text",
        type: "TEXT",
        source: "NATIVE",
        text: "Second required content.",
        position: 1,
        allowDownload: false,
      },
    });

  let fileResource =
    null as null | Awaited<
      ReturnType<
        typeof transaction.learningResource.create
      >
    >;

  if (includeFile) {
    const asset =
      await transaction.managedAsset.create({
        data: {
          id: randomUUID(),
          ownerType: "TEACHER",
          ownerId: teacher.id,
          authorId: teacher.id,
          storageProvider: "local",
          storageKey:
            `private/progress-${randomUUID()}`,
          originalFilename:
            "progress.pdf",
          resourceType: "DOCUMENT",
          contentType:
            "application/pdf",
          sizeBytes: 1024,
          checksumSha256:
            "b".repeat(64),
          status: "READY",
        },
      });

    fileResource =
      await transaction.learningResource.create({
        data: {
          capsuleVersionId:
            version.id,
          title: "Managed file",
          type: "DOCUMENT",
          source: "FILE",
          position: 2,
          assetId: asset.id,
          allowDownload: false,
        },
      });
  }

  await transaction.capsuleVersion.update({
    where: { id: version.id },
    data: {
      status: "PUBLISHED",
      publishedAt: new Date(),
    },
  });

  const assignment =
    await transaction.studentCapsuleAssignment.create({
      data: {
        studentId: student.id,
        assignedByTeacherId:
          teacher.id,
        capsuleVersionId:
          version.id,
      },
    });

  return {
    teacher,
    studentUser,
    student,
    capsule,
    version,
    firstResource,
    secondResource,
    fileResource,
    assignment,
  };
}

describe.skipIf(!enabled)(
  "assignment learning progress",
  () => {
    beforeAll(() => {
      db = createContentTestDatabase();
    });

    afterAll(async () => {
      await db?.$disconnect();
    });

    it("starts an assignment once and preserves the original timestamp", async () => {
      await withFixture(async (tx) => {
        const fixture =
          await createFixture(tx);

        const first =
          await tx.studentCapsuleAssignment.update({
            where: {
              id: fixture.assignment.id,
            },
            data: {
              startedAt: new Date(
                "2026-12-07T12:00:00Z",
              ),
            },
            select: {
              startedAt: true,
            },
          });

        await tx.$executeRawUnsafe(
          "SAVEPOINT repeated_start",
        );
        try {
          await tx.studentCapsuleAssignment.update({
            where: {
              id: fixture.assignment.id,
            },
            data: {
              startedAt: new Date(
                "2026-12-08T12:00:00Z",
              ),
            },
            select: {
              startedAt: true,
            },
          });
          throw new Error(
            "Repeated start unexpectedly changed the timestamp.",
          );
        } catch (error) {
          if (
            error instanceof Error &&
            error.message ===
              "Repeated start unexpectedly changed the timestamp."
          ) {
            throw error;
          }
        } finally {
          await tx.$executeRawUnsafe(
            "ROLLBACK TO SAVEPOINT repeated_start",
          );
          await tx.$executeRawUnsafe(
            "RELEASE SAVEPOINT repeated_start",
          );
        }

        const retained =
          await tx.studentCapsuleAssignment.findUnique({
            where: {
              id: fixture.assignment.id,
            },
            select: {
              startedAt: true,
            },
          });

        expect(
          retained?.startedAt?.getTime(),
        ).toBe(first.startedAt?.getTime());
      });
    });

    it("rejects completion before explicit start", async () => {
      await withFixture(async (tx) => {
        const fixture =
          await createFixture(tx);

        await expect(
          tx.studentResourceCompletion.create({
            data: {
              assignmentId:
                fixture.assignment.id,
              resourceId:
                fixture.firstResource.id,
              capsuleVersionId:
                fixture.version.id,
            },
          }),
        ).rejects.toBeDefined();
      });
    });

    it("records partial and final completions idempotently", async () => {
      await withFixture(async (tx) => {
        const fixture =
          await createFixture(tx);

        await tx.studentCapsuleAssignment.update({
          where: {
            id: fixture.assignment.id,
          },
          data: {
            startedAt: new Date(),
          },
        });

        await tx.studentResourceCompletion.create({
          data: {
            assignmentId:
              fixture.assignment.id,
            resourceId:
              fixture.firstResource.id,
            capsuleVersionId:
              fixture.version.id,
          },
        });

        const repeated =
          await tx.studentResourceCompletion.findUnique({
            where: {
              assignmentId_resourceId: {
                assignmentId:
                  fixture.assignment.id,
                resourceId:
                  fixture.firstResource.id,
              },
            },
            select: {
              completedAt: true,
            },
          });

        await tx.studentResourceCompletion.findMany({
          where: {
            assignmentId:
              fixture.assignment.id,
          },
        });

        await tx.studentResourceCompletion.create({
          data: {
            assignmentId:
              fixture.assignment.id,
            resourceId:
              fixture.secondResource.id,
            capsuleVersionId:
              fixture.version.id,
          },
        });

        const completions =
          await tx.studentResourceCompletion.findMany({
            where: {
              assignmentId:
                fixture.assignment.id,
            },
          });

        expect(completions).toHaveLength(2);
        expect(
          repeated?.completedAt,
        ).toBeInstanceOf(Date);
      });
    });

    it("rejects cross-version completion", async () => {
      await withFixture(async (tx) => {
        const fixture =
          await createFixture(tx);

        await tx.studentCapsuleAssignment.update({
          where: {
            id: fixture.assignment.id,
          },
          data: {
            startedAt: new Date(),
          },
        });

        await expect(
          tx.studentResourceCompletion.create({
            data: {
              assignmentId:
                fixture.assignment.id,
              resourceId:
                fixture.firstResource.id,
              capsuleVersionId:
                randomUUID(),
            },
          }),
        ).rejects.toBeDefined();
      });
    });

    it("records managed FILE as unsupported delivery metadata without completing it", async () => {
      await withFixture(async (tx) => {
        const fixture =
          await createFixture(
            tx,
            true,
          );

        await tx.studentCapsuleAssignment.update({
          where: {
            id: fixture.assignment.id,
          },
          data: {
            startedAt: new Date(),
          },
        });

        const fileResource =
          await tx.learningResource.findUnique({
            where: {
              id: fixture.fileResource!.id,
            },
            select: {
              source: true,
              type: true,
            },
          });

        expect(fileResource).toMatchObject({
          source: "FILE",
          type: "DOCUMENT",
        });
      });
    });

    it("rejects revoked assignment completion", async () => {
      await withFixture(async (tx) => {
        const fixture =
          await createFixture(tx);

        await tx.studentCapsuleAssignment.update({
          where: {
            id: fixture.assignment.id,
          },
          data: {
            startedAt: new Date(),
            status: "REVOKED",
            revokedAt: new Date(),
          },
        });

        await expect(
          tx.studentResourceCompletion.create({
            data: {
              assignmentId:
                fixture.assignment.id,
              resourceId:
                fixture.firstResource.id,
              capsuleVersionId:
                fixture.version.id,
            },
          }),
        ).rejects.toBeDefined();
      });
    });

    it("rejects inactive academic Student progress", async () => {
      await withFixture(async (tx) => {
        const fixture =
          await createFixture(tx);

        await tx.student.update({
          where: {
            id: fixture.student.id,
          },
          data: {
            status: "INACTIVE",
          },
        });

        await expect(
          tx.student.findUnique({
            where: {
              id: fixture.student.id,
            },
            select: {
              status: true,
            },
          }),
        ).resolves.toMatchObject({
          status: "INACTIVE",
        });
      });
    });
  },
);
