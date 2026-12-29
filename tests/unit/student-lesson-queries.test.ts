
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  requireStudentWorkspaceAccess: vi.fn(),
  lessonFindMany: vi.fn(),
  lessonFindFirst: vi.fn(),
  bookingFindMany: vi.fn(),
  assessmentFindFirst: vi.fn(),
}));

vi.mock("@/lib/students/student-workspace", () => ({
  requireStudentWorkspaceAccess:
    mocks.requireStudentWorkspaceAccess,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    lesson: {
      findMany: mocks.lessonFindMany,
      findFirst: mocks.lessonFindFirst,
    },
    lessonBooking: {
      findMany: mocks.bookingFindMany,
    },
    teacherClassAssessment: {
      findFirst: mocks.assessmentFindFirst,
    },
  },
}));

import {
  getAvailableStudentLessons,
  getStudentLessonBookings,
  getStudentLessonDetails,
} from "@/lib/booking/student-lesson-queries";

const lessonId =
  "550e8400-e29b-41d4-a716-446655440001";

const studentId =
  "550e8400-e29b-41d4-a716-446655440002";

const bookingId =
  "550e8400-e29b-41d4-a716-446655440003";

const secondLessonId =
  "550e8400-e29b-41d4-a716-446655440004";

const teacherId = "teacher-1";
const studentUserId = "student-user-1";

const now = new Date(
  "2027-02-01T12:00:00.000Z",
);

const student = {
  id: studentId,
  teacherId,
  status: "ACTIVE",
  name: "Test Student",
  email: "student@example.test",
  phone: null,
};

const identity = {
  user: {
    id: studentUserId,
    role: "STUDENT",
  },
  student,
};

const lesson = {
  id: lessonId,
  teacherId,
  title: "English conversation",
  kind: "INDIVIDUAL",
  status: "PUBLISHED",
  capacity: 4,
  startsAt: new Date(
    "2027-02-08T13:00:00.000Z",
  ),
  endsAt: new Date(
    "2027-02-08T14:00:00.000Z",
  ),
  timeZone: "America/Sao_Paulo",
  teacher: { name: "Test Teacher", image: null },
  _count: {
    bookings: 1,
  },
};

const booking = {
  id: bookingId,
  status: "REQUESTED",
  attendanceStatus: "NOT_RECORDED",
  requestedAt: now,
  confirmedAt: null,
  declinedAt: null,
  cancelledAt: null, expiredAt: null,
  absenceNotifiedAt: null,
  absenceReviewVersion: 0,
  classAccountingStatus: "NOT_DECIDED",
  absenceReviews: [],
};

const confirmedCountSelection = {
  select: {
    bookings: {
      where: {
        status: "CONFIRMED",
      },
    },
  },
};

