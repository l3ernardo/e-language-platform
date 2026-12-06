import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireTeacher: vi.fn(),
  requireStudentWorkspaceAccess: vi.fn(),
  transaction: vi.fn(),
  queryRaw: vi.fn(),
  globalLessonFindUnique: vi.fn(),
  globalBookingFindUnique: vi.fn(),
  studentFindUnique: vi.fn(),
  preferencesFindUnique: vi.fn(),
  dateOverrideFindUnique: vi.fn(),
  lessonCreate: vi.fn(),
  lessonFindFirst: vi.fn(),
  lessonUpdateMany: vi.fn(),
  bookingFindUnique: vi.fn(),
  bookingFindFirst: vi.fn(),
  bookingCount: vi.fn(),
  bookingCreate: vi.fn(),
  bookingUpdateMany: vi.fn(),
}));

vi.mock("@/lib/students/require-teacher", () => ({
  requireTeacher: mocks.requireTeacher,
}));

vi.mock("@/lib/students/student-workspace", () => ({
  requireStudentWorkspaceAccess: mocks.requireStudentWorkspaceAccess,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: mocks.transaction,
    lesson: {
      findUnique: mocks.globalLessonFindUnique,
    },
    lessonBooking: {
      findUnique: mocks.globalBookingFindUnique,
    },
  },
}));

import type { Prisma } from "@/app/generated/prisma/client";
import {
  cancelBookingAsTeacher,
  confirmLessonBooking,
  createLesson,
  publishLesson,
  requestLessonBooking,
} from "@/lib/booking/booking-service";

const lessonId = "550e8400-e29b-41d4-a716-446655440001";
const bookingId = "550e8400-e29b-41d4-a716-446655440002";
const studentId = "550e8400-e29b-41d4-a716-446655440003";
const studentUserId = "student-user-1";
const teacherId = "teacher-1";

const lessonStart = new Date();
lessonStart.setUTCDate(lessonStart.getUTCDate() + 14);
lessonStart.setUTCHours(10, 0, 0, 0);
const lessonEnd = new Date(lessonStart.getTime() + 45 * 60 * 1000);
const weekdayNames = [
  "SUNDAY",
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
] as const;
const lessonWeekday = weekdayNames[lessonStart.getUTCDay()];

const lockedLesson = {
  id: lessonId,
  teacherId,
  kind: "INDIVIDUAL",
  status: "PUBLISHED",
  capacity: 1,
  startsAt: lessonStart,
  endsAt: lessonEnd,
  timeZone: "UTC",
  revision: 1,
};

const bookingReference = {
  lessonId,
  studentId,
  lesson: { teacherId },
};

let lockOrder: string[];
let studentStatus: string;
let studentTeacherId: string;
let studentBanned: boolean;
let teacherRole: string;
let teacherBanned: boolean;
let lessonForUpdate = { ...lockedLesson };
let bookingStatus: "REQUESTED" | "CONFIRMED" | "DECLINED" | "CANCELLED";

const transactionClient = {
  $queryRaw: mocks.queryRaw,
  student: {
    findUnique: mocks.studentFindUnique,
  },
  teacherSchedulingPreferences: {
    findUnique: mocks.preferencesFindUnique,
  },
  availabilityDateOverride: {
    findUnique: mocks.dateOverrideFindUnique,
  },
  lesson: {
    create: mocks.lessonCreate,
    findFirst: mocks.lessonFindFirst,
    updateMany: mocks.lessonUpdateMany,
  },
  lessonBooking: {
    findUnique: mocks.bookingFindUnique,
    findFirst: mocks.bookingFindFirst,
    count: mocks.bookingCount,
    create: mocks.bookingCreate,
    updateMany: mocks.bookingUpdateMany,
  },
} as unknown as Prisma.TransactionClient;

