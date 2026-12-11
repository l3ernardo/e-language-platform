
import { randomUUID } from "node:crypto";

import { config } from "dotenv";

import {
  afterAll,
  beforeAll,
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
vi.mock("@/lib/auth-authorization", () => ({
  getCurrentUser: async () => ({
    id: context.teacherId,
    role: "TEACHER",
  }),
}));
vi.mock("@/lib/content/asset-upload-policy", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("@/lib/content/asset-upload-policy")
    >();

  return {
    ...actual,
    isDevelopmentAssetAccessEnabled: () => true,
    assertDevelopmentAssetAccess: () => undefined,
  };
});

import {
  associateTranscriptWithLesson,
} from "@/lib/content/managed-asset-service";

import {
  createAssetStorageKey,
} from "@/lib/content/asset-domain";

const enabled =
  process.env.RUN_CONTENT_DB_TESTS === "true";

const runId = randomUUID();

const teacherA = `transcript-teacher-a-${runId}`;
const teacherB = `transcript-teacher-b-${runId}`;
const studentId = `transcript-student-${runId}`;

type LessonKind = "INDIVIDUAL" | "GROUP";

type BookingStatus =
  | "REQUESTED"
  | "CONFIRMED";

async function createAsset(
  ownerId = teacherA,
  status: "PENDING" | "READY" | "FAILED" = "READY",
  resourceType: "DOCUMENT" | "IMAGE" = "DOCUMENT",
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
      originalFilename:
        resourceType === "DOCUMENT"
          ? "transcript.txt"
          : "transcript.png",
      resourceType,
      contentType:
        resourceType === "DOCUMENT"
          ? "text/plain"
          : "image/png",
      sizeBytes: 1024,
      checksumSha256: "a".repeat(64),
      status,
    },
  });
}

async function createLesson(
  teacherId = teacherA,
  options: {
    kind?: LessonKind;
    startsAt?: Date;
    endsAt?: Date;
  } = {},
) {
  const now = Date.now();

  return context.database.lesson.create({
    data: {
      teacherId,
      title: "Transcript integration test",
      kind: options.kind ?? "INDIVIDUAL",
      status: "PUBLISHED",
      capacity: 1,
      startsAt:
        options.startsAt ??
        new Date(now - 2 * 60 * 60 * 1000),
      endsAt:
        options.endsAt ??
        new Date(now - 60 * 60 * 1000),
      timeZone: "America/Sao_Paulo",
    },
  });
}

async function createBooking(
  lessonId: string,
  status: BookingStatus = "CONFIRMED",
) {
  return context.database.lessonBooking.create({
    data: {
      lessonId,
      studentId,
      status,
      requestedAt: new Date(),
      confirmedAt:
        status === "CONFIRMED"
          ? new Date()
          : null,
    },
  });
}