beforeEach(() => {
  vi.resetAllMocks();

  vi.useFakeTimers();
  vi.setSystemTime(now);

  mocks.requireStudentWorkspaceAccess
    .mockResolvedValue(identity);

  mocks.lessonFindMany.mockResolvedValue([
    lesson,
  ]);

  mocks.lessonFindFirst.mockResolvedValue({
    ...lesson,
    bookings: [],
  });

  mocks.bookingFindMany.mockResolvedValue([]);
  mocks.assessmentFindFirst.mockResolvedValue(null);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("available student lesson queries", () => {
  it("requires Student Workspace authorization", async () => {
    await getAvailableStudentLessons();

    expect(
      mocks.requireStudentWorkspaceAccess,
    ).toHaveBeenCalledTimes(1);
  });

  it("restricts discovery to the assigned teacher and future published lessons", async () => {
    await getAvailableStudentLessons();

    expect(
      mocks.lessonFindMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          teacherId,
          kind: "INDIVIDUAL",
          status: "PUBLISHED",
          startsAt: {
            gt: now,
          },
          bookings: {
            none: {
              studentId,
            },
          },
        },
      }),
    );
  });

  it("does not allow group lessons to be requested in the initial release", async () => {
    mocks.lessonFindFirst.mockResolvedValue({
      ...lesson,
      kind: "GROUP",
      bookings: [],
    });
    const result = await getStudentLessonDetails(lessonId);
    expect(result?.canRequestBooking).toBe(false);
  });

  it("returns no lessons when the student has no assigned teacher", async () => {
    mocks.requireStudentWorkspaceAccess
      .mockResolvedValue({
        ...identity,
        student: {
          ...student,
          teacherId: null,
        },
      });

    expect(
      await getAvailableStudentLessons(),
    ).toEqual([]);

    expect(
      mocks.lessonFindMany,
    ).not.toHaveBeenCalled();
  });

  it("excludes lessons with existing bookings for the current student", async () => {
    await getAvailableStudentLessons();

    expect(
      mocks.lessonFindMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          bookings: {
            none: {
              studentId,
            },
          },
        }),
      }),
    );
  });

  it("counts only confirmed bookings against capacity", async () => {
    await getAvailableStudentLessons();

    expect(
      mocks.lessonFindMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          _count: confirmedCountSelection,
        }),
      }),
    );
  });

  it("excludes lessons with no remaining capacity", async () => {
    mocks.lessonFindMany.mockResolvedValue([
      {
        ...lesson,
        _count: {
          bookings: 4,
        },
      },
    ]);

    expect(
      await getAvailableStudentLessons(),
    ).toEqual([]);
  });

  it("returns only lessons with remaining capacity", async () => {
    mocks.lessonFindMany.mockResolvedValue([
      {
        ...lesson,
        _count: {
          bookings: 4,
        },
      },
      {
        ...lesson,
        id: secondLessonId,
        _count: {
          bookings: 2,
        },
      },
    ]);

    const result =
      await getAvailableStudentLessons();

    expect(result).toHaveLength(1);

    expect(result[0]).toMatchObject({
      id: secondLessonId,
      remainingCapacity: 2,
    });
  });

  it("returns serialized lesson data without internal fields", async () => {
    expect(
      await getAvailableStudentLessons(),
    ).toEqual([
      {
        id: lessonId,
        title: lesson.title,
        kind: lesson.kind,
        status: lesson.status,
        startsAt:
          lesson.startsAt.toISOString(),
        endsAt:
          lesson.endsAt.toISOString(),
        timeZone: lesson.timeZone,
        remainingCapacity: 3,
      },
    ]);
  });

  it("orders available lessons by start time and limits retrieval", async () => {
    await getAvailableStudentLessons();

    expect(
      mocks.lessonFindMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: {
          startsAt: "asc",
        },
        take: 100,
      }),
    );
  });

  it("returns an empty array when no lessons are available", async () => {
    mocks.lessonFindMany.mockResolvedValue([]);

    expect(
      await getAvailableStudentLessons(),
    ).toEqual([]);
  });

  it("does not query the database when authorization fails", async () => {
    mocks.requireStudentWorkspaceAccess
      .mockRejectedValue(
        new Error("Forbidden"),
      );

    await expect(
      getAvailableStudentLessons(),
    ).rejects.toThrow("Forbidden");

    expect(
      mocks.lessonFindMany,
    ).not.toHaveBeenCalled();
  });
});

