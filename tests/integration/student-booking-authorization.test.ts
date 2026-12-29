
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  findUser: vi.fn(),
  findStudent: vi.fn(),

  lessonFindMany: vi.fn(),
  lessonFindFirst: vi.fn(),
  bookingFindMany: vi.fn(),

  redirect: vi.fn((path: string): never => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
}));

vi.mock("@/lib/auth", () => ({
  auth: {
    api: {
      getSession: mocks.getSession,
    },
  },
}));

vi.mock("next/headers", () => ({
  headers: vi.fn().mockResolvedValue(
    new Headers(),
  ),
}));

vi.mock("next/navigation", () => ({
  redirect: mocks.redirect,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: mocks.findUser,
    },

    student: {
      findUnique: mocks.findStudent,
    },

    lesson: {
      findMany: mocks.lessonFindMany,
      findFirst: mocks.lessonFindFirst,
    },

    lessonBooking: {
      findMany: mocks.bookingFindMany,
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

const studentAId =
  "550e8400-e29b-41d4-a716-446655440002";

const studentBId =
  "550e8400-e29b-41d4-a716-446655440003";

const bookingId =
  "550e8400-e29b-41d4-a716-446655440004";

const teacherAId = "teacher-a";
const teacherBId = "teacher-b";

const studentAUserId = "student-user-a";
const studentBUserId = "student-user-b";

const studentA = {
  id: studentAId,
  name: "Student A",
  email: "student-a@example.test",
  phone: null,
  status: "ACTIVE",
  teacherId: teacherAId,
};

const studentB = {
  id: studentBId,
  name: "Student B",
  email: "student-b@example.test",
  phone: null,
  status: "ACTIVE",
  teacherId: teacherBId,
};

type IdentityOptions = {
  id?: string;
  sessionRole?: string;
  databaseRole?: string;
  banned?: boolean;
  banExpires?: Date | null;
};

function mockIdentity({
  id = studentAUserId,
  sessionRole = "STUDENT",
  databaseRole = sessionRole,
  banned = false,
  banExpires = null,
}: IdentityOptions = {}) {
  mocks.getSession.mockResolvedValue({
    user: {
      id,
      name: "Authenticated User",
      email: `${id}@example.test`,
      role: sessionRole,
    },
  });

  mocks.findUser.mockResolvedValue({
    role: databaseRole,
    banned,
    banExpires,
  });
}

function authenticateStudentA() {
  mockIdentity({
    id: studentAUserId,
  });

  mocks.findStudent.mockResolvedValue(
    studentA,
  );
}

function authenticateStudentB() {
  mockIdentity({
    id: studentBUserId,
  });

  mocks.findStudent.mockResolvedValue(
    studentB,
  );
}

function expectNoBookingQueries() {
  expect(
    mocks.lessonFindMany,
  ).not.toHaveBeenCalled();

  expect(
    mocks.lessonFindFirst,
  ).not.toHaveBeenCalled();

  expect(
    mocks.bookingFindMany,
  ).not.toHaveBeenCalled();
}

async function expectAllQueriesDenied(
  redirectPath: string,
) {
  const expectedError =
    `NEXT_REDIRECT:${redirectPath}`;

  await expect(
    getAvailableStudentLessons(),
  ).rejects.toThrow(expectedError);

  await expect(
    getStudentLessonBookings(),
  ).rejects.toThrow(expectedError);

  await expect(
    getStudentLessonDetails(lessonId),
  ).rejects.toThrow(expectedError);

  expectNoBookingQueries();
}

beforeEach(() => {
  vi.resetAllMocks();

  mocks.getSession.mockResolvedValue(null);
  mocks.findUser.mockResolvedValue(null);
  mocks.findStudent.mockResolvedValue(null);

  mocks.lessonFindMany.mockResolvedValue([]);
  mocks.lessonFindFirst.mockResolvedValue(null);
  mocks.bookingFindMany.mockResolvedValue([]);
});

describe("student booking authorization", () => {
  it("denies all booking queries without an authenticated session", async () => {
    await expectAllQueriesDenied(
      "/sign-in",
    );

    expect(
      mocks.findUser,
    ).not.toHaveBeenCalled();

    expect(
      mocks.findStudent,
    ).not.toHaveBeenCalled();
  });

  it.each(["ADMIN", "TEACHER"])(
    "denies all student booking queries for the %s role",
    async (role) => {
      mockIdentity({
        sessionRole: role,
        databaseRole: role,
      });

      await expectAllQueriesDenied(
        "/unauthorized",
      );

      expect(
        mocks.findStudent,
      ).not.toHaveBeenCalled();
    },
  );

  it("denies suspended student accounts", async () => {
    mockIdentity({
      banned: true,
    });

    await expectAllQueriesDenied(
      "/unauthorized",
    );

    expect(
      mocks.findStudent,
    ).not.toHaveBeenCalled();
  });

  it("denies users without an academic student profile", async () => {
    mockIdentity();

    mocks.findStudent.mockResolvedValue(
      null,
    );

    await expectAllQueriesDenied(
      "/unauthorized",
    );
  });

  it.each(["INACTIVE", "ARCHIVED"])(
    "denies booking access for a %s academic profile",
    async (status) => {
      mockIdentity();

      mocks.findStudent.mockResolvedValue({
        ...studentA,
        status,
      });

      await expectAllQueriesDenied(
        "/unauthorized",
      );
    },
  );

  it("denies access when a stale STUDENT session belongs to a current TEACHER account", async () => {
    mockIdentity({
      sessionRole: "STUDENT",
      databaseRole: "TEACHER",
    });

    await expectAllQueriesDenied(
      "/unauthorized",
    );

    expect(
      mocks.findStudent,
    ).not.toHaveBeenCalled();
  });

  it("allows an active student using the current database role", async () => {
    mockIdentity({
      sessionRole: "ADMIN",
      databaseRole: "STUDENT",
    });

    mocks.findStudent.mockResolvedValue(
      studentA,
    );

    await expect(
      getStudentLessonBookings(),
    ).resolves.toEqual([]);

    expect(
      mocks.bookingFindMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          studentId: studentAId,
        },
      }),
    );
  });

  it("resolves the academic profile from the authenticated user ID", async () => {
    authenticateStudentA();

    await getStudentLessonBookings();

    expect(
      mocks.findStudent,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: studentAUserId,
        },
      }),
    );
  });
});

