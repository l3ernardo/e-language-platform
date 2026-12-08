import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  requireTeacher: vi.fn(),
  findStudent: vi.fn(),
  findLessons: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    student: {
      findFirst: mocks.findStudent,
    },

    lesson: {
      findMany: mocks.findLessons,
    },
  },
}));

vi.mock(
  "@/lib/students/require-teacher",
  () => ({
    requireTeacher: mocks.requireTeacher,
  }),
);

import {
  getStudentClasses,
} from "@/lib/students/student-classes-service";

const teacherId = "teacher-1";
const studentId = "student-1";

const now = Date.now();

type LessonStatus =
  | "DRAFT"
  | "PUBLISHED"
  | "CANCELLED"
  | "COMPLETED";

type BookingStatus =
  | "REQUESTED"
  | "CONFIRMED"
  | "DECLINED"
  | "CANCELLED";

function lesson(
  id: string,
  status: LessonStatus,
  bookingStatus: BookingStatus,
  offsetHours: number,
) {
  return {
    id,
    title: `Class ${id}`,
    kind: "INDIVIDUAL",
    status,

    startsAt: new Date(
      now + offsetHours * 3600000,
    ),

    endsAt: new Date(
      now + (offsetHours + 1) * 3600000,
    ),

    timeZone: "America/Sao_Paulo",

    bookings: [
      {
        id: `booking-${id}`,
        status: bookingStatus,
      },
    ],
  };
}

beforeEach(() => {
  vi.resetAllMocks();

  mocks.requireTeacher.mockResolvedValue({
    id: teacherId,
    role: "TEACHER",
  });

  mocks.findStudent.mockResolvedValue({
    id: studentId,
  });

  mocks.findLessons.mockResolvedValue([]);
});

describe("student class history", () => {
  it("queries only teacher-owned student classes", async () => {
    await getStudentClasses(studentId);

    expect(
      mocks.findStudent,
    ).toHaveBeenCalledWith({
      where: {
        id: studentId,
        teacherId,
      },

      select: {
        id: true,
      },
    });

    expect(
      mocks.findLessons,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          teacherId,

          bookings: {
            some: {
              studentId,

              student: {
                teacherId,
              },
            },
          },
        },

        select: expect.objectContaining({
          bookings: expect.objectContaining({
            where: {
              studentId,

              student: {
                teacherId,
              },
            },
          }),
        }),
      }),
    );
  });

  it("does not load classes for a foreign student", async () => {
    mocks.findStudent.mockResolvedValueOnce(
      null,
    );

    const result =
      await getStudentClasses(
        "foreign-student",
      );

    expect(result).toBeNull();

    expect(
      mocks.findLessons,
    ).not.toHaveBeenCalled();
  });

  it("returns empty collections and zero counts", async () => {
    const result =
      await getStudentClasses(studentId);

    expect(result).toMatchObject({
      classes: [],
      upcoming: [],
      completed: [],
      past: [],
      other: [],

      counts: {
        total: 0,
        upcoming: 0,
        completed: 0,
        cancelled: 0,
        pending: 0,
      },
    });
  });

  it("counts only future published confirmed classes as upcoming", async () => {
    mocks.findLessons.mockResolvedValueOnce([
      lesson(
        "confirmed",
        "PUBLISHED",
        "CONFIRMED",
        24,
      ),

      lesson(
        "requested",
        "PUBLISHED",
        "REQUESTED",
        48,
      ),

      lesson(
        "cancelled",
        "CANCELLED",
        "CONFIRMED",
        72,
      ),

      lesson(
        "draft",
        "DRAFT",
        "CONFIRMED",
        96,
      ),
    ]);

    const result =
      await getStudentClasses(studentId);

    expect(result?.counts.upcoming).toBe(1);

    expect(
      result?.upcoming.map((item) => item.id),
    ).toEqual(["confirmed"]);

    expect(result?.counts.pending).toBe(1);
  });

  it("counts only completed classes with confirmed bookings", async () => {
    mocks.findLessons.mockResolvedValueOnce([
      lesson(
        "completed",
        "COMPLETED",
        "CONFIRMED",
        -48,
      ),

      lesson(
        "cancelled-booking",
        "COMPLETED",
        "CANCELLED",
        -72,
      ),

      lesson(
        "not-completed",
        "PUBLISHED",
        "CONFIRMED",
        -24,
      ),
    ]);

    const result =
      await getStudentClasses(studentId);

    expect(result?.counts.completed).toBe(1);

    expect(
      result?.completed.map((item) => item.id),
    ).toEqual(["completed"]);

    expect(result?.past).toHaveLength(3);
  });

  it("orders past classes most recent first", async () => {
    mocks.findLessons.mockResolvedValueOnce([
      lesson(
        "older",
        "COMPLETED",
        "CONFIRMED",
        -96,
      ),

      lesson(
        "recent",
        "COMPLETED",
        "CONFIRMED",
        -24,
      ),
    ]);

    const result =
      await getStudentClasses(studentId);

    expect(
      result?.past.map((item) => item.id),
    ).toEqual(["recent", "older"]);
  });

  it("calculates class duration from stored timestamps", async () => {
    mocks.findLessons.mockResolvedValueOnce([
      lesson(
        "duration",
        "PUBLISHED",
        "CONFIRMED",
        24,
      ),
    ]);

    const result =
      await getStudentClasses(studentId);

    expect(
      result?.classes[0]?.durationMinutes,
    ).toBe(60);
  });

  it("counts cancelled lessons and bookings without double counting", async () => {
    mocks.findLessons.mockResolvedValueOnce([
      lesson(
        "lesson-cancelled",
        "CANCELLED",
        "CONFIRMED",
        24,
      ),

      lesson(
        "booking-cancelled",
        "PUBLISHED",
        "CANCELLED",
        48,
      ),

      lesson(
        "both-cancelled",
        "CANCELLED",
        "CANCELLED",
        72,
      ),
    ]);

    const result =
      await getStudentClasses(studentId);

    expect(result?.counts.cancelled).toBe(3);
    expect(result?.counts.upcoming).toBe(0);
  });

  it("excludes lessons without a matching booking", async () => {
    mocks.findLessons.mockResolvedValueOnce([
      {
        ...lesson(
          "missing-booking",
          "PUBLISHED",
          "CONFIRMED",
          24,
        ),

        bookings: [],
      },
    ]);

    const result =
      await getStudentClasses(studentId);

    expect(result?.classes).toHaveLength(0);
  });

  it("rejects requests without teacher authorization", async () => {
    mocks.requireTeacher.mockRejectedValueOnce(
      new Error("Unauthorized"),
    );

    await expect(
      getStudentClasses(studentId),
    ).rejects.toThrow("Unauthorized");

    expect(
      mocks.findStudent,
    ).not.toHaveBeenCalled();

    expect(
      mocks.findLessons,
    ).not.toHaveBeenCalled();
  });
});