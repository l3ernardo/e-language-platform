import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  AVAILABILITY_WEEKDAYS,
  calculateAvailabilityForRange,
  canonicalizeIanaTimeZone,
  type AvailabilityDateOverride,
  type AvailabilityInterval,
  type AvailabilityWeekday,
} from "@/lib/scheduling/availability-domain";
import { mapAvailabilityToCalendarEvents } from "@/lib/scheduling/calendar-events";
import {
  availabilityDateOverrideSchema,
  availabilityRangeSchema,
  schedulingRevisionSchema,
  schedulingTimeZoneMutationSchema,
  weeklyAvailabilitySchema,
} from "@/lib/validations/availability.schema";
import { requireTeacher } from "@/lib/students/require-teacher";

type SettingsInterval = AvailabilityInterval & {
  id: string;
};

type SettingsOverride = {
  date: string;
  intervals: SettingsInterval[];
};

export type SchedulingSettings = {
  timeZone: string | null;
  individualLessonDurationMinutes: 30 | 45 | 60 | null;
  revision: number;
  weeklySchedule: Array<{
    dayOfWeek: AvailabilityWeekday;
    intervals: SettingsInterval[];
  }>;
  dateOverrides: SettingsOverride[];
};

export type SchedulingMutationResult =
  | { success: true; revision: number }
  | {
      success: false;
      reason:
        | "VALIDATION"
        | "STALE_REVISION"
        | "FORBIDDEN"
        | "TIME_ZONE_REQUIRED"
        | "NOT_FOUND";
      message: string;
    };

type LockedPreferences = {
  id: string;
  revision: number;
  timeZone: string | null;
};

class SchedulingRevisionConflictError extends Error {}
class SchedulingTimeZoneRequiredError extends Error {}
class SchedulingOverrideNotFoundError extends Error {}
class SchedulingAccessDeniedError extends Error {
  constructor() {
    super("Teacher access is no longer authorized.");
  }
}

function isSuspended(user: {
  banned: boolean | null;
  banExpires: Date | null;
}): boolean {
  return (
    Boolean(user.banned) &&
    (!user.banExpires || user.banExpires >= new Date())
  );
}