describe.skipIf(!enabled)(
  "Lesson transcript association PostgreSQL integration",
  () => {
    beforeAll(async () => {
      context.database =
        createContentTestDatabase();

      await context.database.$connect();

      await context.database.user.createMany({
        data: [
          {
            id: teacherA,
            name: "Transcript Teacher A",
            email: `${teacherA}@example.invalid`,
            role: "TEACHER",
          },
          {
            id: teacherB,
            name: "Transcript Teacher B",
            email: `${teacherB}@example.invalid`,
            role: "TEACHER",
          },
        ],
      });

      await context.database.student.create({
        data: {
          id: studentId,
          name: "Transcript Test Student",
          teacherId: teacherA,
        },
      });

      context.teacherId = teacherA;
    });

    afterAll(async () => {
      if (!context.database) return;

      const db = context.database;
      const owners = [teacherA, teacherB];

      try {
        await db.$transaction([
          db.lessonTranscript.deleteMany({
            where: {
              OR: [
                {
                  lessonBooking: {
                    lesson: {
                      teacherId: {
                        in: owners,
                      },
                    },
                  },
                },
                {
                  asset: {
                    ownerId: {
                      in: owners,
                    },
                  },
                },
              ],
            },
          }),

          db.lessonBooking.deleteMany({
            where: {
              lesson: {
                teacherId: {
                  in: owners,
                },
              },
            },
          }),

          db.lesson.deleteMany({
            where: {
              teacherId: {
                in: owners,
              },
            },
          }),

          db.student.deleteMany({
            where: {
              id: studentId,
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

    it("creates an association for an eligible individual lesson", async () => {
      context.teacherId = teacherA;

      const asset = await createAsset();
      const lesson = await createLesson();
      const booking = await createBooking(lesson.id);

      const result =
        await associateTranscriptWithLesson(
          asset.id,
          booking.id,
        );

      expect(result).toBeDefined();

      const stored =
        await context.database.lessonTranscript
          .findUnique({
            where: {
              assetId: asset.id,
            },
          });

      expect(stored).toMatchObject({
        assetId: asset.id,
        lessonBookingId: booking.id,
      });
    });

    it("rejects another teacher's asset", async () => {
      context.teacherId = teacherA;

      const asset = await createAsset(teacherB);
      const lesson = await createLesson();
      const booking = await createBooking(lesson.id);

      await expect(
        associateTranscriptWithLesson(
          asset.id,
          booking.id,
        ),
      ).rejects.toBeDefined();
    });

    it("rejects another teacher's lesson", async () => {
      context.teacherId = teacherA;

      const asset = await createAsset();
      const lesson = await createLesson(teacherB);
      const booking = await createBooking(lesson.id);

      await expect(
        associateTranscriptWithLesson(
          asset.id,
          booking.id,
        ),
      ).rejects.toBeDefined();
    });

    it("rejects a booking that is not confirmed", async () => {
      context.teacherId = teacherA;

      const asset = await createAsset();
      const lesson = await createLesson();
      const booking =
        await createBooking(lesson.id, "REQUESTED");

      await expect(
        associateTranscriptWithLesson(
          asset.id,
          booking.id,
        ),
      ).rejects.toBeDefined();
    });

    it("rejects a future lesson", async () => {
      context.teacherId = teacherA;

      const asset = await createAsset();

      const startsAt =
        new Date(Date.now() + 60 * 60 * 1000);

      const endsAt =
        new Date(Date.now() + 2 * 60 * 60 * 1000);

      const lesson = await createLesson(
        teacherA,
        { startsAt, endsAt },
      );

      const booking = await createBooking(lesson.id);

      await expect(
        associateTranscriptWithLesson(
          asset.id,
          booking.id,
        ),
      ).rejects.toBeDefined();
    });

    it("rejects an ongoing lesson", async () => {
      context.teacherId = teacherA;

      const asset = await createAsset();

      const startsAt =
        new Date(Date.now() - 60 * 60 * 1000);

      const endsAt =
        new Date(Date.now() + 60 * 60 * 1000);

      const lesson = await createLesson(
        teacherA,
        { startsAt, endsAt },
      );

      const booking = await createBooking(lesson.id);

      await expect(
        associateTranscriptWithLesson(
          asset.id,
          booking.id,
        ),
      ).rejects.toBeDefined();
    });

    it("rejects a group lesson", async () => {
      context.teacherId = teacherA;

      const asset = await createAsset();

      const lesson = await createLesson(
        teacherA,
        { kind: "GROUP" },
      );

      const booking = await createBooking(lesson.id);

      await expect(
        associateTranscriptWithLesson(
          asset.id,
          booking.id,
        ),
      ).rejects.toBeDefined();
    });

    it("rejects an asset that is not ready", async () => {
      context.teacherId = teacherA;

      const asset =
        await createAsset(
          teacherA,
          "PENDING",
        );

      const lesson = await createLesson();
      const booking = await createBooking(lesson.id);

      await expect(
        associateTranscriptWithLesson(
          asset.id,
          booking.id,
        ),
      ).rejects.toBeDefined();
    });

    it("rejects an asset that is not a document", async () => {
      context.teacherId = teacherA;

      const asset =
        await createAsset(
          teacherA,
          "READY",
          "IMAGE",
        );

      const lesson = await createLesson();
      const booking = await createBooking(lesson.id);

      await expect(
        associateTranscriptWithLesson(
          asset.id,
          booking.id,
        ),
      ).rejects.toBeDefined();
    });

    it("rejects an asset that is already associated", async () => {
      context.teacherId = teacherA;

      const asset = await createAsset();
      const lesson = await createLesson();
      const booking = await createBooking(lesson.id);

      await associateTranscriptWithLesson(
        asset.id,
        booking.id,
      );

      const anotherLesson = await createLesson();
      const anotherBooking =
        await createBooking(anotherLesson.id);

      await expect(
        associateTranscriptWithLesson(
          asset.id,
          anotherBooking.id,
        ),
      ).rejects.toBeDefined();
    });

    it("preserves the uploaded asset when association fails", async () => {
      context.teacherId = teacherA;

      const asset = await createAsset();
      const lesson = await createLesson(teacherB);
      const booking = await createBooking(lesson.id);

      await expect(
        associateTranscriptWithLesson(
          asset.id,
          booking.id,
        ),
      ).rejects.toBeDefined();

      const stored =
        await context.database.managedAsset
          .findUnique({
            where: {
              id: asset.id,
            },
          });

      expect(stored).not.toBeNull();
      expect(stored?.status).toBe("READY");
    });

    it("allows only one association under concurrent requests", async () => {
      context.teacherId = teacherA;

      const asset = await createAsset();
      const lesson = await createLesson();
      const booking = await createBooking(lesson.id);

      const results = await Promise.allSettled([
        associateTranscriptWithLesson(
          asset.id,
          booking.id,
        ),
        associateTranscriptWithLesson(
          asset.id,
          booking.id,
        ),
      ]);

      const stored =
        await context.database.lessonTranscript
          .findMany({
            where: {
              assetId: asset.id,
            },
          });

      expect(stored).toHaveLength(1);

      expect(
        results.filter(
          (result) => result.status === "fulfilled",
        ),
      ).toHaveLength(1);
    });
  },
);