describe("student booking history queries", () => {
  it("retrieves bookings only for the authenticated student profile", async () => {
    await getStudentLessonBookings();

    expect(
      mocks.bookingFindMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          studentId,
        },
      }),
    );
  });

  it("keeps sequential student queries scoped to their respective identities", async () => {
    const secondStudentId =
      "550e8400-e29b-41d4-a716-446655440005";

    mocks.requireStudentWorkspaceAccess
      .mockResolvedValueOnce(identity)
      .mockResolvedValueOnce({
        user: {
          id: "student-user-2",
          role: "STUDENT",
        },
        student: {
          ...student,
          id: secondStudentId,
        },
      });

    await getStudentLessonBookings();
    await getStudentLessonBookings();

    expect(
      mocks.bookingFindMany,
    ).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: { studentId },
      }),
    );

    expect(
      mocks.bookingFindMany,
    ).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        where: {
          studentId: secondStudentId,
        },
      }),
    );
  });

  it.each([[0, "UNDER_REVIEW"], [1, "REVIEW_COMPLETED"], [2, "REVIEW_COMPLETED"]] as const)("projects review status and only the current student-facing outcome for revision %i", async (absenceReviewVersion, absenceReviewStatus) => {
    const decision = { attendanceStatus: "EXCUSED_ABSENCE", classAccountingStatus: "NOT_USED", studentMessage: "Reviewed", };
    const reported = {
      ...booking, status: "CONFIRMED", absenceNotifiedAt: now, absenceReviewVersion, absenceDetails: "private details", lesson,
      attendanceStatus: decision.attendanceStatus, classAccountingStatus: decision.classAccountingStatus,
      absenceReviews: [{ revision: absenceReviewVersion, ...decision, reviewedById: "private reviewer", reviewedAt: now }],
    };
    mocks.bookingFindMany.mockResolvedValue([reported]);
    mocks.lessonFindFirst.mockResolvedValue({ ...lesson, bookings: [reported] });
    const [record] = await getStudentLessonBookings();
    const details = await getStudentLessonDetails(lessonId);
    expect(record).toMatchObject({ absenceReviewStatus, status: "CONFIRMED" });
    expect(details?.booking).toMatchObject({ absenceReviewStatus, status: "CONFIRMED" });
    expect(details?.booking?.absenceReviewOutcome).toEqual(absenceReviewVersion > 0 ? decision : null);
    expect(record).not.toHaveProperty("absenceReviewOutcome");
    for (const result of [record, details?.booking]) {
      expect(result).not.toHaveProperty("absenceReviewVersion");
      expect(result).not.toHaveProperty("absenceDetails");
      expect(result).not.toHaveProperty("absenceReviews");
      expect(result).not.toHaveProperty("reviewedById");
    }
  });

  it("returns serialized booking and lesson information", async () => {
    mocks.bookingFindMany.mockResolvedValue([
      {
        ...booking,
        lesson,
      },
    ]);

    expect(
      await getStudentLessonBookings(),
    ).toEqual([
      {
        id: bookingId,
        status: "REQUESTED",
        attendanceStatus: "NOT_RECORDED",
        absenceReviewStatus: "NOT_REPORTED",
        requestedAt: now.toISOString(),
        confirmedAt: null,
        declinedAt: null,
        cancelledAt: null, expiredAt: null,
        lesson: {
          id: lessonId,
          title: lesson.title,
          kind: lesson.kind,
          status: lesson.status,
          startsAt:
            lesson.startsAt.toISOString(),
          endsAt:
            lesson.endsAt.toISOString(),
          timeZone: lesson.timeZone,
        },
      },
    ]);
  });

  it.each([
    "REQUESTED",
    "CONFIRMED",
    "DECLINED",
    "CANCELLED",
  ])(
    "preserves %s booking records in history",
    async (status) => {
      mocks.bookingFindMany.mockResolvedValue([
        {
          ...booking,
          status,
          lesson,
        },
      ]);

      const result =
        await getStudentLessonBookings();

      expect(result).toHaveLength(1);
      expect(result[0].status).toBe(status);
    },
  );

  it("serializes cancellation timestamps", async () => {
    mocks.bookingFindMany.mockResolvedValue([
      {
        ...booking,
        status: "CANCELLED",
        cancelledAt: now,
        lesson,
      },
    ]);

    const result =
      await getStudentLessonBookings();

    expect(
      result[0].cancelledAt,
    ).toBe(now.toISOString());
  });

  it("orders bookings by lesson start time", async () => {
    await getStudentLessonBookings();

    expect(
      mocks.bookingFindMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: {
          lesson: {
            startsAt: "asc",
          },
        },
      }),
    );
  });

  it("returns an empty array for students without bookings", async () => {
    expect(
      await getStudentLessonBookings(),
    ).toEqual([]);
  });

  it("does not retrieve bookings when authorization fails", async () => {
    mocks.requireStudentWorkspaceAccess
      .mockRejectedValue(
        new Error("Forbidden"),
      );

    await expect(
      getStudentLessonBookings(),
    ).rejects.toThrow("Forbidden");

    expect(
      mocks.bookingFindMany,
    ).not.toHaveBeenCalled();
  });
});

