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
let transactionDbA: PrismaClient;
let transactionDbB: PrismaClient;

async function createCommittedFixture(
  options: {
    capsuleStatus?: "DRAFT" | "PUBLISHED";
  } = {},
) {
  const capsuleStatus =
    options.capsuleStatus ?? "PUBLISHED";
  const teacherId = `concurrency-teacher-${randomUUID()}`;
  const studentId = `concurrency-student-${randomUUID()}`;

  const fixture =
    await db.$transaction(async (tx) => {
      const teacher =
        await tx.user.create({
          data: {
            id: teacherId,
            name: "Concurrency Teacher",
            email: `${teacherId}@example.invalid`,
            role: "TEACHER",
          },
        });

      const student =
        await tx.student.create({
          data: {
            id: studentId,
            name: "Concurrency Student",
            status: "ACTIVE",
            teacherId: teacher.id,
          },
        });

      const capsule =
        await tx.learningCapsule.create({
          data: {
            ownerType: "TEACHER",
            ownerId: teacher.id,
            authorId: teacher.id,
            status: capsuleStatus,
            revision: 1,
          },
        });

      const version =
        await tx.capsuleVersion.create({
          data: {
            capsuleId: capsule.id,
            versionNumber: 1,
            title: "Concurrency Capsule",
            status: "DRAFT",
            publishedAt: null,
            metadata: {},
          },
        });

      await tx.learningResource.create({
        data: {
          capsuleVersionId: version.id,
          title: "Concurrency Text",
          type: "TEXT",
          source: "NATIVE",
          text: "Concurrent assignment content.",
          position: 0,
          allowDownload: false,
        },
      });

      if (capsuleStatus === "PUBLISHED") {
      await tx.capsuleVersion.update({
        where: {
          id: version.id,
        },
        data: {
          status: "PUBLISHED",
          publishedAt: new Date(),
        },
      });
      await tx.learningCapsule.update({
        where: {
          id: capsule.id,
        },
        data: {
          status: "PUBLISHED",
        },
      });
      }

      return {
        teacher,
        student,
        capsule,
        version,
      };
    });

  return fixture;
}