describe("student booking data isolation", () => {
  it("scopes booking history to Student A", async () => {
    authenticateStudentA();

    await getStudentLessonBookings();

    expect(
      mocks.bookingFindMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          studentId: studentAId,
        },
      }),
    );
  });

  it("scopes booking history to Student B", async () => {
    authenticateStudentB();

    await getStudentLessonBookings();

    expect(
      mocks.bookingFindMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          studentId: studentBId,
        },
      }),
    );
  });

  it("does not reuse Student A identity when Student B authenticates", async () => {
    authenticateStudentA();

    await getStudentLessonBookings();

    authenticateStudentB();

    await getStudentLessonBookings();

    expect(
      mocks.bookingFindMany,
    ).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: {
          studentId: studentAId,
        },
      }),
    );

    expect(
      mocks.bookingFindMany,
    ).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        where: {
          studentId: studentBId,
        },
      }),
    );

    expect(
      mocks.findStudent.mock.calls.map(
        ([query]) => query.where.userId,
      ),
    ).toEqual([
      studentAUserId,
      studentBUserId,
    ]);
  });

  it("does not reuse a previous student's identity after logout", async () => {
    authenticateStudentA();

    await getStudentLessonBookings();

    mocks.getSession.mockResolvedValue(
      null,
    );

    await expect(
      getStudentLessonBookings(),
    ).rejects.toThrow(
      "NEXT_REDIRECT:/sign-in",
    );

    expect(
      mocks.bookingFindMany,
    ).toHaveBeenCalledTimes(1);
  });

  it("scopes available lessons to the authenticated student's assigned teacher", async () => {
    authenticateStudentA();

    await getAvailableStudentLessons();

    expect(
      mocks.lessonFindMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          teacherId: teacherAId,
          bookings: {
            none: {
              studentId: studentAId,
            },
          },
        }),
      }),
    );
  });

  it("changes lesson discovery scope when the authenticated student changes", async () => {
    authenticateStudentA();

    await getAvailableStudentLessons();

    authenticateStudentB();

    await getAvailableStudentLessons();

    expect(
      mocks.lessonFindMany,
    ).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: expect.objectContaining({
          teacherId: teacherAId,
        }),
      }),
    );

    expect(
      mocks.lessonFindMany,
    ).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        where: expect.objectContaining({
          teacherId: teacherBId,
        }),
      }),
    );
  });

  it("returns no discoverable lessons without an assigned teacher", async () => {
    mockIdentity();

    mocks.findStudent.mockResolvedValue({
      ...studentA,
      teacherId: null,
    });

    expect(
      await getAvailableStudentLessons(),
    ).toEqual([]);

    expect(
      mocks.lessonFindMany,
    ).not.toHaveBeenCalled();
  });

  it("preserves access to personal booking history without an assigned teacher", async () => {
    mockIdentity();

    mocks.findStudent.mockResolvedValue({
      ...studentA,
      teacherId: null,
    });

    await getStudentLessonBookings();

    expect(
      mocks.bookingFindMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          studentId: studentAId,
        },
      }),
    );
  });
});