beforeEach(() => {
  vi.resetAllMocks();
  lockOrder = [];
  studentStatus = "ACTIVE";
  studentTeacherId = teacherId;
  studentBanned = false;
  teacherRole = "TEACHER";
  teacherBanned = false;
  lessonForUpdate = { ...lockedLesson };
  bookingStatus = "REQUESTED";

  mocks.requireTeacher.mockResolvedValue({ id: teacherId, role: "TEACHER" });
  mocks.requireStudentWorkspaceAccess.mockResolvedValue({
    user: { id: studentUserId, role: "STUDENT" },
    student: { id: studentId, teacherId, status: "ACTIVE" },
  });
  mocks.globalLessonFindUnique.mockResolvedValue({ teacherId });
  mocks.globalBookingFindUnique.mockResolvedValue(bookingReference);
  mocks.studentFindUnique.mockResolvedValue({ userId: studentUserId });
  mocks.preferencesFindUnique.mockResolvedValue({
    id: "preferences-1",
    timeZone: "UTC",
    weeklyIntervals: [
      {
        dayOfWeek: lessonWeekday,
        startMinute: 540,
        endMinute: 660,
      },
    ],
  });
  mocks.dateOverrideFindUnique.mockResolvedValue(null);
  mocks.lessonCreate.mockResolvedValue({ id: lessonId, revision: 0 });
  mocks.lessonFindFirst.mockResolvedValue(null);
  mocks.lessonUpdateMany.mockResolvedValue({ count: 1 });
  mocks.bookingFindUnique.mockResolvedValue(null);
  mocks.bookingFindFirst.mockResolvedValue(null);
  mocks.bookingCount.mockResolvedValue(0);
  mocks.bookingCreate.mockResolvedValue({ id: bookingId });
  mocks.bookingUpdateMany.mockResolvedValue({ count: 1 });
  mocks.queryRaw.mockImplementation(
    (strings: TemplateStringsArray, ...values: unknown[]) => {
      const sql = strings.join("");

      if (sql.includes('FROM "user"')) {
        const id = values[0];
        lockOrder.push(`user:${String(id)}`);

        return Promise.resolve([
          id === teacherId
            ? {
                id: teacherId,
                role: teacherRole,
                banned: teacherBanned,
                banExpires: null,
              }
            : {
                id: studentUserId,
                role: "STUDENT",
                banned: studentBanned,
                banExpires: null,
              },
        ]);
      }

      if (sql.includes('FROM "Student"')) {
        lockOrder.push(`Student:${String(values[0])}`);
        return Promise.resolve([
          {
            id: studentId,
            teacherId: studentTeacherId,
            userId: studentUserId,
            status: studentStatus,
          },
        ]);
      }

      if (sql.includes('FROM "LessonBooking"')) {
        lockOrder.push(`LessonBooking:${String(values[0])}`);
        return Promise.resolve([
          {
            id: bookingId,
            lessonId,
            studentId,
            status: bookingStatus,
          },
        ]);
      }

      if (sql.includes('FROM "Lesson"')) {
        lockOrder.push(`Lesson:${String(values[0])}`);
        return Promise.resolve([lessonForUpdate]);
      }

      throw new Error(`Unexpected locking query: ${sql}`);
    },
  );
  mocks.transaction.mockImplementation(
    async (
      callback: (transaction: Prisma.TransactionClient) => Promise<unknown>,
    ) => callback(transactionClient),
  );
});

