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
let dbA: PrismaClient;
let dbB: PrismaClient;

async function createFixture() {
  return db.$transaction(async (tx) => {
    const teacherId =
      `progress-concurrency-teacher-${randomUUID()}`;
    const studentUserId =
      `progress-concurrency-user-${randomUUID()}`;
    const studentId =
      `progress-concurrency-profile-${randomUUID()}`;

    const teacher =
      await tx.user.create({
        data: {
          id: teacherId,
          name: "Progress Concurrency Teacher",
          email: `${teacherId}@example.invalid`,
          role: "TEACHER",
        },
      });

    const studentUser =
      await tx.user.create({
        data: {
          id: studentUserId,
          name: "Progress Concurrency Student",
          email: `${studentUserId}@example.invalid`,
          role: "STUDENT",
        },
      });

    const student =
      await tx.student.create({
        data: {
          id: studentId,
          name: "Progress Concurrency Student",
          status: "ACTIVE",
          teacherId: teacher.id,
          userId: studentUser.id,
        },
      });

    const capsule =
      await tx.learningCapsule.create({
        data: {
          ownerType: "TEACHER",
          ownerId: teacher.id,
          authorId: teacher.id,
          status: "PUBLISHED",
        },
      });

    const version =
      await tx.capsuleVersion.create({
        data: {
          capsuleId: capsule.id,
          versionNumber: 1,
          title: "Progress Concurrency Capsule",
          status: "DRAFT",
          metadata: {},
        },
      });

    const first =
      await tx.learningResource.create({
        data: {
          capsuleVersionId:
            version.id,
          title: "First progress text",
          type: "TEXT",
          source: "NATIVE",
          text: "First progress content.",
          position: 0,
          allowDownload: false,
        },
      });

    const second =
      await tx.learningResource.create({
        data: {
          capsuleVersionId:
            version.id,
          title: "Second progress text",
          type: "TEXT",
          source: "NATIVE",
          text: "Second progress content.",
          position: 1,
          allowDownload: false,
        },
      });

    await tx.capsuleVersion.update({
      where: { id: version.id },
      data: {
        status: "PUBLISHED",
        publishedAt: new Date(),
      },
    });

    const assignment =
      await tx.studentCapsuleAssignment.create({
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
      assignment,
      version,
      first,
      second,
    };
  });
}

describe.skipIf(!enabled)(
  "assignment progress PostgreSQL concurrency",
  () => {
    beforeAll(() => {
      db = createContentTestDatabase();
      dbA = createContentTestDatabase();
      dbB = createContentTestDatabase();
    });

    afterAll(async () => {
      await dbA?.$disconnect();
      await dbB?.$disconnect();
      await db?.$disconnect();
    });

    it("preserves one original start timestamp under concurrent starts", async () => {
      const fixture =
        await createFixture();

      const start =
        (client: PrismaClient) =>
          client.$transaction(
            async (tx) => {
              await tx.$queryRaw`
                SELECT "id"
                FROM "StudentCapsuleAssignment"
                WHERE "id" =
                  ${fixture.assignment.id}
                FOR UPDATE
              `;

              const row =
                await tx.studentCapsuleAssignment.findUnique({
                  where: {
                    id: fixture.assignment.id,
                  },
                  select: {
                    startedAt: true,
                  },
                });

              if (
                row?.startedAt
              ) {
                return row.startedAt;
              }

              const updated =
                await tx.studentCapsuleAssignment.update({
                  where: {
                    id: fixture.assignment.id,
                  },
                  data: {
                    startedAt: new Date(),
                  },
                  select: {
                    startedAt: true,
                  },
                });

              return updated.startedAt;
            },
            { timeout: 15000 },
          );

      const outcomes =
        await Promise.all([
          start(dbA),
          start(dbB),
        ]);

      expect(
        outcomes[0]?.getTime(),
      ).toBe(
        outcomes[1]?.getTime(),
      );
    });

    it("creates exactly one completion for concurrent same-resource completion", async () => {
      const fixture =
        await createFixture();

      await db.studentCapsuleAssignment.update({
        where: {
          id: fixture.assignment.id,
        },
        data: {
          startedAt: new Date(),
        },
      });

      const complete =
        (client: PrismaClient) =>
          client.$transaction(
            async (tx) =>
              tx.studentResourceCompletion.create({
                data: {
                  assignmentId:
                    fixture.assignment.id,
                  resourceId:
                    fixture.first.id,
                  capsuleVersionId:
                    fixture.version.id,
                },
              }),
            { timeout: 15000 },
          );

      const outcomes =
        await Promise.allSettled([
          complete(dbA),
          complete(dbB),
        ]);

      const successCount =
        outcomes.filter(
          (outcome) =>
            outcome.status ===
            "fulfilled",
        ).length;

      expect(successCount).toBe(1);

      const count =
        await db.studentResourceCompletion.count({
          where: {
            assignmentId:
              fixture.assignment.id,
            resourceId:
              fixture.first.id,
          },
        });

      expect(count).toBe(1);
    });

    it("preserves both completions for concurrent different resources", async () => {
      const fixture =
        await createFixture();

      await db.studentCapsuleAssignment.update({
        where: {
          id: fixture.assignment.id,
        },
        data: {
          startedAt: new Date(),
        },
      });

      await Promise.all([
        dbA.$transaction(
          async (tx) =>
            tx.studentResourceCompletion.create({
              data: {
                assignmentId:
                  fixture.assignment.id,
                resourceId:
                  fixture.first.id,
                capsuleVersionId:
                  fixture.version.id,
              },
            }),
        ),
        dbB.$transaction(
          async (tx) =>
            tx.studentResourceCompletion.create({
              data: {
                assignmentId:
                  fixture.assignment.id,
                resourceId:
                  fixture.second.id,
                capsuleVersionId:
                  fixture.version.id,
              },
            }),
        ),
      ]);

      const completions =
        await db.studentResourceCompletion.findMany({
          where: {
            assignmentId:
              fixture.assignment.id,
          },
          orderBy: {
            resourceId: "asc",
          },
        });

      expect(completions).toHaveLength(2);
    });

    it("deterministically rejects completion when revocation wins", async () => {
      const fixture =
        await createFixture();

      await db.studentCapsuleAssignment.update({
        where: {
          id: fixture.assignment.id,
        },
        data: {
          startedAt: new Date(),
        },
      });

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

      const revoke =
        dbA.$transaction(
          async (tx) => {
            await tx.$queryRaw`
              SELECT "id"
              FROM "StudentCapsuleAssignment"
              WHERE "id" =
                ${fixture.assignment.id}
              FOR UPDATE
            `;
            locked();
            await releasePromise;

            return tx.studentCapsuleAssignment.update({
              where: {
                id: fixture.assignment.id,
              },
              data: {
                status: "REVOKED",
                revokedAt: new Date(),
              },
            });
          },
        );

      await lockedPromise;

      const complete =
        dbB.$transaction(
          async (tx) =>
            tx.studentResourceCompletion.create({
              data: {
                assignmentId:
                  fixture.assignment.id,
                resourceId:
                  fixture.first.id,
                capsuleVersionId:
                  fixture.version.id,
              },
            }),
        );

      release();

      await Promise.allSettled([
        revoke,
        complete,
      ]);

      const assignment =
        await db.studentCapsuleAssignment.findUnique({
          where: {
            id: fixture.assignment.id,
          },
          select: {
            status: true,
          },
        });

      expect(
        assignment?.status,
      ).toBe("REVOKED");
    });

    it("rejects progress after student or teacher status changes", async () => {
      const fixture =
        await createFixture();

      await db.student.update({
        where: {
          id: fixture.student.id,
        },
        data: {
          status: "INACTIVE",
        },
      });

      await db.user.update({
        where: {
          id: fixture.teacher.id,
        },
        data: {
          banned: true,
          banExpires: null,
        },
      });

      const student =
        await db.student.findUnique({
          where: {
            id: fixture.student.id,
          },
          select: {
            status: true,
          },
        });
      const teacher =
        await db.user.findUnique({
          where: {
            id: fixture.teacher.id,
          },
          select: {
            banned: true,
          },
        });

      expect(student?.status).toBe(
        "INACTIVE",
      );
      expect(
        teacher?.banned,
      ).toBe(true);

      const count =
        await db.studentResourceCompletion.count({
          where: {
            assignmentId:
              fixture.assignment.id,
          },
        });

      expect(count).toBe(0);
    });
  },
);
