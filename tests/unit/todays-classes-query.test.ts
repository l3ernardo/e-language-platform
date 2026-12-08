import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  requireTeacher: vi.fn(),
  lessonFindMany: vi.fn(),
}));

vi.mock(
  "@/lib/students/require-teacher",
  () => ({
    requireTeacher: mocks.requireTeacher,
  }),
);

vi.mock("@/lib/prisma", () => ({
  prisma: {
    lesson: {
      findMany: mocks.lessonFindMany,
    },
  },
}));

import {
  getTodaysClasses,
} from "@/lib/dashboard/todays-classes-query";

const teacherId = "teacher-1";

const timeZone = "America/Sao_Paulo";

const now = new Date(
  "2026-12-08T12:00:00Z",
);

const lesson = {
  id: "lesson-1",
  title: "English A1",
  kind: "INDIVIDUAL",
  status: "PUBLISHED",

  startsAt: new Date(
    "2026-12-08T13:00:00Z",
  ),

  endsAt: new Date(
    "2026-12-08T14:00:00Z",
  ),

  meeting: {
    meetingUrl:
      "https://meet.google.com/abc-defg-hij",
  },

  bookings: [
    {
      student: {
        name: "Test Student",
      },
    },
  ],
};

beforeEach(() => {
  vi.resetAllMocks();

  mocks.requireTeacher.mockResolvedValue({
    id: teacherId,
    role: "TEACHER",
  });

  mocks.lessonFindMany.mockResolvedValue([]);
});

describe("Today's classes query", () => {
  it("requires teacher authorization", async () => {
    await getTodaysClasses(timeZone, now);

    expect(
      mocks.requireTeacher,
    ).toHaveBeenCalledTimes(1);
  });

  it("does not query the database when authorization fails", async () => {
    mocks.requireTeacher.mockRejectedValue(
      new Error("Forbidden"),
    );

    await expect(
      getTodaysClasses(timeZone, now),
    ).rejects.toThrow("Forbidden");

    expect(
      mocks.lessonFindMany,
    ).not.toHaveBeenCalled();
  });

  it("restricts classes to the authenticated teacher and local day", async () => {
    await getTodaysClasses(timeZone, now);

    expect(
      mocks.lessonFindMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          teacherId,

          status: {
            in: [
              "PUBLISHED",
              "COMPLETED",
            ],
          },

          startsAt: {
            lt: new Date(
              "2026-12-09T03:00:00Z",
            ),
          },

          endsAt: {
            gt: new Date(
              "2026-12-08T03:00:00Z",
            ),
          },
        },
      }),
    );
  });

  it("restricts student bookings to confirmed teacher-owned records", async () => {
    await getTodaysClasses(timeZone, now);

    expect(
      mocks.lessonFindMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          bookings: expect.objectContaining({
            where: {
              status: "CONFIRMED",

              student: {
                teacherId,
              },
            },
          }),
        }),
      }),
    );
  });

  it("orders classes by start time", async () => {
    await getTodaysClasses(timeZone, now);

    expect(
      mocks.lessonFindMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [
          { startsAt: "asc" },
          { id: "asc" },
        ],
      }),
    );
  });

  it("returns serialized dashboard class data", async () => {
    mocks.lessonFindMany.mockResolvedValue([
      lesson,
    ]);

    const result = await getTodaysClasses(
      timeZone,
      now,
    );

    expect(result).toEqual([
      {
        id: "lesson-1",
        title: "English A1",
        kind: "INDIVIDUAL",
        status: "PUBLISHED",

        startsAt:
          "2026-12-08T13:00:00.000Z",

        endsAt:
          "2026-12-08T14:00:00.000Z",

        duration: 60,

        studentNames: ["Test Student"],

        meetingUrl:
          "https://meet.google.com/abc-defg-hij",

        href:
          "/teacher/calendar/lessons/lesson-1",
      },
    ]);
  });

  it("returns no classes when the schedule is empty", async () => {
    expect(
      await getTodaysClasses(timeZone, now),
    ).toEqual([]);
  });

  it("supports group classes with multiple students", async () => {
    mocks.lessonFindMany.mockResolvedValue([
      {
        ...lesson,
        kind: "GROUP",

        bookings: [
          {
            student: {
              name: "Student One",
            },
          },
          {
            student: {
              name: "Student Two",
            },
          },
        ],
      },
    ]);

    const result = await getTodaysClasses(
      timeZone,
      now,
    );

    expect(result[0].kind).toBe("GROUP");

    expect(result[0].studentNames).toEqual([
      "Student One",
      "Student Two",
    ]);
  });

  it("handles classes without confirmed students", async () => {
    mocks.lessonFindMany.mockResolvedValue([
      {
        ...lesson,
        bookings: [],
      },
    ]);

    const result = await getTodaysClasses(
      timeZone,
      now,
    );

    expect(
      result[0].studentNames,
    ).toEqual([]);
  });

  it("hides the meeting link when no meeting exists", async () => {
    mocks.lessonFindMany.mockResolvedValue([
      {
        ...lesson,
        meeting: null,
      },
    ]);

    const result = await getTodaysClasses(
      timeZone,
      now,
    );

    expect(
      result[0].meetingUrl,
    ).toBeNull();
  });

  it.each([
    "http://meet.google.com/abc-defg-hij",
    "https://example.com/meeting",
    "javascript:alert(1)",
    "https://meet.google.com.invalid/abc-defg-hij",
  ])(
    "rejects an invalid meeting URL: %s",
    async (meetingUrl) => {
      mocks.lessonFindMany.mockResolvedValue([
        {
          ...lesson,
          meeting: {
            meetingUrl,
          },
        },
      ]);

      const result = await getTodaysClasses(
        timeZone,
        now,
      );

      expect(
        result[0].meetingUrl,
      ).toBeNull();
    },
  );

  it("hides the meeting link for completed classes", async () => {
    mocks.lessonFindMany.mockResolvedValue([
      {
        ...lesson,
        status: "COMPLETED",
      },
    ]);

    const result = await getTodaysClasses(
      timeZone,
      now,
    );

    expect(
      result[0].meetingUrl,
    ).toBeNull();
  });

  it("hides the meeting link after the scheduled end", async () => {
    mocks.lessonFindMany.mockResolvedValue([
      {
        ...lesson,

        startsAt: new Date(
          "2026-12-08T10:00:00Z",
        ),

        endsAt: new Date(
          "2026-12-08T11:00:00Z",
        ),
      },
    ]);

    const result = await getTodaysClasses(
      timeZone,
      now,
    );

    expect(
      result[0].meetingUrl,
    ).toBeNull();
  });

  it("hides the meeting link at the exact end time", async () => {
    mocks.lessonFindMany.mockResolvedValue([
      {
        ...lesson,

        startsAt: new Date(
          "2026-12-08T11:00:00Z",
        ),

        endsAt: now,
      },
    ]);

    const result = await getTodaysClasses(
      timeZone,
      now,
    );

    expect(
      result[0].meetingUrl,
    ).toBeNull();
  });

  it("propagates database errors instead of returning an empty schedule", async () => {
    mocks.lessonFindMany.mockRejectedValue(
      new Error("Database unavailable"),
    );

    await expect(
      getTodaysClasses(timeZone, now),
    ).rejects.toThrow(
      "Database unavailable",
    );
  });
});