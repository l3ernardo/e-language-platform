vi.mock("@/lib/booking/booking-expiry", () => ({ expirePendingBookingRequestsForTeacher: vi.fn() }));

import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireTeacher: vi.fn(),
  lessonFindMany: vi.fn(),
  lessonFindFirst: vi.fn(),
  studentFindMany: vi.fn(),
}));

vi.mock("@/lib/students/require-teacher", () => ({
  requireTeacher: mocks.requireTeacher,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    lesson: {
      findMany: mocks.lessonFindMany,
      findFirst: mocks.lessonFindFirst,
    },
    student: {
      findMany: mocks.studentFindMany,
    },
  },
}));

import {
  getTeacherLessons,
  getTeacherLessonDetails,
  getEligibleLessonStudents,
} from "@/lib/booking/lesson-queries";

const teacherId = "teacher-1";

const lessonId =
  "550e8400-e29b-41d4-a716-446655440001";

const studentId =
  "550e8400-e29b-41d4-a716-446655440002";

const bookingId =
  "550e8400-e29b-41d4-a716-446655440003";

const range = {
  start: "2027-02-08T00:00:00.000Z",
  end: "2027-02-15T00:00:00.000Z",
};

const lesson = {
  id: lessonId,
  title: "English conversation",
  kind: "GROUP",
  status: "PUBLISHED",
  capacity: 4,
  startsAt: new Date("2027-02-08T13:00:00.000Z"),
  endsAt: new Date("2027-02-08T14:00:00.000Z"),
  timeZone: "America/Sao_Paulo",
  revision: 1,
  bookings: [],
  _count: {
    bookings: 2,
  },
};

const student = {
  id: studentId,
  name: "Test Student",
  email: "student@example.com",
  user: {
    banned: false,
    banExpires: null,
  },
};

beforeEach(() => {
  vi.resetAllMocks();

  mocks.requireTeacher.mockResolvedValue({
    id: teacherId,
    role: "TEACHER",
  });

  mocks.lessonFindMany.mockResolvedValue([lesson]);

  mocks.lessonFindFirst.mockResolvedValue(null);

  mocks.studentFindMany.mockResolvedValue([]);
});

describe("teacher calendar lesson queries", () => {
  it("requires teacher authorization", async () => {
    await getTeacherLessons(range);

    expect(
      mocks.requireTeacher,
    ).toHaveBeenCalledTimes(1);
  });

  it("restricts calendar lessons to the authenticated teacher", async () => {
    await getTeacherLessons(range);

    expect(
      mocks.lessonFindMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          teacherId,
        }),
      }),
    );
  });

  it("does not trust a caller-supplied teacher ID", async () => {
    await getTeacherLessons({
      ...range,
      teacherId: "another-teacher",
    });

    expect(
      mocks.lessonFindMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          teacherId,
        }),
      }),
    );
  });

  it("queries lessons overlapping the calendar range", async () => {
    await getTeacherLessons(range);

    expect(
      mocks.lessonFindMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          teacherId,
          startsAt: {
            lt: new Date(range.end),
          },
          endsAt: {
            gt: new Date(range.start),
          },
        }),
      }),
    );
  });

  it("counts only confirmed bookings", async () => {
    await getTeacherLessons(range);

    expect(
      mocks.lessonFindMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          _count: {
            select: {
              bookings: {
                where: {
                  status: "CONFIRMED",
                },
              },
            },
          },
        }),
      }),
    );
  });

  it("returns serialized calendar data", async () => {
    const result =
      await getTeacherLessons(range);

    expect(result).toMatchObject([
      {
        id: lessonId,
        title: lesson.title,
        kind: "GROUP",
        status: "PUBLISHED",
        capacity: 4,
        confirmedCount: 2,
        startsAt: lesson.startsAt.toISOString(),
        endsAt: lesson.endsAt.toISOString(),
        timeZone: lesson.timeZone,
        revision: 1,
      },
    ]);
  });

  it("returns an empty array when no lessons exist", async () => {
    mocks.lessonFindMany.mockResolvedValue([]);

    expect(
      await getTeacherLessons(range),
    ).toEqual([]);
  });

  it("does not query lessons when authorization fails", async () => {
    mocks.requireTeacher.mockRejectedValue(
      new Error("Forbidden"),
    );

    await expect(
      getTeacherLessons(range),
    ).rejects.toThrow("Forbidden");

    expect(
      mocks.lessonFindMany,
    ).not.toHaveBeenCalled();
  });

  it("orders calendar lessons by start time", async () => {
    await getTeacherLessons(range);

    expect(
      mocks.lessonFindMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: {
          startsAt: "asc",
        },
      }),
    );
  });
});