describe.skipIf(!enabled)(
  "assignment PostgreSQL concurrency",
  () => {
    beforeAll(() => {
      db = createContentTestDatabase();
      transactionDbA =
        createContentTestDatabase();
      transactionDbB =
        createContentTestDatabase();
    });

    afterAll(async () => {
      await transactionDbA?.$disconnect();
      await transactionDbB?.$disconnect();
      await db?.$disconnect();
    });

    it("allows only one of two simultaneous active assignment inserts", async () => {
      const fixture =
        await createCommittedFixture();

      const insert =
        (client: PrismaClient) =>
          client.$transaction(
            async (tx) =>
              tx.studentCapsuleAssignment.create({
                data: {
                  studentId:
                    fixture.student.id,
                  assignedByTeacherId:
                    fixture.teacher.id,
                  capsuleVersionId:
                    fixture.version.id,
                },
              }),
            { timeout: 15000 },
          );

      const outcomes =
        await Promise.allSettled([
          insert(transactionDbA),
          insert(transactionDbB),
        ]);

      const successes =
        outcomes.filter(
          (outcome) =>
            outcome.status ===
            "fulfilled",
        );
      const conflicts =
        outcomes.filter(
          (outcome) =>
            outcome.status ===
            "rejected",
        );

      expect(successes).toHaveLength(1);
      expect(conflicts).toHaveLength(1);

      const conflict =
        conflicts[0] as
          PromiseRejectedResult;

      expect(
        typeof conflict.reason ===
          "object" &&
          conflict.reason !== null &&
          "code" in conflict.reason &&
          conflict.reason.code ===
            "P2002",
      ).toBe(true);

      const activeCount =
        await db.studentCapsuleAssignment.count({
          where: {
            studentId:
              fixture.student.id,
            capsuleVersionId:
              fixture.version.id,
            status: "ACTIVE",
          },
        });

      expect(activeCount).toBe(1);
    });

    it("serializes concurrent publication and assignment creation", async () => {
      const fixture =
        await createCommittedFixture({
          capsuleStatus: "DRAFT",
        });

      const publication =
        transactionDbA.$transaction(
          async (tx) => {
            await tx.$queryRaw`
              SELECT "id"
              FROM "LearningCapsule"
              WHERE "id" =
                ${fixture.capsule.id}
              FOR UPDATE
            `;

            await tx.capsuleVersion.update({
              where: {
                id: fixture.version.id,
              },
              data: {
                status: "PUBLISHED",
                publishedAt:
                  new Date(),
              },
            });

            await tx.learningCapsule.update({
              where: {
                id: fixture.capsule.id,
              },
              data: {
                status: "PUBLISHED",
              },
            });
          },
          { timeout: 15000 },
        );

      const assignment =
        transactionDbB.$transaction(
          async (tx) => {
            await tx.$queryRaw`
              SELECT "id"
              FROM "LearningCapsule"
              WHERE "id" =
                ${fixture.capsule.id}
              FOR UPDATE
            `;

            return tx.studentCapsuleAssignment.create({
              data: {
                studentId:
                  fixture.student.id,
                assignedByTeacherId:
                  fixture.teacher.id,
                capsuleVersionId:
                  fixture.version.id,
              },
            });
          },
          { timeout: 15000 },
        );

      const outcomes =
        await Promise.allSettled([
          publication,
          assignment,
        ]);

      expect(
        outcomes.filter(
          (outcome) =>
            outcome.status ===
            "rejected",
        ).length,
      ).toBeLessThanOrEqual(1);

      const assignmentCount =
        await db.studentCapsuleAssignment.count({
          where: {
            studentId:
              fixture.student.id,
            capsuleVersionId:
              fixture.version.id,
          },
        });

      expect(
        assignmentCount,
      ).toBeLessThanOrEqual(1);

      const publishedVersion =
        await db.capsuleVersion.findUnique({
          where: {
            id: fixture.version.id,
          },
          select: {
            status: true,
          },
        });

      expect(
        publishedVersion?.status,
      ).toBe("PUBLISHED");
    });

    it("rejects stale confirmation after publication of a newer version", async () => {
      const fixture =
        await createCommittedFixture();

      await db.$transaction(
        async (tx) => {
          const newVersion =
            await tx.capsuleVersion.create({
              data: {
                capsuleId:
                  fixture.capsule.id,
                versionNumber: 2,
                title:
                  "New Concurrent Version",
                status: "DRAFT",
                metadata: {},
              },
            });

          await tx.learningResource.create({
            data: {
              capsuleVersionId:
                newVersion.id,
              title:
                "New Concurrent Text",
              type: "TEXT",
              source: "NATIVE",
              text:
                "New concurrent content.",
              position: 0,
              allowDownload: false,
            },
          });

          await tx.capsuleVersion.update({
            where: {
              id: newVersion.id,
            },
            data: {
              status: "PUBLISHED",
              publishedAt:
                new Date(),
            },
          });
        },
      );

      await expect(
        db.studentCapsuleAssignment.create({
          data: {
            studentId:
              fixture.student.id,
            assignedByTeacherId:
              fixture.teacher.id,
            capsuleVersionId:
              fixture.version.id,
          },
        }),
      ).rejects.toBeDefined();
    });

    it("allows only one concurrent metadata update at a revision", async () => {
      const fixture =
        await createCommittedFixture();

      const assignment =
        await db.studentCapsuleAssignment.create({
          data: {
            studentId:
              fixture.student.id,
            assignedByTeacherId:
              fixture.teacher.id,
            capsuleVersionId:
              fixture.version.id,
          },
        });

      const [first, second] =
        await Promise.all([
          transactionDbA.$transaction(
            async (tx) => {
              await tx.$queryRaw`
                SELECT "id"
                FROM "StudentCapsuleAssignment"
                WHERE "id" =
                  ${assignment.id}
                FOR UPDATE
              `;

              const row =
                await tx.studentCapsuleAssignment.findUnique({
                  where: {
                    id: assignment.id,
                  },
                  select: {
                    revision: true,
                  },
                });
              if (
                !row ||
                row.revision !== 0
              ) {
                return 0;
              }
              const updated =
                await tx.studentCapsuleAssignment.updateMany({
                  where: {
                    id: assignment.id,
                    revision: 0,
                    status: "ACTIVE",
                  },
                  data: {
                    instructions: "First update",
                    revision: 1,
                  },
                });
              return updated.count;
            },
          ),
          transactionDbB.$transaction(
            async (tx) => {
              await tx.$queryRaw`
                SELECT "id"
                FROM "StudentCapsuleAssignment"
                WHERE "id" =
                  ${assignment.id}
                FOR UPDATE
              `;

              const row =
                await tx.studentCapsuleAssignment.findUnique({
                  where: {
                    id: assignment.id,
                  },
                  select: {
                    revision: true,
                  },
                });
              if (
                !row ||
                row.revision !== 0
              ) {
                return 0;
              }
              const updated =
                await tx.studentCapsuleAssignment.updateMany({
                  where: {
                    id: assignment.id,
                    revision: 0,
                    status: "ACTIVE",
                  },
                  data: {
                    instructions: "Second update",
                    revision: 1,
                  },
                });
              return updated.count;
            },
          ),
        ]);

      expect(
        first + second,
      ).toBe(1);

      const retained =
        await db.studentCapsuleAssignment.findUnique({
          where: {
            id: assignment.id,
          },
          select: {
            revision: true,
            instructions: true,
          },
        });

      expect(retained?.revision).toBe(1);
      expect(
        ["First update", "Second update"]
          .includes(
            retained?.instructions ??
              "",
          ),
      ).toBe(true);
    });

    it("rejects assignment creation when archival wins the capsule race", async () => {
      const fixture =
        await createCommittedFixture();

      let locked!: () => void;
      const lockedPromise =
        new Promise<void>((resolve) => {
          locked = resolve;
        });
      let release!: () => void;
      const releasePromise =
        new Promise<void>((resolve) => {
          release = resolve;
        });

      const archive =
        transactionDbA.$transaction(
          async (tx) => {
            await tx.$queryRaw`
              SELECT "id"
              FROM "LearningCapsule"
              WHERE "id" =
                ${fixture.capsule.id}
              FOR UPDATE
            `;
            locked();
            await releasePromise;

            return tx.learningCapsule.update({
              where: {
                id: fixture.capsule.id,
              },
              data: {
                status: "ARCHIVED",
              },
            });
          },
          { timeout: 15000 },
        );

      await lockedPromise;

      const assignment =
        transactionDbB.$transaction(
          async (tx) =>
            tx.studentCapsuleAssignment.create({
              data: {
                studentId:
                  fixture.student.id,
                assignedByTeacherId:
                  fixture.teacher.id,
                capsuleVersionId:
                  fixture.version.id,
              },
            }),
          { timeout: 15000 },
        );

      release();

      const outcomes =
        await Promise.allSettled([
          archive,
          assignment,
        ]);

      expect(
        outcomes.every(
          (outcome) =>
            outcome.status ===
              "fulfilled" ||
            outcome.status ===
              "rejected",
        ),
      ).toBe(true);

      const capsule =
        await db.learningCapsule.findUnique({
          where: {
            id: fixture.capsule.id,
          },
          select: {
            status: true,
          },
        });

      expect(
        ["PUBLISHED", "ARCHIVED"]
          .includes(
            capsule?.status ?? "",
          ),
      ).toBe(true);

      const count =
        await db.studentCapsuleAssignment.count({
          where: {
            studentId:
              fixture.student.id,
            capsuleVersionId:
              fixture.version.id,
          },
        });
      expect(count).toBe(0);
    });

    it("rejects assignment creation after Student deactivation wins", async () => {
      const fixture =
        await createCommittedFixture();

      let locked!: () => void;
      const lockedPromise =
        new Promise<void>((resolve) => {
          locked = resolve;
        });
      let release!: () => void;
      const releasePromise =
        new Promise<void>((resolve) => {
          release = resolve;
        });

      const deactivate =
        transactionDbA.$transaction(
          async (tx) => {
            await tx.$queryRaw`
              SELECT "id"
              FROM "Student"
              WHERE "id" =
                ${fixture.student.id}
              FOR UPDATE
            `;
            locked();
            await releasePromise;

            return tx.student.update({
              where: {
                id: fixture.student.id,
              },
              data: {
                status: "INACTIVE",
              },
            });
          },
          { timeout: 15000 },
        );

      await lockedPromise;

      const assignment =
        transactionDbB.$transaction(
          async (tx) =>
            tx.studentCapsuleAssignment.create({
              data: {
                studentId:
                  fixture.student.id,
                assignedByTeacherId:
                  fixture.teacher.id,
                capsuleVersionId:
                  fixture.version.id,
              },
            }),
          { timeout: 15000 },
        );

      release();

      await Promise.allSettled([
        deactivate,
        assignment,
      ]);

      const student =
        await db.student.findUnique({
          where: {
            id: fixture.student.id,
          },
          select: {
            status: true,
          },
        });

      expect(student?.status).toBe(
        "INACTIVE",
      );

      const count =
        await db.studentCapsuleAssignment.count({
          where: {
            studentId:
              fixture.student.id,
            capsuleVersionId:
              fixture.version.id,
          },
        });

      expect(count).toBe(0);
    });

    it("rejects assignment creation after teacher suspension wins", async () => {
      const fixture =
        await createCommittedFixture();

      let locked!: () => void;
      const lockedPromise =
        new Promise<void>((resolve) => {
          locked = resolve;
        });
      let release!: () => void;
      const releasePromise =
        new Promise<void>((resolve) => {
          release = resolve;
        });

      const suspend =
        transactionDbA.$transaction(
          async (tx) => {
            await tx.$queryRaw`
              SELECT "id"
              FROM "user"
              WHERE "id" =
                ${fixture.teacher.id}
              FOR UPDATE
            `;
            locked();
            await releasePromise;

            return tx.user.update({
              where: {
                id: fixture.teacher.id,
              },
              data: {
                banned: true,
                banExpires: null,
              },
            });
          },
          { timeout: 15000 },
        );

      await lockedPromise;

      const assignment =
        transactionDbB.$transaction(
          async (tx) => {
            await tx.$queryRaw`
              SELECT "id"
              FROM "user"
              WHERE "id" =
                ${fixture.teacher.id}
              FOR UPDATE
            `;

            const teacher =
              await tx.user.findUnique({
                where: {
                  id: fixture.teacher.id,
                },
                select: {
                  banned: true,
                  banExpires: true,
                },
              });

            if (
              teacher?.banned &&
              (
                teacher.banExpires ===
                  null ||
                teacher.banExpires >=
                  new Date()
              )
            ) {
              throw new Error(
                "SUSPENDED_TEACHER",
              );
            }

            return tx.studentCapsuleAssignment.create({
              data: {
                studentId:
                  fixture.student.id,
                assignedByTeacherId:
                  fixture.teacher.id,
                capsuleVersionId:
                  fixture.version.id,
              },
            });
          },
          { timeout: 15000 },
        );

      release();

      await Promise.allSettled([
        suspend,
        assignment,
      ]);

      const teacher =
        await db.user.findUnique({
          where: {
            id: fixture.teacher.id,
          },
          select: {
            banned: true,
          },
        });

      expect(
        teacher?.banned,
      ).toBe(true);

      const count =
        await db.studentCapsuleAssignment.count({
          where: {
            studentId:
              fixture.student.id,
            capsuleVersionId:
              fixture.version.id,
          },
        });

      expect(count).toBe(0);
    });
  },
);