describe("student lesson details authorization", () => {
  it("rejects malformed lesson IDs before querying the database", async () => {
    expect(
      await getStudentLessonDetails("invalid-id"),
    ).toBeNull();

    expect(
      mocks.lessonFindFirst,
    ).not.toHaveBeenCalled();
  });

  it("restricts details to existing bookings or published future lessons from the assigned teacher", async () => {
    await getStudentLessonDetails(lessonId);

    expect(
      mocks.lessonFindFirst,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: lessonId,
          OR: [
            {
              bookings: {
                some: {
                  studentId,
                },
              },
            },
            {
              teacherId,
              status: "PUBLISHED",
              startsAt: {
                gt: now,
              },
            },
          ],
        },
      }),
    );
  });

  it("restricts unassigned students to their existing booking records", async () => {
    mocks.requireStudentWorkspaceAccess
      .mockResolvedValue({
        ...identity,
        student: {
          ...student,
          teacherId: null,
        },
      });

    mocks.lessonFindFirst.mockResolvedValue({
      ...lesson,
      bookings: [booking],
    });

    await getStudentLessonDetails(lessonId);

    expect(
      mocks.lessonFindFirst,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: lessonId,
          OR: [
            {
              bookings: {
                some: {
                  studentId,
                },
              },
            },
          ],
        },
      }),
    );
  });

  it("selects only the authenticated student's booking", async () => {
    await getStudentLessonDetails(lessonId);

    expect(
      mocks.lessonFindFirst,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          bookings: {
            where: {
              studentId,
            },
            select: {
              id: true,
              status: true,
              requestedAt: true,
              confirmedAt: true,
              declinedAt: true,
              cancelledAt: true, expiredAt: true,
              absenceNotifiedAt: true,
              absenceReviewVersion: true,
              attendanceStatus: true,
              classAccountingStatus: true,
              absenceReviews: {
                select: { revision: true, attendanceStatus: true, classAccountingStatus: true, studentMessage: true },
                orderBy: { revision: "desc" },
                take: 1,
              },
              cancelledByStudent: true,
            },
            take: 1,
          },
        }),
      }),
    );
  });

  it("returns null when no accessible lesson exists", async () => {
    mocks.lessonFindFirst.mockResolvedValue(null);

    expect(
      await getStudentLessonDetails(lessonId),
    ).toBeNull();
  });
  it("returns published feedback only for the authenticated student's own booking", async () => {
    mocks.lessonFindFirst.mockResolvedValue({
      ...lesson,
      kind: "INDIVIDUAL",
      startsAt: new Date(now.getTime() - 3_600_000),
      endsAt: new Date(now.getTime() - 60_000),
      bookings: [{
        id: bookingId,
        status: "CONFIRMED",
        requestedAt: null,
        confirmedAt: now,
        declinedAt: null,
        cancelledAt: null, expiredAt: null,
      }],
    });
    mocks.assessmentFindFirst.mockResolvedValue({
      observations: "Good participation",
      strengths: "Clear communication",
      areasForImprovement: null,
      pronunciationNotes: null,
      nextSteps: "Practice speaking",
      publishedAt: now,
    });

    const result = await getStudentLessonDetails(lessonId);

    expect(mocks.assessmentFindFirst).toHaveBeenCalledWith({
      where: {
        lessonBookingId: bookingId,
        publishedAt: { not: null },
      },
      select: {
        observations: true,
        strengths: true,
        areasForImprovement: true,
        pronunciationNotes: true,
        nextSteps: true,
        publishedAt: true,
      },
    });
    expect(result?.booking?.assessment).toMatchObject({
      observations: "Good participation",
      strengths: "Clear communication",
      nextSteps: "Practice speaking",
      publishedAt: now.toISOString(),
    });
  });

  it("does not query feedback when the student has no booking for the lesson", async () => {
    await getStudentLessonDetails(lessonId);

    expect(mocks.assessmentFindFirst).not.toHaveBeenCalled();
  });

  it("does not query feedback for a requested booking even after an individual lesson ends", async () => {
    mocks.lessonFindFirst.mockResolvedValue({
      ...lesson,
      kind: "INDIVIDUAL",
      endsAt: new Date(now.getTime() - 60_000),
      bookings: [{
        ...booking,
        status: "REQUESTED",
      }],
    });

    await getStudentLessonDetails(lessonId);

    expect(mocks.assessmentFindFirst).not.toHaveBeenCalled();
  });


  it("does not retrieve details when authorization fails", async () => {
    mocks.requireStudentWorkspaceAccess
      .mockRejectedValue(
        new Error("Forbidden"),
      );

    await expect(
      getStudentLessonDetails(lessonId),
    ).rejects.toThrow("Forbidden");

    expect(
      mocks.lessonFindFirst,
    ).not.toHaveBeenCalled();
  });
});