function toPrismaDate(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`);
}

function toDateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function emptySettings(): SchedulingSettings {
  return {
    timeZone: null,
    individualLessonDurationMinutes: null,
    revision: 0,
    weeklySchedule: AVAILABILITY_WEEKDAYS.map((dayOfWeek) => ({
      dayOfWeek,
      intervals: [],
    })),
    dateOverrides: [],
  };
}

function validateStoredTimeZone(timeZone: string | null): string | null {
  if (timeZone === null) {
    return null;
  }

  const canonicalTimeZone = canonicalizeIanaTimeZone(timeZone);

  if (!canonicalTimeZone) {
    throw new Error("Stored scheduling time zone is invalid.");
  }

  return canonicalTimeZone;
}

async function loadSettingsForTeacher(
  teacherId: string,
): Promise<SchedulingSettings> {
  const preferences = await prisma.teacherSchedulingPreferences.findUnique({
    where: { teacherId },
    select: {
      timeZone: true,
      individualLessonDurationMinutes: true,
      revision: true,
      weeklyIntervals: {
        orderBy: [{ dayOfWeek: "asc" }, { startMinute: "asc" }],
        select: {
          id: true,
          dayOfWeek: true,
          startMinute: true,
          endMinute: true,
        },
      },
      dateOverrides: {
        orderBy: { date: "asc" },
        select: {
          date: true,
          intervals: {
            orderBy: { startMinute: "asc" },
            select: {
              id: true,
              startMinute: true,
              endMinute: true,
            },
          },
        },
      },
    },
  });

  if (!preferences) {
    return emptySettings();
  }

  const weeklyByDay = new Map<
    AvailabilityWeekday,
    SettingsInterval[]
  >();

  for (const interval of preferences.weeklyIntervals) {
    const intervals = weeklyByDay.get(interval.dayOfWeek) ?? [];
    intervals.push({
      id: interval.id,
      startMinute: interval.startMinute,
      endMinute: interval.endMinute,
    });
    weeklyByDay.set(interval.dayOfWeek, intervals);
  }

  return {
    timeZone: validateStoredTimeZone(preferences.timeZone),
    individualLessonDurationMinutes: preferences.individualLessonDurationMinutes as 30 | 45 | 60 | null,
    revision: preferences.revision,
    weeklySchedule: AVAILABILITY_WEEKDAYS.map((dayOfWeek) => ({
      dayOfWeek,
      intervals: weeklyByDay.get(dayOfWeek) ?? [],
    })),
    dateOverrides: preferences.dateOverrides.map((override) => ({
      date: toDateString(override.date),
      intervals: override.intervals,
    })),
  };
}

export async function getSchedulingSettings(): Promise<SchedulingSettings> {
  const teacher = await requireTeacher();
  return loadSettingsForTeacher(teacher.id);
}

async function withSchedulingLock(
  teacherId: string,
  expectedRevision: number,
  requiresTimeZone: boolean,
  mutate: (
    transaction: Prisma.TransactionClient,
    preferences: LockedPreferences,
  ) => Promise<void>,
): Promise<number> {
  return prisma.$transaction(async (transaction) => {
    const lockedUsers = await transaction.$queryRaw<
      Array<{
        role: string;
        banned: boolean | null;
        banExpires: Date | null;
      }>
    >`
      SELECT "role", "banned", "banExpires"
      FROM "user"
      WHERE "id" = ${teacherId}
      FOR UPDATE
    `;
    const user = lockedUsers[0];

    if (!user || user.role !== "TEACHER" || isSuspended(user)) {
      throw new SchedulingAccessDeniedError();
    }

    const existing = await transaction.teacherSchedulingPreferences.findUnique({
      where: { teacherId },
      select: { id: true, revision: true, timeZone: true },
    });

    if (!existing && expectedRevision !== 0) {
      throw new SchedulingRevisionConflictError();
    }

    const preferences = existing
      ? existing
      : await transaction.teacherSchedulingPreferences.upsert({
          where: { teacherId },
          create: { teacherId },
          update: {},
          select: { id: true, revision: true, timeZone: true },
        });

    const lockedPreferences = await transaction.$queryRaw<
      LockedPreferences[]
    >`
      SELECT "id", "revision", "timeZone"
      FROM "TeacherSchedulingPreferences"
      WHERE "teacherId" = ${teacherId}
      FOR UPDATE
    `;
    const current = lockedPreferences[0];

    if (!current) {
      throw new Error("Scheduling preferences could not be locked.");
    }

    if (current.revision !== expectedRevision) {
      throw new SchedulingRevisionConflictError();
    }

    if (requiresTimeZone && !current.timeZone) {
      throw new SchedulingTimeZoneRequiredError();
    }

    await mutate(transaction, {
      id: preferences.id,
      revision: current.revision,
      timeZone: current.timeZone,
    });

    const updated = await transaction.teacherSchedulingPreferences.updateMany({
      where: {
        id: current.id,
        teacherId,
        revision: expectedRevision,
      },
      data: { revision: { increment: 1 } },
    });

    if (updated.count !== 1) {
      throw new SchedulingRevisionConflictError();
    }

    return expectedRevision + 1;
  });
}

async function runMutation(
  teacherId: string,
  expectedRevision: number,
  requiresTimeZone: boolean,
  mutate: (
    transaction: Prisma.TransactionClient,
    preferences: LockedPreferences,
  ) => Promise<void>,
): Promise<SchedulingMutationResult> {
  try {
    const revision = await withSchedulingLock(
      teacherId,
      expectedRevision,
      requiresTimeZone,
      mutate,
    );
    return { success: true, revision };
  } catch (error) {
    if (error instanceof SchedulingRevisionConflictError) {
      return {
        success: false,
        reason: "STALE_REVISION",
        message:
          "Availability changed in another session. Refresh and try again.",
      };
    }

    if (error instanceof SchedulingTimeZoneRequiredError) {
      return {
        success: false,
        reason: "TIME_ZONE_REQUIRED",
        message: "Choose and confirm a time zone before saving availability.",
      };
    }

    if (error instanceof SchedulingOverrideNotFoundError) {
      return {
        success: false,
        reason: "NOT_FOUND",
        message: "That date override could not be found.",
      };
    }

    if (error instanceof SchedulingAccessDeniedError) {
      return {
        success: false,
        reason: "FORBIDDEN",
        message: "Your teacher access is no longer active. Refresh the page.",
      };
    }

    throw error;
  }
}

function validationFailure(): SchedulingMutationResult {
  return {
    success: false,
    reason: "VALIDATION",
    message: "Review the scheduling values and try again.",
  };
}

export async function saveSchedulingTimeZone(
  input: unknown,
): Promise<SchedulingMutationResult> {
  const teacher = await requireTeacher();
  const parsed = schedulingTimeZoneMutationSchema.safeParse(input);

  if (!parsed.success) {
    return validationFailure();
  }

  return runMutation(
    teacher.id,
    parsed.data.revision,
    false,
    async (transaction) => {
      await transaction.teacherSchedulingPreferences.update({
        where: { teacherId: teacher.id },
        data: { timeZone: parsed.data.timeZone },
      });
    },
  );
}

export async function saveIndividualLessonDuration(
  input: unknown,
): Promise<SchedulingMutationResult> {
  const teacher = await requireTeacher();
  const parsed = z.object({
    durationMinutes: z.number().int().refine((value): value is 30 | 45 | 60 =>
      value === 30 || value === 45 || value === 60,
    ),
    revision: schedulingRevisionSchema,
  }).safeParse(input);

  if (!parsed.success) {
    return validationFailure();
  }

  return runMutation(
    teacher.id,
    parsed.data.revision,
    false,
    async (transaction) => {
      await transaction.teacherSchedulingPreferences.update({
        where: { teacherId: teacher.id },
        data: { individualLessonDurationMinutes: parsed.data.durationMinutes },
      });
    },
  );
}

export async function saveWeeklyAvailability(
  input: unknown,
): Promise<SchedulingMutationResult> {
  const teacher = await requireTeacher();
  const parsed = zWeeklyMutationSchema.safeParse(input);

  if (!parsed.success) {
    return validationFailure();
  }

  return runMutation(
    teacher.id,
    parsed.data.revision,
    true,
    async (transaction, preferences) => {
      await transaction.weeklyAvailabilityInterval.deleteMany({
        where: { preferencesId: preferences.id },
      });

      const intervals = parsed.data.weeklySchedule.flatMap(
        ({ dayOfWeek, intervals: dayIntervals }) =>
          dayIntervals.map((interval) => ({
            preferencesId: preferences.id,
            dayOfWeek,
            startMinute: interval.startMinute,
            endMinute: interval.endMinute,
          })),
      );

      if (intervals.length > 0) {
        await transaction.weeklyAvailabilityInterval.createMany({
          data: intervals,
        });
      }
    },
  );
}

export async function saveAvailabilityDateOverride(
  input: unknown,
): Promise<SchedulingMutationResult> {
  const teacher = await requireTeacher();
  const parsed = zDateOverrideMutationSchema.safeParse(input);

  if (!parsed.success) {
    return validationFailure();
  }

  return runMutation(
    teacher.id,
    parsed.data.revision,
    true,
    async (transaction, preferences) => {
      const date = toPrismaDate(parsed.data.date);
      const override = await transaction.availabilityDateOverride.upsert({
        where: {
          preferencesId_date: {
            preferencesId: preferences.id,
            date,
          },
        },
        create: {
          preferencesId: preferences.id,
          date,
        },
        update: {},
        select: { id: true },
      });

      await transaction.availabilityDateOverrideInterval.deleteMany({
        where: { overrideId: override.id },
      });

      if (parsed.data.intervals.length > 0) {
        await transaction.availabilityDateOverrideInterval.createMany({
          data: parsed.data.intervals.map((interval) => ({
            overrideId: override.id,
            startMinute: interval.startMinute,
            endMinute: interval.endMinute,
          })),
        });
      }
    },
  );
}

export async function deleteAvailabilityDateOverride(
  input: unknown,
): Promise<SchedulingMutationResult> {
  const teacher = await requireTeacher();
  const parsed = zDeleteOverrideMutationSchema.safeParse(input);

  if (!parsed.success) {
    return validationFailure();
  }

  return runMutation(
    teacher.id,
    parsed.data.revision,
    true,
    async (transaction, preferences) => {
      const deleted = await transaction.availabilityDateOverride.deleteMany({
        where: {
          preferencesId: preferences.id,
          date: toPrismaDate(parsed.data.date),
        },
      });

      if (deleted.count !== 1) {
        throw new SchedulingOverrideNotFoundError();
      }
    },
  );
}

export async function getAvailabilityCalendarData(
  input: unknown,
): Promise<{
  timeZone: string | null;
  events: ReturnType<typeof mapAvailabilityToCalendarEvents>;
}> {
  const teacher = await requireTeacher();
  const parsed = availabilityRangeSchema.safeParse(input);

  if (!parsed.success) {
    throw new RangeError("The requested calendar range is invalid.");
  }

  const preferences = await prisma.teacherSchedulingPreferences.findUnique({
    where: { teacherId: teacher.id },
    select: {
      timeZone: true,
      weeklyIntervals: {
        select: {
          dayOfWeek: true,
          startMinute: true,
          endMinute: true,
        },
      },
      dateOverrides: {
        where: {
          date: {
            gte: toPrismaDate(parsed.data.fromDate),
            lt: toPrismaDate(parsed.data.toDateExclusive),
          },
        },
        select: {
          date: true,
          intervals: {
            select: {
              startMinute: true,
              endMinute: true,
            },
          },
        },
      },
    },
  });

  if (!preferences) {
    return { timeZone: null, events: [] };
  }

  const timeZone = validateStoredTimeZone(preferences.timeZone);

  if (!timeZone) {
    return { timeZone: null, events: [] };
  }

  const dateOverrides: AvailabilityDateOverride[] =
    preferences.dateOverrides.map((override) => ({
      date: toDateString(override.date),
      intervals: override.intervals,
    }));
  const availability = calculateAvailabilityForRange({
    ...parsed.data,
    timeZone,
    weeklyIntervals: preferences.weeklyIntervals,
    dateOverrides,
  });

  return {
    timeZone,
    events: mapAvailabilityToCalendarEvents(
      availability.windows,
      availability.unavailableDates,
    ),
  };
}

export function getSchedulingTimeZoneOptions(): string[] {
  return ["UTC", ...Intl.supportedValuesOf("timeZone")]
    .filter((timeZone, index, values) => values.indexOf(timeZone) === index)
    .sort((left, right) => left.localeCompare(right));
}

const zWeeklyMutationSchema = z.object({
  revision: schedulingRevisionSchema,
  weeklySchedule: weeklyAvailabilitySchema,
});

const zDateOverrideMutationSchema = availabilityDateOverrideSchema.extend({
  revision: schedulingRevisionSchema,
});

const zDeleteOverrideMutationSchema = z.object({
  date: availabilityDateOverrideSchema.shape.date,
  revision: schedulingRevisionSchema,
});