describe("booking persistence and authorization", () => {
  it("rechecks teacher role and suspension while holding the account lock", async () => {
    teacherRole = "ADMIN";

    const result = await createLesson({
      title: "Conversation practice",
      kind: "INDIVIDUAL",
      capacity: 1,
      startsAt: lessonStart.toISOString(),
      endsAt: lessonEnd.toISOString(),
    });

    expect(result).toMatchObject({
      success: false,
      reason: "FORBIDDEN",
    });
    expect(mocks.lessonCreate).not.toHaveBeenCalled();
  });

  it("rejects a suspended teacher inside the transaction", async () => {
    teacherBanned = true;

    const result = await createLesson({
      title: "Conversation practice",
      kind: "INDIVIDUAL",
      capacity: 1,
      startsAt: lessonStart.toISOString(),
      endsAt: lessonEnd.toISOString(),
    });

    expect(result).toMatchObject({
      success: false,
      reason: "FORBIDDEN",
    });
    expect(mocks.lessonCreate).not.toHaveBeenCalled();
  });

  it("creates a teacher-owned draft with server-selected timezone", async () => {
    const result = await createLesson({
      title: "Conversation practice",
      kind: "INDIVIDUAL",
      capacity: 1,
      startsAt: lessonStart.toISOString(),
      endsAt: lessonEnd.toISOString(),
      teacherId: "attacker-controlled",
      timeZone: "Pacific/Auckland",
    });

    expect(result).toEqual({
      success: true,
      data: { lessonId, revision: 0 },
    });
    expect(mocks.lessonCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          teacherId,
          timeZone: "UTC",
          status: "DRAFT",
        }),
      }),
    );
  });

  it("publishes a draft only after availability and conflict checks", async () => {
    lessonForUpdate = {
      ...lockedLesson,
      status: "DRAFT",
      revision: 0,
    };

    const result = await publishLesson({ lessonId, revision: 0 });

    expect(result).toEqual({
      success: true,
      data: { lessonId, revision: 1 },
    });
    expect(mocks.lessonUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: "DRAFT", revision: 0 }),
        data: expect.objectContaining({ status: "PUBLISHED" }),
      }),
    );
  });

  it("does not publish a lesson that overlaps another published lesson", async () => {
    lessonForUpdate = {
      ...lockedLesson,
      status: "DRAFT",
      revision: 0,
    };
    mocks.lessonFindFirst.mockResolvedValue({ id: "overlapping-lesson" });

    const result = await publishLesson({ lessonId, revision: 0 });

    expect(result).toMatchObject({
      success: false,
      reason: "CONFLICT",
    });
    expect(mocks.lessonUpdateMany).not.toHaveBeenCalled();
  });

  it("creates a pending request under teacher, student, and lesson locks", async () => {
    const result = await requestLessonBooking({
      lessonId,
      teacherId: "attacker-controlled",
    });

    expect(result).toEqual({
      success: true,
      data: { bookingId, status: "REQUESTED" },
    });
    expect(mocks.bookingCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          lessonId,
          studentId,
          status: "REQUESTED",
        }),
      }),
    );
    expect(mocks.bookingCount).not.toHaveBeenCalled();
    expect(lockOrder).toEqual([
      `user:${teacherId}`,
      `user:${studentUserId}`,
      `Student:${studentId}`,
      `Lesson:${lessonId}`,
    ]);
  });

  it("rejects a student assigned to a different teacher", async () => {
    studentTeacherId = "another-teacher";

    const result = await requestLessonBooking({ lessonId });

    expect(result).toMatchObject({
      success: false,
      reason: "FORBIDDEN",
    });
    expect(mocks.bookingCreate).not.toHaveBeenCalled();
  });

  it("rejects inactive student accounts inside the transaction", async () => {
    studentStatus = "INACTIVE";

    const result = await requestLessonBooking({ lessonId });

    expect(result).toMatchObject({
      success: false,
      reason: "FORBIDDEN",
    });
    expect(mocks.bookingCreate).not.toHaveBeenCalled();
  });

  it("rejects suspended student accounts inside the transaction", async () => {
    studentBanned = true;

    const result = await requestLessonBooking({ lessonId });

    expect(result).toMatchObject({
      success: false,
      reason: "FORBIDDEN",
    });
    expect(mocks.bookingCreate).not.toHaveBeenCalled();
  });

  it("rejects a confirmed student schedule conflict without creating a request", async () => {
    mocks.bookingFindFirst.mockResolvedValue({ id: "existing-booking" });

    const result = await requestLessonBooking({ lessonId });

    expect(result).toMatchObject({
      success: false,
      reason: "CONFLICT",
    });
    expect(mocks.bookingFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: "CONFIRMED" }),
      }),
    );
    expect(mocks.bookingCreate).not.toHaveBeenCalled();
  });

  it("revalidates availability and capacity before confirming a request", async () => {
    mocks.bookingCount.mockResolvedValue(1);
    lessonForUpdate = { ...lockedLesson, kind: "GROUP", capacity: 2 };

    const result = await confirmLessonBooking({ bookingId });

    expect(result).toEqual({
      success: true,
      data: { bookingId, status: "CONFIRMED" },
    });
    expect(mocks.bookingCount).toHaveBeenCalledWith({
      where: { lessonId, status: "CONFIRMED" },
    });
    expect(mocks.bookingUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: "REQUESTED" }),
        data: expect.objectContaining({ status: "CONFIRMED" }),
      }),
    );
    expect(lockOrder).toEqual([
      `user:${teacherId}`,
      `user:${studentUserId}`,
      `Student:${studentId}`,
      `Lesson:${lessonId}`,
      `LessonBooking:${bookingId}`,
    ]);
  });

  it("rechecks date overrides before confirming a request", async () => {
    mocks.dateOverrideFindUnique.mockResolvedValue({
      date: new Date(`${lessonStart.toISOString().slice(0, 10)}T00:00:00.000Z`),
      intervals: [],
    });

    const result = await confirmLessonBooking({ bookingId });

    expect(result).toMatchObject({
      success: false,
      reason: "NOT_AVAILABLE",
    });
    expect(mocks.bookingUpdateMany).not.toHaveBeenCalled();
  });

  it("rechecks teacher conflicts before confirming a request", async () => {
    mocks.lessonFindFirst.mockResolvedValue({ id: "overlapping-lesson" });

    const result = await confirmLessonBooking({ bookingId });

    expect(result).toMatchObject({
      success: false,
      reason: "CONFLICT",
    });
    expect(mocks.bookingUpdateMany).not.toHaveBeenCalled();
  });

  it.each(["CONFIRMED", "DECLINED", "CANCELLED"] as const)(
    "does not confirm a %s request again",
    async (status) => {
      bookingStatus = status;

      const result = await confirmLessonBooking({ bookingId });

      expect(result).toMatchObject({
        success: false,
        reason: "INVALID_TRANSITION",
      });
      expect(mocks.bookingUpdateMany).not.toHaveBeenCalled();
    },
  );

  it("rejects confirmation when group capacity is exhausted", async () => {
    lessonForUpdate = { ...lockedLesson, kind: "GROUP", capacity: 2 };
    mocks.bookingCount.mockResolvedValue(2);

    const result = await confirmLessonBooking({ bookingId });

    expect(result).toMatchObject({ success: false, reason: "FULL" });
    expect(mocks.bookingUpdateMany).not.toHaveBeenCalled();
  });

  it("prevents a teacher from changing another teacher's booking", async () => {
    mocks.globalBookingFindUnique.mockResolvedValue({
      ...bookingReference,
      lesson: { teacherId: "another-teacher" },
    });

    const result = await confirmLessonBooking({ bookingId });

    expect(result).toMatchObject({ success: false, reason: "FORBIDDEN" });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("allows teachers to cancel confirmed bookings only once", async () => {
    bookingStatus = "CONFIRMED";

    const result = await cancelBookingAsTeacher({ bookingId });

    expect(result).toMatchObject({
      success: true,
      data: { bookingId, status: "CANCELLED" },
    });
    expect(mocks.bookingUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: "CONFIRMED" }),
        data: expect.objectContaining({ status: "CANCELLED" }),
      }),
    );
  });
});
