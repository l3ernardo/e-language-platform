import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireTeacher: vi.fn(),
  preferencesFindUnique: vi.fn(),
  transactionPreferencesFindUnique: vi.fn(),
  preferencesUpsert: vi.fn(),
  preferencesUpdate: vi.fn(),
  preferencesUpdateMany: vi.fn(),
  weeklyDeleteMany: vi.fn(),
  weeklyCreateMany: vi.fn(),
  overrideUpsert: vi.fn(),
  overrideIntervalDeleteMany: vi.fn(),
  overrideIntervalCreateMany: vi.fn(),
  overrideDeleteMany: vi.fn(),
  lockQueryRaw: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock("@/lib/students/require-teacher", () => ({
  requireTeacher: mocks.requireTeacher,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    teacherSchedulingPreferences: {
      findUnique: mocks.preferencesFindUnique,
    },
    $transaction: mocks.transaction,
  },
}));

import type { Prisma } from "@/generated/prisma/client";
import {
  getAvailabilityCalendarData,
  getSchedulingSettings,
  saveIndividualLessonDuration,
  saveAvailabilityDateOverride,
  saveSchedulingTimeZone,
  saveWeeklyAvailability,
} from "@/lib/scheduling/availability-service";

const transaction = {
  $queryRaw: mocks.lockQueryRaw,
  teacherSchedulingPreferences: {
    findUnique: mocks.transactionPreferencesFindUnique,
    upsert: mocks.preferencesUpsert,
    update: mocks.preferencesUpdate,
    updateMany: mocks.preferencesUpdateMany,
  },
  weeklyAvailabilityInterval: {
    deleteMany: mocks.weeklyDeleteMany,
    createMany: mocks.weeklyCreateMany,
  },
  availabilityDateOverride: {
    upsert: mocks.overrideUpsert,
    deleteMany: mocks.overrideDeleteMany,
  },
  availabilityDateOverrideInterval: {
    deleteMany: mocks.overrideIntervalDeleteMany,
    createMany: mocks.overrideIntervalCreateMany,
  },
};

const storedSettings = {
  timeZone: "America/New_York",
  individualLessonDurationMinutes: 45,
  revision: 3,
  weeklyIntervals: [
    {
      id: "weekly-1",
      dayOfWeek: "MONDAY",
      startMinute: 540,
      endMinute: 600,
    },
  ],
  dateOverrides: [],
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.requireTeacher.mockResolvedValue({
    id: "teacher-1",
    role: "TEACHER",
  });
  mocks.preferencesFindUnique.mockResolvedValue(storedSettings);
  mocks.transactionPreferencesFindUnique.mockResolvedValue({
    id: "preferences-1",
    revision: 3,
    timeZone: "America/New_York",
  });
  mocks.preferencesUpsert.mockResolvedValue({
    id: "preferences-1",
    revision: 0,
    timeZone: null,
  });
  mocks.lockQueryRaw
    .mockResolvedValueOnce([
      { role: "TEACHER", banned: false, banExpires: null },
    ])
    .mockResolvedValueOnce([
      {
        id: "preferences-1",
        revision: 3,
        timeZone: "America/New_York",
      },
    ]);
  mocks.preferencesUpdateMany.mockResolvedValue({ count: 1 });
  mocks.weeklyDeleteMany.mockResolvedValue({ count: 1 });
  mocks.weeklyCreateMany.mockResolvedValue({ count: 1 });
  mocks.overrideUpsert.mockResolvedValue({ id: "override-1" });
  mocks.overrideIntervalDeleteMany.mockResolvedValue({ count: 1 });
  mocks.overrideIntervalCreateMany.mockResolvedValue({ count: 1 });
  mocks.overrideDeleteMany.mockResolvedValue({ count: 1 });
  mocks.transaction.mockImplementation(
    async (
      callback: (tx: Prisma.TransactionClient) => Promise<unknown>,
    ) => callback(transaction as unknown as Prisma.TransactionClient),
  );
});

