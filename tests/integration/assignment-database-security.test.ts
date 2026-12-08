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

async function createTeacher(
  transaction: Prisma.TransactionClient,
) {
  const id = `assignment-test-${randomUUID()}`;
  return transaction.user.create({
    data: {
      id,
      name: "Assignment Test Teacher",
      email: `${id}@example.invalid`,
      role: "TEACHER",
    },
  });
}

async function createStudent(
  transaction: Prisma.TransactionClient,
  teacherId: string,
) {
  return transaction.student.create({
    data: {
      name: "Assignment Test Student",
      status: "ACTIVE",
      teacherId,
    },
  });
}

async function createFixture(
  transaction: Prisma.TransactionClient,
) {
  const teacher =
    await createTeacher(transaction);
  const student =
    await createStudent(
      transaction,
      teacher.id,
    );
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
        title: "Published assignment",
        status: "DRAFT",
        metadata: {},
      },
    });
  const resource =
    await transaction.learningResource.create({
      data: {
        capsuleVersionId: version.id,
        title: "Required text",
        type: "TEXT",
        source: "NATIVE",
        text: "Read this text.",
        position: 0,
        allowDownload: false,
      },
    });

  await transaction.capsuleVersion.update({
    where: { id: version.id },
    data: {
      status: "PUBLISHED",
      publishedAt: new Date(),
    },
  });
  await transaction.learningCapsule.update({
    where: { id: capsule.id },
    data: { status: "PUBLISHED" },
  });

  return {
    teacher,
    student,
    capsule,
    version,
    resource,
  };
}