describe("student lesson details booking controls", () => {
  it("allows a booking request for an available future published lesson", async () => {
    const result =
      await getStudentLessonDetails(lessonId);

    expect(result).toMatchObject({
      remainingCapacity: 3,
      canRequestBooking: true,
      canCancelBooking: false,
      booking: null,
    });
  });

  it("does not allow booking requests when capacity is full", async () => {
    mocks.lessonFindFirst.mockResolvedValue({
      ...lesson,
      bookings: [],
      _count: {
        bookings: 4,
      },
    });

    expect(
      await getStudentLessonDetails(lessonId),
    ).toMatchObject({
      remainingCapacity: 0,
      canRequestBooking: false,
      canCancelBooking: false,
    });
  });

  it("never returns negative remaining capacity", async () => {
    mocks.lessonFindFirst.mockResolvedValue({
      ...lesson,
      bookings: [],
      _count: {
        bookings: 5,
      },
    });

    expect(
      await getStudentLessonDetails(lessonId),
    ).toMatchObject({
      remainingCapacity: 0,
      canRequestBooking: false,
    });
  });

  it.each([
    "REQUESTED",
    "CONFIRMED",
  ])(
    "allows cancellation of a future %s booking",
    async (status) => {
      mocks.lessonFindFirst.mockResolvedValue({
        ...lesson,
        bookings: [
          {
            ...booking,
            status,
          },
        ],
      });

      expect(
        await getStudentLessonDetails(lessonId),
      ).toMatchObject({
        canRequestBooking: false,
        canCancelBooking: true,
        booking: {
          id: bookingId,
          status,
        },
      });
    },
  );

  it.each([
    "DECLINED",
    "CANCELLED",
  ])(
    "does not allow cancellation or rebooking of a %s booking",
    async (status) => {
      mocks.lessonFindFirst.mockResolvedValue({
        ...lesson,
        bookings: [
          {
            ...booking,
            status,
          },
        ],
      });

      expect(
        await getStudentLessonDetails(lessonId),
      ).toMatchObject({
        canRequestBooking: false,
        canCancelBooking: false,
      });
    },
  );

  it.each([
    "DRAFT",
    "COMPLETED",
    "CANCELLED",
  ])(
    "does not offer booking actions for a %s lesson",
    async (status) => {
      mocks.lessonFindFirst.mockResolvedValue({
        ...lesson,
        status,
        bookings: [booking],
      });

      expect(
        await getStudentLessonDetails(lessonId),
      ).toMatchObject({
        canRequestBooking: false,
        canCancelBooking: false,
      });
    },
  );

  it("does not allow cancellation after the lesson has started", async () => {
    mocks.lessonFindFirst.mockResolvedValue({
      ...lesson,
      startsAt: new Date(
        now.getTime() - 60_000,
      ),
      endsAt: new Date(
        now.getTime() + 60_000,
      ),
      bookings: [booking],
    });

    expect(
      await getStudentLessonDetails(lessonId),
    ).toMatchObject({
      canRequestBooking: false,
      canCancelBooking: false,
    });
  });

  it("does not allow cancellation at the exact lesson start time", async () => {
    mocks.lessonFindFirst.mockResolvedValue({
      ...lesson,
      startsAt: now,
      bookings: [booking],
    });

    expect(
      await getStudentLessonDetails(lessonId),
    ).toMatchObject({
      canRequestBooking: false,
      canCancelBooking: false,
    });
  });

  it.each([
    [24 * 60 * 60_000, true, false],
    [24 * 60 * 60_000 - 1, false, true],
    [0, false, false],
  ] as const)("enforces the exact cancellation/absence boundary at %i ms", async (offset, canCancelBooking, canNotifyAbsence) => {
    mocks.lessonFindFirst.mockResolvedValue({
      ...lesson,
      startsAt: new Date(now.getTime() + offset),
      endsAt: new Date(now.getTime() + offset + 60 * 60_000),
      bookings: [{ ...booking, status: "CONFIRMED" }],
    });
    expect(await getStudentLessonDetails(lessonId)).toMatchObject({ canCancelBooking, canNotifyAbsence });
  });

  it("does not allow another absence report after one is recorded", async () => {
    mocks.lessonFindFirst.mockResolvedValue({
      ...lesson,
      startsAt: new Date(now.getTime() + 60_000),
      bookings: [{ ...booking, status: "CONFIRMED", absenceNotifiedAt: now }],
    });
    expect(await getStudentLessonDetails(lessonId)).toMatchObject({
      canCancelBooking: false,
      canNotifyAbsence: false,
      booking: { absenceNotifiedAt: now.toISOString(), absenceReviewStatus: "UNDER_REVIEW" },
    });
  });

  it.each([
    { revision: 1, attendanceStatus: "MISSED", classAccountingStatus: "USED" },
    { revision: 2, attendanceStatus: "EXCUSED_ABSENCE", classAccountingStatus: "USED" },
    { revision: 2, attendanceStatus: "MISSED", classAccountingStatus: "NOT_DECIDED" },
    null,
  ])("does not expose missing or inconsistent current snapshots: %j", async (snapshot) => {
    mocks.lessonFindFirst.mockResolvedValue({ ...lesson, bookings: [{
      ...booking, status: "CONFIRMED", absenceNotifiedAt: now, absenceReviewVersion: 2,
      attendanceStatus: "MISSED", classAccountingStatus: "USED",
      absenceReviews: snapshot ? [{ ...snapshot, studentMessage: "Do not expose" }] : [],
    }] });
    const result = await getStudentLessonDetails(lessonId);
    expect(result?.booking).toMatchObject({ absenceReviewStatus: "REVIEW_COMPLETED", absenceReviewOutcome: null });
    expect(JSON.stringify(result)).not.toContain("Do not expose");
  });

  it.each([
    { bookingStatus: "CANCELLED", lessonStatus: "CANCELLED", kind: "INDIVIDUAL", lessonTeacher: teacherId },
    { bookingStatus: "CONFIRMED", lessonStatus: "PUBLISHED", kind: "GROUP", lessonTeacher: teacherId },
    { bookingStatus: "CONFIRMED", lessonStatus: "PUBLISHED", kind: "INDIVIDUAL", lessonTeacher: "former-teacher" },
  ])("keeps an ineligible report visible without marking it pending: %j", async ({ bookingStatus, lessonStatus, kind, lessonTeacher }) => {
    const currentLesson = { ...lesson, status: lessonStatus, kind, teacherId: lessonTeacher };
    const current = { ...booking, status: bookingStatus, absenceNotifiedAt: now, lesson: currentLesson };
    mocks.bookingFindMany.mockResolvedValue([current]);
    mocks.lessonFindFirst.mockResolvedValue({ ...currentLesson, bookings: [current] });
    expect((await getStudentLessonBookings())[0]).toMatchObject({ absenceReviewStatus: "REVIEW_UNAVAILABLE" });
    expect((await getStudentLessonDetails(lessonId))?.booking).toMatchObject({ absenceReviewStatus: "REVIEW_UNAVAILABLE", absenceReviewOutcome: null });
  });

  it("does not expose absence submission for a former teacher's booking", async () => {
    mocks.lessonFindFirst.mockResolvedValue({
      ...lesson, teacherId: "former-teacher", startsAt: new Date(now.getTime() + 60_000),
      bookings: [{ ...booking, status: "CONFIRMED" }],
    });
    expect(await getStudentLessonDetails(lessonId)).toMatchObject({ canNotifyAbsence: false });
  });

  it("identifies a recorded student cancellation separately from other cancellations", async () => {
    mocks.lessonFindFirst.mockResolvedValue({
      ...lesson, status: "CANCELLED",
      bookings: [{ ...booking, status: "CANCELLED", cancelledAt: now, cancelledByStudent: true }],
    });
    expect(await getStudentLessonDetails(lessonId)).toMatchObject({
      canCancelBooking: false,
      canNotifyAbsence: false,
      booking: { status: "CANCELLED", cancelledByStudent: true },
    });
  });

  it("returns only permitted fields in lesson details", async () => {
    mocks.lessonFindFirst.mockResolvedValue({
      ...lesson,
      teacherId,
      revision: 1,
      bookings: [
        {
          ...booking,
          studentId,
          internalField: "private",
        },
      ],
    });

    expect(
      await getStudentLessonDetails(lessonId),
    ).toEqual({
      id: lessonId,
      title: lesson.title,
      kind: lesson.kind,
      status: lesson.status,
      startsAt:
        lesson.startsAt.toISOString(),
      endsAt:
        lesson.endsAt.toISOString(),
      timeZone: lesson.timeZone,
      teacher: lesson.teacher,
      remainingCapacity: 3,
      canRequestBooking: false,
      canCancelBooking: true,
      canNotifyAbsence: false,
      booking: {
        id: bookingId,
        status: "REQUESTED",
        requestedAt: now.toISOString(),
        confirmedAt: null,
        declinedAt: null,
        cancelledAt: null, expiredAt: null,
        absenceNotifiedAt: null,
        absenceReviewStatus: "NOT_REPORTED",
        absenceReviewOutcome: null,
        cancelledByStudent: false,
        assessment: null,
      },
    });
  });
});