describe("teacher availability service", () => {
  it("scopes settings reads to the authenticated teacher", async () => {
    await getSchedulingSettings();

    expect(mocks.requireTeacher).toHaveBeenCalledOnce();
    expect(mocks.preferencesFindUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { teacherId: "teacher-1" },
      }),
    );
  });

  it("returns the teacher-configured individual lesson duration", async () => {
    const result = await getSchedulingSettings();
    expect(result.individualLessonDurationMinutes).toBe(45);
  });

  it("saves only supported individual lesson durations using the scheduling revision", async () => {
    const result = await saveIndividualLessonDuration({ durationMinutes: 45, revision: 3 });
    expect(result).toEqual({ success: true, revision: 4 });
    expect(mocks.preferencesUpdate).toHaveBeenCalledWith({
      where: { teacherId: "teacher-1" },
      data: { individualLessonDurationMinutes: 45 },
    });

    const invalid = await saveIndividualLessonDuration({ durationMinutes: 50, revision: 4 });
    expect(invalid).toMatchObject({ success: false, reason: "VALIDATION" });
  });

  it("stops reads when teacher authorization fails", async () => {
    mocks.requireTeacher.mockRejectedValue(new Error("NEXT_REDIRECT:/unauthorized"));

    await expect(getSchedulingSettings()).rejects.toThrow(
      "NEXT_REDIRECT:/unauthorized",
    );

    expect(mocks.preferencesFindUnique).not.toHaveBeenCalled();
  });

  it("uses each current teacher identity for sequential settings reads", async () => {
    mocks.requireTeacher
      .mockResolvedValueOnce({ id: "teacher-a", role: "TEACHER" })
      .mockResolvedValueOnce({ id: "teacher-b", role: "TEACHER" });

    await getSchedulingSettings();
    await getSchedulingSettings();

    expect(
      mocks.preferencesFindUnique.mock.calls.map(
        ([query]) => query.where.teacherId,
      ),
    ).toEqual(["teacher-a", "teacher-b"]);
  });

  it("rechecks the current role while holding the user row lock", async () => {
    mocks.lockQueryRaw.mockReset();
    mocks.lockQueryRaw.mockResolvedValueOnce([
      { role: "ADMIN", banned: false, banExpires: null },
    ]);

    const result = await saveSchedulingTimeZone({
      timeZone: "America/New_York",
      revision: 3,
    });

    expect(result).toMatchObject({
      success: false,
      reason: "FORBIDDEN",
    });
    expect(mocks.preferencesUpsert).not.toHaveBeenCalled();
    expect(mocks.preferencesUpdate).not.toHaveBeenCalled();
  });

  it("rejects a stale revision before replacing weekly intervals", async () => {
    mocks.transactionPreferencesFindUnique.mockResolvedValue({
      id: "preferences-1",
      revision: 4,
      timeZone: "America/New_York",
    });
    mocks.lockQueryRaw.mockReset();
    mocks.lockQueryRaw
      .mockResolvedValueOnce([
        { role: "TEACHER", banned: false, banExpires: null },
      ])
      .mockResolvedValueOnce([
        {
          id: "preferences-1",
          revision: 4,
          timeZone: "America/New_York",
        },
      ]);

    const result = await saveWeeklyAvailability({
      revision: 3,
      weeklySchedule: [
        { dayOfWeek: "MONDAY", intervals: [] },
        { dayOfWeek: "TUESDAY", intervals: [] },
        { dayOfWeek: "WEDNESDAY", intervals: [] },
        { dayOfWeek: "THURSDAY", intervals: [] },
        { dayOfWeek: "FRIDAY", intervals: [] },
        { dayOfWeek: "SATURDAY", intervals: [] },
        { dayOfWeek: "SUNDAY", intervals: [] },
      ],
    });

    expect(result).toMatchObject({
      success: false,
      reason: "STALE_REVISION",
    });
    expect(mocks.weeklyDeleteMany).not.toHaveBeenCalled();
  });

  it("does not save wall-clock intervals until a time zone is configured", async () => {
    mocks.transactionPreferencesFindUnique.mockResolvedValue({
      id: "preferences-1",
      revision: 3,
      timeZone: null,
    });
    mocks.lockQueryRaw.mockReset();
    mocks.lockQueryRaw
      .mockResolvedValueOnce([
        { role: "TEACHER", banned: false, banExpires: null },
      ])
      .mockResolvedValueOnce([
        { id: "preferences-1", revision: 3, timeZone: null },
      ]);

    const result = await saveWeeklyAvailability({
      revision: 3,
      weeklySchedule: [
        { dayOfWeek: "MONDAY", intervals: [] },
        { dayOfWeek: "TUESDAY", intervals: [] },
        { dayOfWeek: "WEDNESDAY", intervals: [] },
        { dayOfWeek: "THURSDAY", intervals: [] },
        { dayOfWeek: "FRIDAY", intervals: [] },
        { dayOfWeek: "SATURDAY", intervals: [] },
        { dayOfWeek: "SUNDAY", intervals: [] },
      ],
    });

    expect(result).toMatchObject({
      success: false,
      reason: "TIME_ZONE_REQUIRED",
    });
    expect(mocks.weeklyDeleteMany).not.toHaveBeenCalled();
  });

  it("replaces weekly intervals only under the locked preference owner", async () => {
    const result = await saveWeeklyAvailability({
      revision: 3,
      teacherId: "another-teacher",
      weeklySchedule: [
        {
          dayOfWeek: "MONDAY",
          intervals: [{ startMinute: 540, endMinute: 600 }],
        },
        { dayOfWeek: "TUESDAY", intervals: [] },
        { dayOfWeek: "WEDNESDAY", intervals: [] },
        { dayOfWeek: "THURSDAY", intervals: [] },
        { dayOfWeek: "FRIDAY", intervals: [] },
        { dayOfWeek: "SATURDAY", intervals: [] },
        { dayOfWeek: "SUNDAY", intervals: [] },
      ],
    });

    expect(result).toEqual({ success: true, revision: 4 });
    expect(mocks.weeklyDeleteMany).toHaveBeenCalledWith({
      where: { preferencesId: "preferences-1" },
    });
    expect(mocks.weeklyCreateMany).toHaveBeenCalledWith({
      data: [
        {
          preferencesId: "preferences-1",
          dayOfWeek: "MONDAY",
          startMinute: 540,
          endMinute: 600,
        },
      ],
    });
    expect(mocks.preferencesUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "preferences-1",
          teacherId: "teacher-1",
          revision: 3,
        },
      }),
    );
  });

  it("stores empty date overrides under the teacher's own preferences", async () => {
    const result = await saveAvailabilityDateOverride({
      date: "2026-03-08",
      intervals: [],
      revision: 3,
    });

    expect(result).toEqual({ success: true, revision: 4 });
    expect(mocks.overrideUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          preferencesId_date: {
            preferencesId: "preferences-1",
            date: new Date("2026-03-08T00:00:00.000Z"),
          },
        },
        create: {
          preferencesId: "preferences-1",
          date: new Date("2026-03-08T00:00:00.000Z"),
        },
      }),
    );
    expect(mocks.overrideIntervalCreateMany).not.toHaveBeenCalled();
  });

  it("limits calendar reads to the authenticated teacher and requested dates", async () => {
    mocks.preferencesFindUnique.mockResolvedValue({
      timeZone: "America/New_York",
      weeklyIntervals: [
        {
          dayOfWeek: "MONDAY",
          startMinute: 540,
          endMinute: 600,
        },
      ],
      dateOverrides: [],
    });

    const result = await getAvailabilityCalendarData({
      fromDate: "2026-06-15",
      toDateExclusive: "2026-06-22",
    });

    expect(result.timeZone).toBe("America/New_York");
    expect(mocks.preferencesFindUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { teacherId: "teacher-1" },
        select: expect.objectContaining({
          dateOverrides: expect.objectContaining({
            where: {
              date: {
                gte: new Date("2026-06-15T00:00:00.000Z"),
                lt: new Date("2026-06-22T00:00:00.000Z"),
              },
            },
          }),
        }),
      }),
    );
    expect(result.events).toHaveLength(1);
    expect(result.events[0]).toMatchObject({
      title: "",
      start: "2026-06-15T13:00Z",
      end: "2026-06-15T14:00Z",
    });
  });

  it("serializes concurrent writes and rejects the second stale revision", async () => {
    let revision = 3;
    let timeZone = "America/New_York";
    let transactionTail = Promise.resolve();

    mocks.transactionPreferencesFindUnique.mockImplementation(async () => ({
      id: "preferences-1",
      revision,
      timeZone,
    }));
    mocks.lockQueryRaw.mockImplementation(
      async (query: TemplateStringsArray) => {
        const sql = query.join("");

        if (sql.includes('FROM "user"')) {
          return [{ role: "TEACHER", banned: false, banExpires: null }];
        }

        return [{ id: "preferences-1", revision, timeZone }];
      },
    );
    mocks.preferencesUpdate.mockImplementation(
      async ({ data }: { data: { timeZone: string } }) => {
        timeZone = data.timeZone;
      },
    );
    mocks.preferencesUpdateMany.mockImplementation(
      async ({ where }: { where: { revision: number } }) => {
        if (where.revision !== revision) {
          return { count: 0 };
        }
        revision += 1;
        return { count: 1 };
      },
    );
    mocks.transaction.mockImplementation(
      async (
        callback: (tx: Prisma.TransactionClient) => Promise<unknown>,
      ) => {
        const previous = transactionTail;
        let release: () => void = () => {};
        transactionTail = new Promise<void>((resolve) => {
          release = resolve;
        });
        await previous;

        try {
          return await callback(
            transaction as unknown as Prisma.TransactionClient,
          );
        } finally {
          release();
        }
      },
    );

    const results = await Promise.all([
      saveSchedulingTimeZone({
        timeZone: "America/Chicago",
        revision: 3,
      }),
      saveSchedulingTimeZone({
        timeZone: "America/Los_Angeles",
        revision: 3,
      }),
    ]);

    expect(results.filter((result) => result.success)).toHaveLength(1);
    expect(results.filter((result) => !result.success)).toMatchObject([
      { reason: "STALE_REVISION" },
    ]);
    expect(revision).toBe(4);
  });
});