describe("student lesson details isolation", () => {
  it("uses the authenticated student and teacher when retrieving lesson details", async () => {
    authenticateStudentA();

    await getStudentLessonDetails(
      lessonId,
    );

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
                  studentId: studentAId,
                },
              },
            },
            {
              teacherId: teacherAId,
              status: "PUBLISHED",
              startsAt: {
                gt: expect.any(Date),
              },
            },
          ],
        },
      }),
    );
  });

  it("changes lesson details scope when the authenticated student changes", async () => {
    authenticateStudentA();

    await getStudentLessonDetails(
      lessonId,
    );

    authenticateStudentB();

    await getStudentLessonDetails(
      lessonId,
    );

    expect(
      mocks.lessonFindFirst,
    ).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        where: {
          id: lessonId,
          OR: [
            {
              bookings: {
                some: {
                  studentId: studentBId,
                },
              },
            },
            {
              teacherId: teacherBId,
              status: "PUBLISHED",
              startsAt: {
                gt: expect.any(Date),
              },
            },
          ],
        },
        select: expect.objectContaining({
          bookings: expect.objectContaining({
            where: {
              studentId: studentBId,
            },
          }),
        }),
      }),
    );
  });

  it("returns null when no authorized lesson record is found", async () => {
    authenticateStudentB();

    mocks.lessonFindFirst.mockResolvedValue(
      null,
    );

    expect(
      await getStudentLessonDetails(
        lessonId,
      ),
    ).toBeNull();
  });

  it("does not retrieve lesson details for an invalid identifier", async () => {
    authenticateStudentA();

    expect(
      await getStudentLessonDetails(
        "invalid-id",
      ),
    ).toBeNull();

    expect(
      mocks.lessonFindFirst,
    ).not.toHaveBeenCalled();
  });

  it("selects only the authenticated student's booking and aggregate confirmed capacity", async () => {
    authenticateStudentA();

    await getStudentLessonDetails(
      lessonId,
    );

    expect(
      mocks.lessonFindFirst,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          bookings: {
            where: {
              studentId: studentAId,
            },
            select: {
              id: true,
              status: true,
              requestedAt: true,
              confirmedAt: true,
              declinedAt: true,
              cancelledAt: true,
              expiredAt: true,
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

  it("does not expose internal participant or teacher fields in the response", async () => {
    authenticateStudentA();

    const requestedAt = new Date();

    const startsAt = new Date(
      Date.now() + 86_460_000,
    );

    const endsAt = new Date(
      startsAt.getTime() + 3_600_000,
    );

    mocks.lessonFindFirst.mockResolvedValue({
      id: lessonId,
      title: "English conversation",
      teacherId: teacherAId,
      kind: "GROUP",
      status: "PUBLISHED",
      capacity: 4,
      startsAt,
      endsAt,
      timeZone: "UTC",
      teacher: { name: "Teacher A", image: null },
      revision: 1,

      _count: {
        bookings: 1,
      },

      bookings: [
        {
          id: bookingId,
          studentId: studentAId,
          status: "REQUESTED",
          requestedAt,
          confirmedAt: null,
          declinedAt: null,
          cancelledAt: null,
          expiredAt: null,
          absenceNotifiedAt: null,
          absenceReviewVersion: 0,

          student: {
            name: studentA.name,
            email: studentA.email,
          },
        },
      ],
    });

    const result =
      await getStudentLessonDetails(
        lessonId,
      );

    expect(result).toEqual({
      id: lessonId,
      title: "English conversation",
      kind: "GROUP",
      status: "PUBLISHED",
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
      timeZone: "UTC",
      teacher: { name: "Teacher A", image: null },
      remainingCapacity: 3,
      canRequestBooking: false,
      canCancelBooking: true,
      canNotifyAbsence: false,
      booking: {
        id: bookingId,
        status: "REQUESTED",
        requestedAt:
          requestedAt.toISOString(),
        confirmedAt: null,
        declinedAt: null,
        cancelledAt: null,
          expiredAt: null,
        absenceNotifiedAt: null,
        absenceReviewStatus: "NOT_REPORTED",
        absenceReviewOutcome: null,
        cancelledByStudent: false,
        assessment: null,
      },
    });
  });

  it("restricts unassigned students to lessons with their own existing booking", async () => {
    mockIdentity();

    mocks.findStudent.mockResolvedValue({
      ...studentA,
      teacherId: null,
    });

    await getStudentLessonDetails(
      lessonId,
    );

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
                  studentId: studentAId,
                },
              },
            },
          ],
        },
      }),
    );
  });
});