describe.skipIf(!enabled)(
  "assignment database security",
  () => {
    beforeAll(() => {
      db = createContentTestDatabase();
    });

    afterAll(async () => {
      await db?.$disconnect();
    });

    it("persists one active assignment and supports reassignment after revocation", async () => {
      await withFixture(async (transaction) => {
        const fixture =
          await createFixture(transaction);

        const assignment =
          await transaction.studentCapsuleAssignment.create({
            data: {
              studentId: fixture.student.id,
              assignedByTeacherId:
                fixture.teacher.id,
              capsuleVersionId:
                fixture.version.id,
              status: "ACTIVE",
            },
          });

        await transaction.$executeRawUnsafe(
          "SAVEPOINT duplicate_assignment",
        );
        try {
          await transaction.studentCapsuleAssignment.create({
            data: {
              studentId: fixture.student.id,
              assignedByTeacherId:
                fixture.teacher.id,
              capsuleVersionId:
                fixture.version.id,
              status: "ACTIVE",
            },
          });
          throw new Error(
            "Duplicate active assignment unexpectedly persisted.",
          );
        } catch (error) {
          if (
            error instanceof Error &&
            error.message ===
              "Duplicate active assignment unexpectedly persisted."
          ) {
            throw error;
          }
        } finally {
          await transaction.$executeRawUnsafe(
            "ROLLBACK TO SAVEPOINT duplicate_assignment",
          );
          await transaction.$executeRawUnsafe(
            "RELEASE SAVEPOINT duplicate_assignment",
          );
        }

        await transaction.studentCapsuleAssignment.update({
          where: { id: assignment.id },
          data: {
            status: "REVOKED",
            revokedAt: new Date(),
          },
        });

        await expect(
          transaction.studentCapsuleAssignment.create({
            data: {
              studentId: fixture.student.id,
              assignedByTeacherId:
                fixture.teacher.id,
              capsuleVersionId:
                fixture.version.id,
              status: "ACTIVE",
            },
          }),
        ).resolves.toBeDefined();
      });
    });

    it("rejects assignment identity mutation and invalid revocation", async () => {
      await withFixture(async (transaction) => {
        const fixture =
          await createFixture(transaction);
        const assignment =
          await transaction.studentCapsuleAssignment.create({
            data: {
              studentId: fixture.student.id,
              assignedByTeacherId:
                fixture.teacher.id,
              capsuleVersionId:
                fixture.version.id,
            },
          });

        await expect(
          transaction.studentCapsuleAssignment.update({
            where: { id: assignment.id },
            data: {
              studentId: randomUUID(),
            },
          }),
        ).rejects.toBeDefined();

        await expect(
          transaction.studentCapsuleAssignment.update({
            where: { id: assignment.id },
            data: {
              status: "REVOKED",
              revokedAt: null,
            },
          }),
        ).rejects.toBeDefined();
      });
    });

    it("enforces completion uniqueness and cross-version integrity", async () => {
      await withFixture(async (transaction) => {
        const fixture =
          await createFixture(transaction);
        const assignment =
          await transaction.studentCapsuleAssignment.create({
            data: {
              studentId: fixture.student.id,
              assignedByTeacherId:
                fixture.teacher.id,
              capsuleVersionId:
                fixture.version.id,
              startedAt: new Date(),
            },
          });

        await transaction.studentResourceCompletion.create({
          data: {
            assignmentId: assignment.id,
            resourceId: fixture.resource.id,
            capsuleVersionId: fixture.version.id,
          },
        });

        await expect(
          transaction.studentResourceCompletion.create({
            data: {
              assignmentId: assignment.id,
              resourceId: fixture.resource.id,
              capsuleVersionId: fixture.version.id,
            },
          }),
        ).rejects.toBeDefined();

        await expect(
          transaction.studentResourceCompletion.create({
            data: {
              assignmentId: assignment.id,
              resourceId: fixture.resource.id,
              capsuleVersionId: randomUUID(),
            },
          }),
        ).rejects.toBeDefined();
      });
    });

    it("rejects deletion of assigned resources and versions", async () => {
      await withFixture(async (transaction) => {
        const fixture =
          await createFixture(transaction);

        await transaction.studentCapsuleAssignment.create({
          data: {
            studentId: fixture.student.id,
            assignedByTeacherId:
              fixture.teacher.id,
            capsuleVersionId:
              fixture.version.id,
          },
        });

        await expect(
          transaction.learningResource.delete({
            where: { id: fixture.resource.id },
          }),
        ).rejects.toBeDefined();

        await expect(
          transaction.capsuleVersion.delete({
            where: { id: fixture.version.id },
          }),
        ).rejects.toBeDefined();

        await expect(
          transaction.studentCapsuleAssignment.deleteMany(),
        ).rejects.toBeDefined();
      });
    });

    it("prepares assignments before academic account activation", async () => {
      await withFixture(async (transaction) => {
        const fixture =
          await createFixture(transaction);

        expect(fixture.student.userId).toBeNull();

        const assignment =
          await transaction.studentCapsuleAssignment.create({
            data: {
              studentId: fixture.student.id,
              assignedByTeacherId:
                fixture.teacher.id,
              capsuleVersionId:
                fixture.version.id,
            },
          });

        expect(assignment.status).toBe("ACTIVE");
      });
    });

    it("rejects inactive student assignment", async () => {
      await withFixture(async (transaction) => {
        const fixture =
          await createFixture(transaction);

        await transaction.student.update({
          where: { id: fixture.student.id },
          data: { status: "INACTIVE" },
        });

        await expect(
          transaction.studentCapsuleAssignment.create({
            data: {
              studentId: fixture.student.id,
              assignedByTeacherId:
                fixture.teacher.id,
              capsuleVersionId:
                fixture.version.id,
            },
          }),
        ).rejects.toBeDefined();
      });
    });

    it("rejects foreign-owner student assignment", async () => {
      await withFixture(async (transaction) => {
        const fixture =
          await createFixture(transaction);

        const otherTeacher =
          await createTeacher(transaction);

        await expect(
          transaction.studentCapsuleAssignment.create({
            data: {
              studentId: fixture.student.id,
              assignedByTeacherId:
                otherTeacher.id,
              capsuleVersionId:
                fixture.version.id,
            },
          }),
        ).rejects.toBeDefined();
      });
    });

    it("isolates assignments across academic Students and current account linkage", async () => {
      await withFixture(async (transaction) => {
        const fixture =
          await createFixture(transaction);
        const firstAccount =
          await transaction.user.create({
            data: {
              id: `linked-student-${randomUUID()}`,
              name: "Linked Student",
              email:
                `linked-student-${randomUUID()}@example.invalid`,
              role: "STUDENT",
            },
          });
        const secondStudent =
          await transaction.student.create({
            data: {
              name: "Other Student",
              status: "ACTIVE",
              teacherId:
                fixture.teacher.id,
              userId: null,
            },
          });

        await transaction.student.update({
          where: {
            id: fixture.student.id,
          },
          data: {
            userId: firstAccount.id,
          },
        });

        const assignment =
          await transaction.studentCapsuleAssignment.create({
            data: {
              studentId:
                fixture.student.id,
              assignedByTeacherId:
                fixture.teacher.id,
              capsuleVersionId:
                fixture.version.id,
            },
          });

        const ownAssignments =
          await transaction.studentCapsuleAssignment.findMany({
            where: {
              studentId:
                fixture.student.id,
              student: {
                userId: firstAccount.id,
              },
            },
          });
        const foreignAssignments =
          await transaction.studentCapsuleAssignment.findMany({
            where: {
              studentId:
                secondStudent.id,
            },
          });

        expect(ownAssignments.map(
          (row) => row.id,
        )).toContain(assignment.id);
        expect(foreignAssignments).toHaveLength(0);

        await transaction.student.update({
          where: {
            id: fixture.student.id,
          },
          data: {
            userId: null,
          },
        });

        const formerAccountAssignments =
          await transaction.studentCapsuleAssignment.findMany({
            where: {
              studentId:
                fixture.student.id,
              student: {
                userId: firstAccount.id,
              },
            },
          });

        expect(
          formerAccountAssignments,
        ).toHaveLength(0);
      });
    });

    it("rejects stale old-version assignment after new publication", async () => {
      await withFixture(async (transaction) => {
        const fixture =
          await createFixture(transaction);

        const newVersion =
          await transaction.capsuleVersion.create({
            data: {
              capsuleId: fixture.capsule.id,
              versionNumber: 2,
              title: "New published assignment",
              status: "DRAFT",
              metadata: {},
            },
          });

        await transaction.learningResource.create({
          data: {
            capsuleVersionId:
              newVersion.id,
            title: "New required text",
            type: "TEXT",
            source: "NATIVE",
            text: "New learning content.",
            position: 0,
            allowDownload: false,
          },
        });

        await transaction.capsuleVersion.update({
          where: { id: newVersion.id },
          data: {
            status: "PUBLISHED",
            publishedAt: new Date(),
          },
        });

        await expect(
          transaction.studentCapsuleAssignment.create({
            data: {
              studentId: fixture.student.id,
              assignedByTeacherId:
                fixture.teacher.id,
              capsuleVersionId:
                fixture.version.id,
            },
          }),
        ).rejects.toBeDefined();
      });
    });

    it("preserves existing assignments after capsule archival", async () => {
      await withFixture(async (transaction) => {
        const fixture =
          await createFixture(transaction);

        const assignment =
          await transaction.studentCapsuleAssignment.create({
            data: {
              studentId: fixture.student.id,
              assignedByTeacherId:
                fixture.teacher.id,
              capsuleVersionId:
                fixture.version.id,
            },
          });

        await transaction.learningCapsule.update({
          where: { id: fixture.capsule.id },
          data: { status: "ARCHIVED" },
        });

        const retained =
          await transaction.studentCapsuleAssignment.findUnique({
            where: { id: assignment.id },
          });

        expect(retained?.id).toBe(
          assignment.id,
        );

        await expect(
          transaction.studentCapsuleAssignment.create({
            data: {
              studentId: fixture.student.id,
              assignedByTeacherId:
                fixture.teacher.id,
              capsuleVersionId:
                fixture.version.id,
            },
          }),
        ).rejects.toBeDefined();
      });
    });

    it("rejects completion history mutation and deletion", async () => {
      await withFixture(async (transaction) => {
        const fixture =
          await createFixture(transaction);
        const assignment =
          await transaction.studentCapsuleAssignment.create({
            data: {
              studentId: fixture.student.id,
              assignedByTeacherId:
                fixture.teacher.id,
              capsuleVersionId:
                fixture.version.id,
              startedAt: new Date(),
            },
          });
        const completion =
          await transaction.studentResourceCompletion.create({
            data: {
              assignmentId: assignment.id,
              resourceId: fixture.resource.id,
              capsuleVersionId: fixture.version.id,
            },
          });

        await expect(
          transaction.studentResourceCompletion.update({
            where: {
              assignmentId_resourceId: {
                assignmentId: completion.assignmentId,
                resourceId: completion.resourceId,
              },
            },
            data: {
              completedAt: new Date(
                "2026-12-08T00:00:00Z",
              ),
            },
          }),
        ).rejects.toBeDefined();

        await expect(
          transaction.studentResourceCompletion.delete({
            where: {
              assignmentId_resourceId: {
                assignmentId: completion.assignmentId,
                resourceId: completion.resourceId,
              },
            },
          }),
        ).rejects.toBeDefined();
      });
    });
  },
);
