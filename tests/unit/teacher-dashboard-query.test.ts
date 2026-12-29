vi.mock("@/lib/booking/booking-expiry", () => ({ expirePendingBookingRequestsForTeacher: vi.fn() }));
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  requireTeacher: vi.fn(),
  studentCount: vi.fn(),
  bookingFindMany: vi.fn(),
}));

vi.mock(
  "@/lib/students/require-teacher",
  () => ({
    requireTeacher: mocks.requireTeacher,
  }),
);

vi.mock("@/lib/prisma", () => ({
  prisma: {
    student: {
      count: mocks.studentCount,
    },
    lessonBooking: {
      findMany: mocks.bookingFindMany,
    },
  },
}));

import {
  getTeacherDashboardData,
} from "@/lib/dashboard/teacher-dashboard-query";

const teacherId = "teacher-1";

beforeEach(() => {
  vi.resetAllMocks();

  mocks.requireTeacher.mockResolvedValue({
    id: teacherId,
    role: "TEACHER",
  });

  mocks.studentCount.mockResolvedValue(0);

  mocks.bookingFindMany.mockResolvedValue([]);
});

describe("teacher dashboard query", () => {
  it("requires teacher authorization", async () => {
    await getTeacherDashboardData();

    expect(
      mocks.requireTeacher,
    ).toHaveBeenCalledTimes(1);
  });

  it("counts only active teacher-owned students", async () => {
    await getTeacherDashboardData();

    expect(
      mocks.studentCount,
    ).toHaveBeenCalledWith({
      where: {
        teacherId,
        status: "ACTIVE",
      },
    });
  });

  it("restricts pending requests to teacher-owned published lessons and students", async () => {
    await getTeacherDashboardData();

    expect(
      mocks.bookingFindMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: "REQUESTED",
          lesson: {
            teacherId,
            status: "PUBLISHED",
          },
          student: {
            teacherId,
          },
        },
      }),
    );
  });

  it("returns the active student count", async () => {
    mocks.studentCount.mockResolvedValue(12);

    const result =
      await getTeacherDashboardData();

    expect(result.activeStudents).toBe(12);
  });

  it("returns an empty dashboard correctly", async () => {
    expect(
      await getTeacherDashboardData(),
    ).toEqual({
      activeStudents: 0,
      pendingActionsCount: 0,
      pendingActions: [],
    });
  });

it("uses the same data for pending count and actions", async () => {
  mocks.bookingFindMany.mockResolvedValue([
    {
      id: "booking-1",

      requestedAt: new Date(
        "2026-12-07T12:00:00Z",
      ),

      lesson: {
        id: "lesson-1",
        title: "English A1",

        startsAt: new Date(
          "2026-12-10T13:00:00Z",
        ),

        endsAt: new Date(
          "2026-12-10T14:00:00Z",
        ),
      },

      student: {
        name: "Test Student",
      },
    },
    {
      id: "booking-2",

      requestedAt: null,

      lesson: {
        id: "lesson-2",
        title: "Conversation",

        startsAt: new Date(
          "2026-12-11T13:00:00Z",
        ),

        endsAt: new Date(
          "2026-12-11T14:00:00Z",
        ),
      },

      student: {
        name: "Another Student",
      },
    },
  ]);

  const result =
    await getTeacherDashboardData();

  expect(
    result.pendingActionsCount,
  ).toBe(2);

  expect(
    result.pendingActionsCount,
  ).toBe(result.pendingActions.length);

  expect(result.pendingActions[0]).toEqual({
    id: "booking-1",

    type: "BOOKING_REQUEST",

    title: "Booking request",

    description:
      "Test Student requested to join English A1.",

    requestedAt:
      "2026-12-07T12:00:00.000Z",

    scheduledAt:
      "2026-12-10T13:00:00.000Z",

    scheduledEnd:
      "2026-12-10T14:00:00.000Z",

    actionLabel: "Review request",

    href:
      "/teacher/calendar/lessons/lesson-1",
  });

  expect(
    result.pendingActions[1].requestedAt,
  ).toBeNull();
});

  it("does not query data when authorization fails", async () => {
    mocks.requireTeacher.mockRejectedValue(
      new Error("Forbidden"),
    );

    await expect(
      getTeacherDashboardData(),
    ).rejects.toThrow("Forbidden");

    expect(
      mocks.studentCount,
    ).not.toHaveBeenCalled();

    expect(
      mocks.bookingFindMany,
    ).not.toHaveBeenCalled();
  });

  it("does not fabricate metrics when a query fails", async () => {
    mocks.studentCount.mockRejectedValue(
      new Error("Database unavailable"),
    );

    await expect(
      getTeacherDashboardData(),
    ).rejects.toThrow(
      "Database unavailable",
    );
  });
});
it("prioritizes requests by scheduled class start", async () => {
  await getTeacherDashboardData();

  expect(
    mocks.bookingFindMany,
  ).toHaveBeenCalledWith(
    expect.objectContaining({
      orderBy: [
        {
          lesson: {
            startsAt: "asc",
          },
        },
        { createdAt: "asc" },
        { id: "asc" },
      ],
    }),
  );
});

it("propagates booking query failures", async () => {
  mocks.bookingFindMany.mockRejectedValue(
    new Error("Booking query failed"),
  );

  await expect(
    getTeacherDashboardData(),
  ).rejects.toThrow(
    "Booking query failed",
  );
});

it("does not count active students as pending actions", async () => {
  mocks.studentCount.mockResolvedValue(25);

  mocks.bookingFindMany.mockResolvedValue([]);

  const result =
    await getTeacherDashboardData();

  expect(result.activeStudents).toBe(25);

  expect(
    result.pendingActionsCount,
  ).toBe(0);

  expect(
    result.pendingActions,
  ).toEqual([]);
});