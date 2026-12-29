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
  bookingFindMany: vi.fn(),
  bookingCount: vi.fn(),
  bookingCreate: vi.fn(),
  bookingUpdateMany: vi.fn(),
  absenceReviewFindUnique: vi.fn(),
  absenceReviewCreate: vi.fn(),
  lessonMeetingCreate: vi.fn(),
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

import type { Prisma } from "@/generated/prisma/client";
import {
  assignLessonStudents,
  cancelBookingAsTeacher,
  cancelBookingAsStudent,
  notifyAbsenceAsStudent,
  reviewLessonAbsence,
  confirmLessonBooking,
  declineLessonBooking,
  createLesson,
  createConfirmedLesson,
  publishLesson,
  requestLessonBooking,
  requestStudentBookingSlot,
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
let lessonForUpdate: typeof lockedLesson & { createdFromStudentBooking?: boolean } = { ...lockedLesson };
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
  lessonMeeting: {
    create: mocks.lessonMeetingCreate,
  },
  lessonAbsenceReview: { findUnique: mocks.absenceReviewFindUnique, create: mocks.absenceReviewCreate },
  lessonBooking: {
    findUnique: mocks.bookingFindUnique,
    findFirst: mocks.bookingFindFirst,
    findMany: mocks.bookingFindMany,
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
  mocks.lessonMeetingCreate.mockResolvedValue({ id: "meeting-1" });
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


describe("teacher-confirmed lesson creation", () => {
  const meetingUrl = "https://meet.google.com/abc-defg-hij";

  function prepareLessonCreate() {
    mocks.lessonCreate.mockImplementation(async ({ data }) => ({
      id: lessonId,
      teacherId: data.teacherId,
      kind: data.kind,
      status: "DRAFT",
      capacity: data.capacity,
      startsAt: data.startsAt,
      endsAt: data.endsAt,
      timeZone: data.timeZone,
      revision: 0,
    }));
  }

  it("creates the lesson, meeting and confirmed participant in one transaction", async () => {
    prepareLessonCreate();

    const result = await createConfirmedLesson({
      title: "Conversation practice",
      kind: "INDIVIDUAL",
      capacity: 1,
      startsAt: lessonStart.toISOString(),
      durationMinutes: 45,
      studentIds: [studentId],
      meetingUrl,
    });

    expect(result).toEqual({
      success: true,
      data: { lessonId, revision: 1, bookingIds: [bookingId] },
    });
    expect(mocks.lessonMeetingCreate).toHaveBeenCalledWith({
      data: { lessonId, meetingUrl },
    });
    expect(mocks.bookingCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          lessonId,
          studentId,
          status: "CONFIRMED",
        }),
      }),
    );
    expect(mocks.lessonUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: "DRAFT" }),
        data: expect.objectContaining({ status: "PUBLISHED" }),
      }),
    );
  });

  it("rejects a start time that is not on a ten-minute boundary", async () => {
    const result = await createConfirmedLesson({
      title: "Conversation practice",
      kind: "INDIVIDUAL",
      capacity: 1,
      startsAt: new Date(lessonStart.getTime() + 5 * 60_000).toISOString(),
      durationMinutes: 45,
      studentIds: [studentId],
      meetingUrl,
    });

    expect(result).toMatchObject({ success: false, reason: "VALIDATION" });
    expect(mocks.lessonCreate).not.toHaveBeenCalled();
  });

  it("rejects lessons with less than thirty minutes of teacher notice", async () => {
    const startsAt = new Date(Date.now() + 20 * 60_000);
    const result = await createConfirmedLesson({
      title: "Conversation practice",
      kind: "INDIVIDUAL",
      capacity: 1,
      startsAt: startsAt.toISOString(),
      durationMinutes: 30,
      studentIds: [studentId],
      meetingUrl,
    });

    expect(result).toMatchObject({ success: false, reason: "INVALID_TRANSITION" });
    expect(mocks.lessonCreate).not.toHaveBeenCalled();
  });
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

  it("releases a student-requested slot when the teacher declines its only request", async () => {
    lessonForUpdate = { ...lockedLesson, createdFromStudentBooking: true };
    bookingStatus = "REQUESTED";
    mocks.bookingCount.mockResolvedValue(0);

    const result = await declineLessonBooking({ bookingId, reason: "Unavailable" });

    expect(result).toMatchObject({ success: true, data: { status: "DECLINED" } });
    expect(mocks.lessonUpdateMany).toHaveBeenCalledWith({
      where: { id: lessonId, teacherId, status: "PUBLISHED", revision: lockedLesson.revision },
      data: { status: "CANCELLED", cancelledAt: expect.any(Date), revision: { increment: 1 } },
    });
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

  it("creates an individual lesson and pending booking using the teacher's configured duration", async () => {
    mocks.preferencesFindUnique.mockResolvedValue({
      id: "preferences-1",
      timeZone: "UTC",
      individualLessonDurationMinutes: 45,
      weeklyIntervals: [{ dayOfWeek: lessonWeekday, startMinute: 540, endMinute: 660 }],
    });
    mocks.lessonCreate.mockImplementation(async ({ data }) => ({
      id: lessonId,
      teacherId: data.teacherId,
      kind: data.kind,
      status: "DRAFT",
      capacity: data.capacity,
      startsAt: data.startsAt,
      endsAt: data.endsAt,
      timeZone: data.timeZone,
      revision: 0,
    }));

    const result = await requestStudentBookingSlot({ startsAt: lessonStart.toISOString() });

    expect(result).toEqual({ success: true, data: { lessonId, bookingId, status: "REQUESTED" } });
    expect(mocks.lessonCreate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        teacherId,
        title: "Individual lesson",
        kind: "INDIVIDUAL",
        capacity: 1,
        startsAt: lessonStart,
        endsAt: new Date(lessonStart.getTime() + 45 * 60_000),
        timeZone: "UTC",
        status: "DRAFT",
        createdFromStudentBooking: true,
      }),
    }));
    expect(mocks.bookingCreate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ lessonId, studentId, status: "REQUESTED" }),
    }));
    expect(mocks.lessonUpdateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ id: lessonId, status: "DRAFT" }),
      data: expect.objectContaining({ status: "PUBLISHED" }),
    }));
  });

  it("does not create a booking when the teacher has not configured a duration", async () => {
    mocks.preferencesFindUnique.mockResolvedValue({
      id: "preferences-1", timeZone: "UTC", individualLessonDurationMinutes: null,
      weeklyIntervals: [{ dayOfWeek: lessonWeekday, startMinute: 540, endMinute: 660 }],
    });

    const result = await requestStudentBookingSlot({ startsAt: lessonStart.toISOString() });
    expect(result).toMatchObject({ success: false, reason: "DURATION_NOT_CONFIGURED" });
    expect(mocks.lessonCreate).not.toHaveBeenCalled();
  });

  it("rejects group lessons in the individual-only student booking release", async () => {
    lessonForUpdate = { ...lockedLesson, kind: "GROUP" };
    const result = await requestLessonBooking({ lessonId });
    expect(result).toMatchObject({ success: false, reason: "INVALID_TRANSITION" });
    expect(mocks.bookingCreate).not.toHaveBeenCalled();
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

  it("expires a pending request at the exact three-hour deadline, without confirming it", async () => {
    const now = new Date();
    vi.useFakeTimers();
    vi.setSystemTime(now);
    try {
      const startsAt = new Date(now.getTime() + 3 * 60 * 60_000);
      lessonForUpdate = { ...lockedLesson, startsAt, endsAt: new Date(startsAt.getTime() + 45 * 60_000), createdFromStudentBooking: true };
      mocks.bookingFindMany.mockResolvedValue([{ id: bookingId, lessonId }]);
      const result = await confirmLessonBooking({ bookingId });
      expect(result).toMatchObject({ success: false, reason: "INVALID_TRANSITION" });
      expect(mocks.bookingUpdateMany).toHaveBeenCalledWith(expect.objectContaining({
        data: { status: "CANCELLED", expiredAt: now, cancelledAt: now },
      }));
      expect(mocks.lessonUpdateMany).toHaveBeenCalledWith(expect.objectContaining({
        where: expect.objectContaining({ createdFromStudentBooking: true, bookings: { none: { status: { in: ["REQUESTED", "CONFIRMED"] } } } }),
        data: expect.objectContaining({ status: "CANCELLED" }),
      }));
    } finally { vi.useRealTimers(); }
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

describe("direct teacher participant assignment", () => {
  const input = { lessonId, revision: 1, studentIds: [studentId] };

  function expectNoBookingWrites() {
    expect(mocks.bookingCreate).not.toHaveBeenCalled();
    expect(mocks.bookingUpdateMany).not.toHaveBeenCalled();
  }

  it("creates a confirmed individual booking", async () => {
    expect(await assignLessonStudents(input)).toEqual({
      success: true,
      data: { lessonId, revision: 2, bookingIds: [bookingId], confirmedCount: 1 },
    });
    expect(mocks.bookingCreate).toHaveBeenCalledWith({
      data: { lessonId, studentId, status: "CONFIRMED", confirmedAt: expect.any(Date) },
      select: { id: true },
    });
    expect(mocks.transaction).toHaveBeenCalledTimes(1);
  });

  it("locks teacher, student and lesson in order", async () => {
    expect((await assignLessonStudents(input)).success).toBe(true);
    expect(lockOrder).toEqual([
      `user:${teacherId}`, `user:${studentUserId}`, `Student:${studentId}`, `Lesson:${lessonId}`,
    ]);
  });

  it("increments the lesson revision after assignment", async () => {
    expect((await assignLessonStudents(input)).success).toBe(true);
    expect(mocks.lessonUpdateMany).toHaveBeenCalledWith({
      where: { id: lessonId, teacherId, revision: 1, status: "PUBLISHED" },
      data: { revision: { increment: 1 } },
    });
  });

  it("confirms an existing pending request", async () => {
    mocks.bookingFindUnique.mockResolvedValue({ id: bookingId });
    bookingStatus = "REQUESTED";
    expect((await assignLessonStudents(input)).success).toBe(true);
    expect(mocks.bookingUpdateMany).toHaveBeenCalledWith({
      where: { id: bookingId, lessonId, studentId, status: "REQUESTED" },
      data: { status: "CONFIRMED", confirmedAt: expect.any(Date) },
    });
    expect(mocks.bookingCreate).not.toHaveBeenCalled();
  });

  it("rejects an existing confirmed booking", async () => {
    lessonForUpdate = { ...lockedLesson, kind: "GROUP", capacity: 4 };
    mocks.bookingCount.mockResolvedValue(1);
    mocks.bookingFindUnique.mockResolvedValue({ id: bookingId });
    bookingStatus = "CONFIRMED";
    expect(await assignLessonStudents(input)).toMatchObject({ success: false, reason: "ALREADY_EXISTS" });
    expectNoBookingWrites();
  });

  it.each(["DECLINED", "CANCELLED"] as const)("rejects an existing %s booking", async (status) => {
    mocks.bookingFindUnique.mockResolvedValue({ id: bookingId });
    bookingStatus = status;
    expect(await assignLessonStudents(input)).toMatchObject({ success: false, reason: "INVALID_TRANSITION" });
    expectNoBookingWrites();
  });

  it("rejects assignment when capacity is exhausted", async () => {
    mocks.bookingCount.mockResolvedValue(1);
    expect(await assignLessonStudents(input)).toMatchObject({ success: false, reason: "FULL" });
    expectNoBookingWrites();
  });

  it("allows assignment when group capacity remains", async () => {
    lessonForUpdate = { ...lockedLesson, kind: "GROUP", capacity: 4 };
    mocks.bookingCount.mockResolvedValue(2);
    expect(await assignLessonStudents(input)).toMatchObject({ success: true, data: { confirmedCount: 3 } });
  });

  it("rejects a student owned by another teacher", async () => {
    studentTeacherId = "another-teacher";
    expect(await assignLessonStudents(input)).toMatchObject({ success: false, reason: "FORBIDDEN" });
    expectNoBookingWrites();
  });

  it("rejects inactive students", async () => {
    studentStatus = "INACTIVE";
    expect(await assignLessonStudents(input)).toMatchObject({ success: false, reason: "FORBIDDEN" });
    expectNoBookingWrites();
  });

  it("rejects suspended student accounts", async () => {
    studentBanned = true;
    expect(await assignLessonStudents(input)).toMatchObject({ success: false, reason: "FORBIDDEN" });
    expectNoBookingWrites();
  });

  it("rejects suspended teacher accounts", async () => {
    teacherBanned = true;
    expect(await assignLessonStudents(input)).toMatchObject({ success: false, reason: "FORBIDDEN" });
    expectNoBookingWrites();
  });

  it("rejects a teacher scheduling conflict", async () => {
    mocks.lessonFindFirst.mockResolvedValue({ id: "conflicting-lesson" });
    expect(await assignLessonStudents(input)).toMatchObject({ success: false, reason: "CONFLICT" });
    expectNoBookingWrites();
  });

  it("rejects a student scheduling conflict", async () => {
    mocks.bookingFindFirst.mockResolvedValue({ id: "conflicting-booking" });
    expect(await assignLessonStudents(input)).toMatchObject({ success: false, reason: "CONFLICT" });
    expectNoBookingWrites();
  });

  it("rechecks teacher availability overrides", async () => {
    mocks.dateOverrideFindUnique.mockResolvedValue({
      date: new Date(`${lessonStart.toISOString().slice(0, 10)}T00:00:00.000Z`), intervals: [],
    });
    expect(await assignLessonStudents(input)).toMatchObject({ success: false, reason: "NOT_AVAILABLE" });
    expectNoBookingWrites();
  });

  it("rejects a stale lesson revision", async () => {
    expect(await assignLessonStudents({ ...input, revision: 0 })).toMatchObject({ success: false, reason: "STALE_REVISION" });
    expectNoBookingWrites();
  });

  it.each(["DRAFT", "CANCELLED", "COMPLETED"] as const)("rejects assignment to a %s lesson", async (status) => {
    lessonForUpdate = { ...lockedLesson, status };
    expect(await assignLessonStudents(input)).toMatchObject({ success: false, reason: "INVALID_TRANSITION" });
    expectNoBookingWrites();
  });

  it("rejects duplicate student IDs before starting a transaction", async () => {
    expect(await assignLessonStudents({ ...input, studentIds: [studentId, studentId] })).toMatchObject({ success: false, reason: "VALIDATION" });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("rejects a lesson that has already started", async () => {
    lessonForUpdate = { ...lockedLesson, startsAt: new Date(Date.now() - 60_000), endsAt: new Date(Date.now() + 60_000) };
    expect(await assignLessonStudents(input)).toMatchObject({ success: false, reason: "INVALID_TRANSITION" });
    expectNoBookingWrites();
  });

  it("reports failure when the lesson revision update fails", async () => {
    mocks.lessonUpdateMany.mockResolvedValue({ count: 0 });
    expect(await assignLessonStudents(input)).toMatchObject({ success: false, reason: "STALE_REVISION" });
    expect(mocks.bookingCreate).toHaveBeenCalledTimes(1);
    expect(mocks.transaction).toHaveBeenCalledTimes(1);
  });
});

describe("multi-student assignment transactions", () => {
  const secondStudentId = "550e8400-e29b-41d4-a716-446655440004";
  const secondStudentUserId = "student-user-2";
  const secondBookingId = "550e8400-e29b-41d4-a716-446655440005";
  const input = { lessonId, revision: 1, studentIds: [studentId, secondStudentId] };

  beforeEach(() => {
    lessonForUpdate = { ...lockedLesson, kind: "GROUP", capacity: 4 };
    mocks.studentFindUnique.mockImplementation(async ({ where }: { where: { id: string } }) => {
      if (where.id === studentId) return { userId: studentUserId };
      if (where.id === secondStudentId) return { userId: secondStudentUserId };
      return null;
    });
    mocks.queryRaw.mockImplementation((strings: TemplateStringsArray, ...values: unknown[]) => {
      const sql = strings.join("");
      const id = String(values[0]);
      if (sql.includes('FROM "user"')) {
        lockOrder.push(`user:${id}`);
        return Promise.resolve([{ id, role: id === teacherId ? "TEACHER" : "STUDENT", banned: false, banExpires: null }]);
      }
      if (sql.includes('FROM "Student"')) {
        lockOrder.push(`Student:${id}`);
        return Promise.resolve([{ id, teacherId, userId: id === studentId ? studentUserId : secondStudentUserId, status: "ACTIVE" }]);
      }
      if (sql.includes('FROM "Lesson"')) {
        lockOrder.push(`Lesson:${id}`);
        return Promise.resolve([lessonForUpdate]);
      }
      throw new Error(`Unexpected locking query: ${sql}`);
    });
    mocks.bookingCreate.mockImplementation(async ({ data }: { data: { studentId: string } }) => ({
      id: data.studentId === studentId ? bookingId : secondBookingId,
    }));
  });

  it("confirms two distinct students in one transaction", async () => {
    expect(await assignLessonStudents(input)).toEqual({
      success: true,
      data: { lessonId, revision: 2, bookingIds: [bookingId, secondBookingId], confirmedCount: 2 },
    });
    expect(mocks.bookingCreate).toHaveBeenCalledTimes(2);
    expect(mocks.transaction).toHaveBeenCalledTimes(1);
    expect(mocks.lessonUpdateMany).toHaveBeenCalledTimes(1);
  });

  it("locks selected students in deterministic order", async () => {
    expect((await assignLessonStudents({ ...input, studentIds: [secondStudentId, studentId] })).success).toBe(true);
    expect(lockOrder).toEqual([
      `user:${teacherId}`, `user:${studentUserId}`, `Student:${studentId}`,
      `user:${secondStudentUserId}`, `Student:${secondStudentId}`, `Lesson:${lessonId}`,
    ]);
  });

  it("rejects a batch larger than remaining capacity", async () => {
    mocks.bookingCount.mockResolvedValue(3);
    expect(await assignLessonStudents(input)).toMatchObject({ success: false, reason: "FULL" });
    expect(mocks.bookingCreate).not.toHaveBeenCalled();
    expect(mocks.lessonUpdateMany).not.toHaveBeenCalled();
  });

  it("rejects multiple students for an individual lesson", async () => {
    lessonForUpdate = { ...lockedLesson, kind: "INDIVIDUAL", capacity: 1 };
    expect(await assignLessonStudents(input)).toMatchObject({ success: false, reason: "FULL" });
    expect(mocks.bookingCreate).not.toHaveBeenCalled();
  });

  it("aborts the transaction callback when a later student has a conflict", async () => {
    mocks.bookingFindFirst.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: "conflicting-booking" });
    expect(await assignLessonStudents(input)).toMatchObject({ success: false, reason: "CONFLICT" });
    expect(mocks.bookingCreate).toHaveBeenCalledTimes(1);
    expect(mocks.transaction).toHaveBeenCalledTimes(1);
    expect(mocks.lessonUpdateMany).not.toHaveBeenCalled();
  });
});

describe("student booking cancellation", () => {
  const input = { bookingId };

  function expectNoBookingWrites() {
    expect(mocks.bookingCreate).not.toHaveBeenCalled();
    expect(mocks.bookingUpdateMany).not.toHaveBeenCalled();
  }

  it.each(["REQUESTED", "CONFIRMED"] as const)(
    "allows a student to cancel a future %s booking",
    async (status) => {
      bookingStatus = status;

      expect(
        await cancelBookingAsStudent(input),
      ).toEqual({
        success: true,
        data: {
          bookingId,
          status: "CANCELLED",
        },
      });

      expect(mocks.bookingUpdateMany).toHaveBeenCalledWith({
        where: {
          id: bookingId,
          lessonId,
          studentId,
          status,
        },
        data: {
          status: "CANCELLED",
          cancelledAt: expect.any(Date),
          cancelledByStudent: true,
        },
      });

      expect(mocks.bookingCreate).not.toHaveBeenCalled();
    },
  );

  it("locks teacher, student, lesson and booking in order", async () => {
    expect(
      (await cancelBookingAsStudent(input)).success,
    ).toBe(true);

    expect(lockOrder).toEqual([
      `user:${teacherId}`,
      `user:${studentUserId}`,
      `Student:${studentId}`,
      `Lesson:${lessonId}`,
      `LessonBooking:${bookingId}`,
    ]);
  });

  it("rejects cancellation of another student's booking", async () => {
    mocks.globalBookingFindUnique.mockResolvedValue({
      ...bookingReference,
      studentId: "another-student",
    });

    expect(
      await cancelBookingAsStudent(input),
    ).toMatchObject({
      success: false,
      reason: "FORBIDDEN",
    });

    expect(mocks.transaction).not.toHaveBeenCalled();
    expectNoBookingWrites();
  });

  it("rejects cancellation after the lesson has started", async () => {
    bookingStatus = "CONFIRMED";
    lessonForUpdate = {
      ...lockedLesson,
      startsAt: new Date(Date.now() - 60_000),
      endsAt: new Date(Date.now() + 60_000),
    };

    expect(
      await cancelBookingAsStudent(input),
    ).toMatchObject({
      success: false,
      reason: "INVALID_TRANSITION",
    });

    expectNoBookingWrites();
  });

  it("rejects cancellation at the exact lesson start time", async () => {
    bookingStatus = "CONFIRMED";
    const now = new Date();

    vi.useFakeTimers();
    vi.setSystemTime(now);

    try {
      lessonForUpdate = {
        ...lockedLesson,
        startsAt: now,
        endsAt: new Date(now.getTime() + 60_000),
      };

      expect(
        await cancelBookingAsStudent(input),
      ).toMatchObject({
        success: false,
        reason: "INVALID_TRANSITION",
      });

      expectNoBookingWrites();
    } finally {
      vi.useRealTimers();
    }
  });

  it.each(["DRAFT", "COMPLETED", "CANCELLED"] as const)(
    "rejects student cancellation for a %s lesson",
    async (status) => {
      lessonForUpdate = {
        ...lockedLesson,
        status,
      };

      expect(
        await cancelBookingAsStudent(input),
      ).toMatchObject({
        success: false,
        reason: "INVALID_TRANSITION",
      });

      expectNoBookingWrites();
    },
  );

  it.each(["DECLINED", "CANCELLED"] as const)(
    "rejects cancellation of a %s booking",
    async (status) => {
      bookingStatus = status;

      expect(
        await cancelBookingAsStudent(input),
      ).toMatchObject({
        success: false,
        reason: "INVALID_TRANSITION",
      });

      expectNoBookingWrites();
    },
  );

  it("rejects suspended student accounts", async () => {
    studentBanned = true;

    expect(
      await cancelBookingAsStudent(input),
    ).toMatchObject({
      success: false,
      reason: "FORBIDDEN",
    });

    expectNoBookingWrites();
  });

  it.each(["INACTIVE", "ARCHIVED"])(
    "rejects cancellation by a student with a %s profile",
    async (status) => {
      studentStatus = status;

      expect(
        await cancelBookingAsStudent(input),
      ).toMatchObject({
        success: false,
        reason: "FORBIDDEN",
      });

      expectNoBookingWrites();
    },
  );

  it("rejects cancellation when the student is no longer assigned to the teacher", async () => {
    studentTeacherId = "another-teacher";

    expect(
      await cancelBookingAsStudent(input),
    ).toMatchObject({
      success: false,
      reason: "FORBIDDEN",
    });

    expectNoBookingWrites();
  });

  it("rejects invalid booking identifiers", async () => {
    expect(
      await cancelBookingAsStudent({
        bookingId: "invalid-id",
      }),
    ).toMatchObject({
      success: false,
      reason: "VALIDATION",
    });

    expect(
      mocks.globalBookingFindUnique,
    ).not.toHaveBeenCalled();

    expect(mocks.transaction).not.toHaveBeenCalled();
    expectNoBookingWrites();
  });

  it("returns NOT_FOUND when the booking does not exist", async () => {
    mocks.globalBookingFindUnique.mockResolvedValue(null);

    expect(
      await cancelBookingAsStudent(input),
    ).toMatchObject({
      success: false,
      reason: "NOT_FOUND",
    });

    expect(mocks.transaction).not.toHaveBeenCalled();
    expectNoBookingWrites();
  });

  it("reports a conflict when the booking status update fails", async () => {
    mocks.bookingUpdateMany.mockResolvedValue({
      count: 0,
    });

    expect(
      await cancelBookingAsStudent(input),
    ).toMatchObject({
      success: false,
      reason: "CONFLICT",
    });

    expect(
      mocks.bookingUpdateMany,
    ).toHaveBeenCalledTimes(1);
  });

  it("does not access booking data when workspace authorization fails", async () => {
    mocks.requireStudentWorkspaceAccess.mockRejectedValue(
      new Error("Forbidden"),
    );

    await expect(
      cancelBookingAsStudent(input),
    ).rejects.toThrow("Forbidden");

    expect(
      mocks.globalBookingFindUnique,
    ).not.toHaveBeenCalled();

    expect(mocks.transaction).not.toHaveBeenCalled();
    expectNoBookingWrites();
  });

  it("does not create a replacement booking during cancellation", async () => {
    bookingStatus = "CONFIRMED";

    expect(
      (await cancelBookingAsStudent(input)).success,
    ).toBe(true);

    expect(mocks.bookingCreate).not.toHaveBeenCalled();

    expect(
      mocks.bookingUpdateMany,
    ).toHaveBeenCalledTimes(1);
  });
});

describe("teacher booking decline", () => {
  const input = {
    bookingId,
    reason: "The requested time is no longer available.",
  };

  it("allows a teacher to decline a pending booking request", async () => {
    bookingStatus = "REQUESTED";

    expect(
      await declineLessonBooking(input),
    ).toEqual({
      success: true,
      data: {
        bookingId,
        status: "DECLINED",
      },
    });

    expect(mocks.bookingUpdateMany).toHaveBeenCalledWith({
      where: {
        id: bookingId,
        lessonId,
        studentId,
        status: "REQUESTED",
      },
      data: {
        status: "DECLINED",
        declinedAt: expect.any(Date),
        declineReason: input.reason,
      },
    });
  });

  it.each([
    "CONFIRMED",
    "DECLINED",
    "CANCELLED",
  ] as const)(
    "rejects decline of a %s booking",
    async (status) => {
      bookingStatus = status;

      expect(
        await declineLessonBooking(input),
      ).toMatchObject({
        success: false,
        reason: "INVALID_TRANSITION",
      });

      expect(
        mocks.bookingUpdateMany,
      ).not.toHaveBeenCalled();
    },
  );

  it("rejects decline of another teacher's booking", async () => {
    mocks.globalBookingFindUnique.mockResolvedValue({
      ...bookingReference,
      lesson: {
        teacherId: "another-teacher",
      },
    });

    expect(
      await declineLessonBooking(input),
    ).toMatchObject({
      success: false,
      reason: "FORBIDDEN",
    });

    expect(mocks.transaction).not.toHaveBeenCalled();

    expect(
      mocks.bookingUpdateMany,
    ).not.toHaveBeenCalled();
  });

  it("rejects a suspended teacher inside the transaction", async () => {
    teacherBanned = true;

    expect(
      await declineLessonBooking(input),
    ).toMatchObject({
      success: false,
      reason: "FORBIDDEN",
    });

    expect(
      mocks.bookingUpdateMany,
    ).not.toHaveBeenCalled();
  });

  it("rejects invalid booking identifiers", async () => {
    expect(
      await declineLessonBooking({
        ...input,
        bookingId: "invalid-id",
      }),
    ).toMatchObject({
      success: false,
      reason: "VALIDATION",
    });

    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("rejects a missing decline reason", async () => {
    expect(
      await declineLessonBooking({ bookingId }),
    ).toMatchObject({
      success: false,
      reason: "VALIDATION",
    });

    expect(mocks.transaction).not.toHaveBeenCalled();
    expect(mocks.bookingUpdateMany).not.toHaveBeenCalled();
  });

  it("returns NOT_FOUND for a nonexistent booking", async () => {
    mocks.globalBookingFindUnique.mockResolvedValue(null);

    expect(
      await declineLessonBooking(input),
    ).toMatchObject({
      success: false,
      reason: "NOT_FOUND",
    });

    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("reports a conflict when the booking update fails", async () => {
    mocks.bookingUpdateMany.mockResolvedValue({
      count: 0,
    });

    expect(
      await declineLessonBooking(input),
    ).toMatchObject({
      success: false,
      reason: "CONFLICT",
    });
  });

  it("does not consume booking capacity when declining a request", async () => {
    expect(
      (await declineLessonBooking(input)).success,
    ).toBe(true);

    expect(mocks.bookingCount).not.toHaveBeenCalled();
    expect(mocks.bookingCreate).not.toHaveBeenCalled();
    expect(mocks.lessonUpdateMany).not.toHaveBeenCalled();
  });

  it("does not access booking data when teacher authorization fails", async () => {
    mocks.requireTeacher.mockRejectedValue(
      new Error("Forbidden"),
    );

    await expect(
      declineLessonBooking(input),
    ).rejects.toThrow("Forbidden");

    expect(
      mocks.globalBookingFindUnique,
    ).not.toHaveBeenCalled();

    expect(mocks.transaction).not.toHaveBeenCalled();

    expect(
      mocks.bookingUpdateMany,
    ).not.toHaveBeenCalled();
  });
});

describe("student absence notification", () => {
  const input = { bookingId, reason: "TECHNICAL", details: "Connection issue" };

  function prepareLateBooking() {
    bookingStatus = "CONFIRMED";
    lessonForUpdate = {
      ...lockedLesson,
      startsAt: new Date(Date.now() + 60 * 60_000),
      endsAt: new Date(Date.now() + 2 * 60 * 60_000),
    };
  }

  it("persists the reason and optional details without changing booking or attendance status", async () => {
    prepareLateBooking();
    expect(await notifyAbsenceAsStudent(input)).toMatchObject({ success: true, data: { bookingId } });
    expect(mocks.bookingUpdateMany).toHaveBeenCalledWith({
      where: { id: bookingId, studentId, status: "CONFIRMED", absenceNotifiedAt: null },
      data: { absenceNotifiedAt: expect.any(Date), absenceReason: "TECHNICAL", absenceDetails: "Connection issue" },
    });
    expect(mocks.lessonUpdateMany).not.toHaveBeenCalled();
  });

  it("does not replace the original report on a duplicate request", async () => {
    prepareLateBooking();
    const recordedAt = new Date();
    mocks.bookingFindUnique.mockResolvedValue({ absenceNotifiedAt: recordedAt });
    expect(await notifyAbsenceAsStudent(input)).toEqual({
      success: true, data: { bookingId, absenceNotifiedAt: recordedAt.toISOString() },
    });
    expect(mocks.bookingUpdateMany).not.toHaveBeenCalled();
  });

  it("rejects a report without a valid reason", async () => {
    prepareLateBooking();
    expect(await notifyAbsenceAsStudent({ bookingId })).toMatchObject({ success: false, reason: "VALIDATION" });
    expect(mocks.bookingUpdateMany).not.toHaveBeenCalled();
  });

  it("rejects a report for another student's booking", async () => {
    prepareLateBooking();
    mocks.globalBookingFindUnique.mockResolvedValue({ ...bookingReference, studentId: "other-student" });
    expect(await notifyAbsenceAsStudent(input)).toMatchObject({ success: false, reason: "FORBIDDEN" });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("rejects reports while timely cancellation is available", async () => {
    bookingStatus = "CONFIRMED";
    expect(await notifyAbsenceAsStudent(input)).toMatchObject({ success: false, reason: "INVALID_TRANSITION" });
    expect(mocks.bookingUpdateMany).not.toHaveBeenCalled();
  });

  it("rejects reports for pending bookings", async () => {
    prepareLateBooking();
    bookingStatus = "REQUESTED";
    expect(await notifyAbsenceAsStudent(input)).toMatchObject({ success: false, reason: "INVALID_TRANSITION" });
    expect(mocks.bookingUpdateMany).not.toHaveBeenCalled();
  });
});

describe("absence review decisions", () => {
  const input = { bookingId, expectedVersion: 0, attendanceStatus: "EXCUSED_ABSENCE", classAccountingStatus: "NOT_USED", studentMessage: "Reviewed." };
  const notified = new Date(Date.now() - 4 * 60 * 60_000);
  const past = new Date(Date.now() - 60_000);
  const existing = { absenceNotifiedAt: notified, absenceReviewVersion: 0, attendanceStatus: "NOT_RECORDED", classAccountingStatus: "NOT_DECIDED" };
  const previous = { reviewedById: teacherId, reviewedAt: past, attendanceStatus: "EXCUSED_ABSENCE", classAccountingStatus: "NOT_USED", studentMessage: "Reviewed." };
  beforeEach(() => {
    bookingStatus = "CONFIRMED";
    lessonForUpdate = { ...lockedLesson, startsAt: new Date(past.getTime() - 60 * 60_000), endsAt: past };
    mocks.bookingFindUnique.mockResolvedValue(existing);
    mocks.absenceReviewCreate.mockResolvedValue({});
  });

  it("atomically records independent outcomes, reviewer and revision with existing lock order", async () => {
    const result = await reviewLessonAbsence(input);
    expect(result).toMatchObject({ success: true, data: { bookingId, lessonId, revision: 1, attendanceStatus: "EXCUSED_ABSENCE", classAccountingStatus: "NOT_USED" } });
    expect(lockOrder).toEqual([`user:${teacherId}`, `user:${studentUserId}`, `Student:${studentId}`, `Lesson:${lessonId}`, `LessonBooking:${bookingId}`]);
    expect(mocks.bookingUpdateMany).toHaveBeenCalledWith({
      where: { id: bookingId, status: "CONFIRMED", absenceReviewVersion: 0, absenceNotifiedAt: { not: null } },
      data: { attendanceStatus: "EXCUSED_ABSENCE", classAccountingStatus: "NOT_USED", absenceReviewVersion: 1 },
    });
    expect(mocks.absenceReviewCreate).toHaveBeenCalledWith({
      data: { lessonBookingId: bookingId, revision: 1, reviewedById: teacherId, reviewedAt: expect.any(Date), attendanceStatus: "EXCUSED_ABSENCE", classAccountingStatus: "NOT_USED", studentMessage: "Reviewed." },
    });
    expect(mocks.bookingUpdateMany.mock.invocationCallOrder[0]).toBeLessThan(mocks.absenceReviewCreate.mock.invocationCallOrder[0]);
  });

  it("rejects a different teacher, reassigned student, and suspended teacher", async () => {
    mocks.globalBookingFindUnique.mockResolvedValue({ ...bookingReference, lesson: { teacherId: "other" } });
    expect(await reviewLessonAbsence(input)).toMatchObject({ success: false, reason: "FORBIDDEN" });
    expect(mocks.transaction).not.toHaveBeenCalled();
    mocks.globalBookingFindUnique.mockResolvedValue(bookingReference);
    studentTeacherId = "other";
    expect(await reviewLessonAbsence(input)).toMatchObject({ success: false, reason: "FORBIDDEN" });
    studentTeacherId = teacherId;
    teacherBanned = true;
    expect(await reviewLessonAbsence(input)).toMatchObject({ success: false, reason: "FORBIDDEN" });
    expect(mocks.bookingUpdateMany).not.toHaveBeenCalled();
  });

  it("rejects unreported, future, unconfirmed and cancelled classes", async () => {
    mocks.bookingFindUnique.mockResolvedValue({ ...existing, absenceNotifiedAt: null });
    expect(await reviewLessonAbsence(input)).toMatchObject({ success: false, reason: "INVALID_TRANSITION" });
    mocks.bookingFindUnique.mockResolvedValue(existing);
    lessonForUpdate = { ...lockedLesson };
    expect(await reviewLessonAbsence(input)).toMatchObject({ success: false, reason: "INVALID_TRANSITION" });
    lessonForUpdate = { ...lockedLesson, endsAt: past };
    bookingStatus = "CANCELLED";
    expect(await reviewLessonAbsence(input)).toMatchObject({ success: false, reason: "INVALID_TRANSITION" });
    expect(mocks.bookingUpdateMany).not.toHaveBeenCalled();
  });

  it("rejects a forged reviewer identity and missing accounting outcome", async () => {
    expect(await reviewLessonAbsence({ ...input, reviewedById: "other" })).toMatchObject({ success: false, reason: "VALIDATION" });
    expect(await reviewLessonAbsence({ ...input, classAccountingStatus: undefined })).toMatchObject({ success: false, reason: "VALIDATION" });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("corrects the review by appending revision two without modifying revision one", async () => {
    mocks.bookingFindUnique.mockResolvedValue({ ...existing, absenceReviewVersion: 1, attendanceStatus: previous.attendanceStatus, classAccountingStatus: previous.classAccountingStatus });
    mocks.absenceReviewFindUnique.mockResolvedValue(previous);
    expect(await reviewLessonAbsence({ ...input, expectedVersion: 1, classAccountingStatus: "USED" })).toMatchObject({ success: true, data: { revision: 2, classAccountingStatus: "USED" } });
    expect(mocks.absenceReviewFindUnique).toHaveBeenCalledWith({ where: { lessonBookingId_revision: { lessonBookingId: bookingId, revision: 1 } } });
    expect(mocks.absenceReviewCreate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ revision: 2, classAccountingStatus: "USED" }) }));
  });

  it("returns the existing decision for identical retries and rejects stale conflicting edits", async () => {
    mocks.bookingFindUnique.mockResolvedValue({ ...existing, absenceReviewVersion: 1, attendanceStatus: previous.attendanceStatus, classAccountingStatus: previous.classAccountingStatus });
    mocks.absenceReviewFindUnique.mockResolvedValue(previous);
    expect(await reviewLessonAbsence(input)).toMatchObject({ success: true, data: { revision: 1, reviewedAt: previous.reviewedAt.toISOString() } });
    expect(await reviewLessonAbsence({ ...input, expectedVersion: 1 })).toMatchObject({ success: true, data: { revision: 1 } });
    expect(await reviewLessonAbsence({ ...input, classAccountingStatus: "USED" })).toMatchObject({ success: false, reason: "STALE_REVISION" });
    expect(mocks.bookingUpdateMany).not.toHaveBeenCalled();
    expect(mocks.absenceReviewCreate).not.toHaveBeenCalled();
  });

  it("rejects a version conflict without writing a snapshot and propagates a snapshot write failure for rollback", async () => {
    mocks.bookingUpdateMany.mockResolvedValue({ count: 0 });
    expect(await reviewLessonAbsence(input)).toMatchObject({ success: false, reason: "STALE_REVISION" });
    expect(mocks.absenceReviewCreate).not.toHaveBeenCalled();
    mocks.bookingUpdateMany.mockResolvedValue({ count: 1 });
    mocks.absenceReviewCreate.mockRejectedValue(new Error("snapshot insert failed"));
    await expect(reviewLessonAbsence(input)).rejects.toThrow("snapshot insert failed");
  });
});