describe("eligible lesson students", () => {
  it("requires active teacher-owned student profiles", async () => {
    await getEligibleLessonStudents();

    expect(
      mocks.studentFindMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          teacherId,
          status: "ACTIVE",
          userId: {
            not: null,
          },
          user: {
            is: {
              role: "STUDENT",
            },
          },
        }),
      }),
    );
  });

  it("returns only the required student fields", async () => {
    mocks.studentFindMany.mockResolvedValue([
      student,
    ]);

    expect(
      await getEligibleLessonStudents(),
    ).toEqual([
      {
        id: studentId,
        name: student.name,
        email: student.email,
      },
    ]);
  });

  it("excludes indefinitely suspended accounts", async () => {
    mocks.studentFindMany.mockResolvedValue([
      {
        ...student,
        user: {
          banned: true,
          banExpires: null,
        },
      },
    ]);

    expect(
      await getEligibleLessonStudents(),
    ).toEqual([]);
  });

  it("excludes accounts with active temporary suspensions", async () => {
    mocks.studentFindMany.mockResolvedValue([
      {
        ...student,
        user: {
          banned: true,
          banExpires: new Date(
            Date.now() + 60_000,
          ),
        },
      },
    ]);

    expect(
      await getEligibleLessonStudents(),
    ).toEqual([]);
  });

  it("allows accounts whose suspension has expired", async () => {
    mocks.studentFindMany.mockResolvedValue([
      {
        ...student,
        user: {
          banned: true,
          banExpires: new Date(
            Date.now() - 60_000,
          ),
        },
      },
    ]);

    expect(
      await getEligibleLessonStudents(),
    ).toEqual([
      {
        id: studentId,
        name: student.name,
        email: student.email,
      },
    ]);
  });

  it("returns no students when the teacher has none", async () => {
    expect(
      await getEligibleLessonStudents(),
    ).toEqual([]);
  });

  it("does not query students when authorization fails", async () => {
    mocks.requireTeacher.mockRejectedValue(
      new Error("Forbidden"),
    );

    await expect(
      getEligibleLessonStudents(),
    ).rejects.toThrow("Forbidden");

    expect(
      mocks.studentFindMany,
    ).not.toHaveBeenCalled();
  });
});

describe("teacher lesson details", () => {
  it("restricts lesson details to the authenticated teacher", async () => {
    await getTeacherLessonDetails(lessonId);

    expect(
      mocks.lessonFindFirst,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: lessonId,
          teacherId,
        }),
      }),
    );
  });

  it("scopes absence review revisions to bookings for the teacher's currently assigned students", async () => {
    await getTeacherLessonDetails(lessonId);
    expect(mocks.lessonFindFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: lessonId, teacherId },
      select: expect.objectContaining({
        bookings: expect.objectContaining({
          where: { student: { teacherId } },
          select: expect.objectContaining({
            absenceReviewVersion: true, classAccountingStatus: true,
            absenceReviews: {
              select: { revision: true, reviewedAt: true, attendanceStatus: true, classAccountingStatus: true, studentMessage: true, reviewedBy: { select: { name: true } } },
              orderBy: { revision: "desc" },
            },
          }),
        }),
      }),
    }));
  });

  it("returns null when a teacher-owned lesson is not found", async () => {
    expect(
      await getTeacherLessonDetails(lessonId),
    ).toBeNull();
  });

  it("rejects malformed lesson IDs before querying the database", async () => {
    expect(
      await getTeacherLessonDetails("invalid-id"),
    ).toBeNull();

    expect(
      mocks.lessonFindFirst,
    ).not.toHaveBeenCalled();
  });

  it("returns serialized lesson and booking details", async () => {
    const confirmedAt = new Date(
      "2027-02-01T12:00:00.000Z",
    );

    mocks.lessonFindFirst.mockResolvedValue({
      ...lesson,
      cancelledAt: null,
      createdAt: confirmedAt,
      updatedAt: confirmedAt,
      bookings: [
        {
          id: bookingId,
          studentId,
          status: "CONFIRMED",
          requestedAt: null,
          confirmedAt,
          declinedAt: null,
          cancelledAt: null,
          absenceNotifiedAt: confirmedAt,
          absenceReason: "TECHNICAL",
          absenceDetails: "Connection issue",
          attendanceStatus: "EXCUSED_ABSENCE",
          classAccountingStatus: "NOT_USED",
          absenceReviewVersion: 2,
          absenceReviews: [
            { revision: 2, reviewedAt: confirmedAt, attendanceStatus: "EXCUSED_ABSENCE", classAccountingStatus: "NOT_USED", studentMessage: "Excused", reviewedBy: { name: "Teacher" } },
            { revision: 1, reviewedAt: confirmedAt, attendanceStatus: "MISSED", classAccountingStatus: "USED", studentMessage: null, reviewedBy: { name: "Teacher" } },
          ],
          student: {
            id: studentId,
            name: student.name,
            email: student.email,
          },
        },
      ],
    });

    const result =
      await getTeacherLessonDetails(lessonId);

    expect(result).toMatchObject({
      id: lessonId,
      startsAt: lesson.startsAt.toISOString(),
      endsAt: lesson.endsAt.toISOString(),
      bookings: [
        {
          id: bookingId,
          studentId,
          status: "CONFIRMED",
          confirmedAt: confirmedAt.toISOString(),
          absenceNotifiedAt: confirmedAt.toISOString(),
          absenceReason: "TECHNICAL",
          absenceDetails: "Connection issue",
          attendanceStatus: "EXCUSED_ABSENCE",
          classAccountingStatus: "NOT_USED",
          absenceReviewVersion: 2,
          absenceReviews: [
            { revision: 2, reviewedAt: confirmedAt.toISOString(), attendanceStatus: "EXCUSED_ABSENCE", classAccountingStatus: "NOT_USED", studentMessage: "Excused", reviewedBy: { name: "Teacher" } },
            { revision: 1, reviewedAt: confirmedAt.toISOString(), attendanceStatus: "MISSED", classAccountingStatus: "USED", studentMessage: null, reviewedBy: { name: "Teacher" } },
          ],
          student: {
            id: studentId,
            name: student.name,
            email: student.email,
          },
        },
      ],
    });
  });

  it("does not retrieve lesson details when authorization fails", async () => {
    mocks.requireTeacher.mockRejectedValue(
      new Error("Forbidden"),
    );

    await expect(
      getTeacherLessonDetails(lessonId),
    ).rejects.toThrow("Forbidden");

    expect(
      mocks.lessonFindFirst,
    ).not.toHaveBeenCalled();
  });
});
