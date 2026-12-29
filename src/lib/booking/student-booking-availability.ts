import { Temporal } from "temporal-polyfill";

import { prisma } from "@/lib/prisma";
import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";
import { calculateAvailabilityForRange, canonicalizeIanaTimeZone, type AvailabilityDateOverride } from "@/lib/scheduling/availability-domain";
import { BOOKING_POLICY } from "@/lib/booking/booking-policy";

export type StudentBookableSlot = {
  startsAt: string;
  endsAt: string;
  startTime: string;
  endTime: string;
};

export type StudentBookableAvailability =
  | { status: "NO_TEACHER"; message: string }
  | { status: "NOT_CONFIGURED"; message: string }
  | { status: "READY"; teacherId: string; teacherName: string; timeZone: string; studentTimeZone: string | null; durationMinutes: 30 | 45 | 60; dates: Array<{ date: string; slots: StudentBookableSlot[] }> };

function toPrismaDate(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`);
}

/** Builds student-visible individual booking slots from the assigned teacher's existing schedule. */
export async function getStudentBookableAvailability(): Promise<StudentBookableAvailability> {
  const { student } = await requireStudentWorkspaceAccess();
  const teacherId = student.teacherId;

  if (!teacherId) {
    return { status: "NO_TEACHER", message: "You need an assigned teacher before you can book a class." };
  }

  const [preferences, teacher] = await Promise.all([
    prisma.teacherSchedulingPreferences.findUnique({
      where: { teacherId },
      select: {
        id: true,
        timeZone: true,
        individualLessonDurationMinutes: true,
        weeklyIntervals: { select: { dayOfWeek: true, startMinute: true, endMinute: true } },
      },
    }),
    prisma.user.findUnique({ where: { id: teacherId }, select: { name: true } }),
  ]);

  const timeZone = preferences?.timeZone ? canonicalizeIanaTimeZone(preferences.timeZone) : null;
  const duration = preferences?.individualLessonDurationMinutes;
  if (!preferences || !timeZone || !teacher || ![30, 45, 60].includes(duration ?? 0)) {
    return { status: "NOT_CONFIGURED", message: "Your teacher has not finished configuring individual-class availability yet." };
  }

  const durationMinutes = duration as 30 | 45 | 60;
  const today = Temporal.Now.plainDateISO(timeZone);
  const fromDate = today.toString();
  const toDateExclusive = today.add({ days: BOOKING_POLICY.proposed.bookingHorizonDays + 1 }).toString();
  const storedOverrides = await prisma.availabilityDateOverride.findMany({
    where: {
      preferencesId: preferences.id,
      date: { gte: toPrismaDate(fromDate), lt: toPrismaDate(toDateExclusive) },
    },
    select: { date: true, intervals: { select: { startMinute: true, endMinute: true } } },
  });
  const dateOverrides: AvailabilityDateOverride[] = storedOverrides.map((override) => ({
    date: override.date.toISOString().slice(0, 10),
    intervals: override.intervals,
  }));

  const availability = calculateAvailabilityForRange({
    fromDate,
    toDateExclusive,
    timeZone,
    weeklyIntervals: preferences.weeklyIntervals,
    dateOverrides,
  });

  const rangeStart = new Date(Date.now() - 24 * 60 * 60_000);
  const rangeEnd = new Date(Date.now() + (BOOKING_POLICY.proposed.bookingHorizonDays + 2) * 24 * 60 * 60_000);
  const [busyLessons, studentBookings] = await Promise.all([
    prisma.lesson.findMany({
      where: {
        teacherId,
        status: { in: ["PUBLISHED", "COMPLETED"] },
        startsAt: { lt: rangeEnd },
        endsAt: { gt: rangeStart },
      },
      select: { startsAt: true, endsAt: true },
    }),
    prisma.lessonBooking.findMany({
      where: {
        studentId: student.id,
        status: "CONFIRMED",
        lesson: { is: { status: { in: ["PUBLISHED", "COMPLETED"] }, startsAt: { lt: rangeEnd }, endsAt: { gt: rangeStart } } },
      },
      select: { lesson: { select: { startsAt: true, endsAt: true } } },
    }),
  ]);
  const busyIntervals = [
    ...busyLessons,
    ...studentBookings.map((booking) => booking.lesson),
  ];

  const minimumStart = Date.now() + BOOKING_POLICY.current.minimumBookingNoticeHours * 60 * 60_000;
  const bufferMs = BOOKING_POLICY.current.conflictBufferMinutes * 60_000;
  const dates = new Map<string, StudentBookableSlot[]>();

  for (const window of availability.windows) {
    const windowStart = Temporal.Instant.from(window.start);
    const windowEnd = Temporal.Instant.from(window.end);
    const latestStart = windowEnd.subtract({ minutes: durationMinutes });

    for (let cursor = windowStart; Temporal.Instant.compare(cursor, latestStart) <= 0; cursor = cursor.add({ minutes: 1 })) {
      const local = cursor.toZonedDateTimeISO(timeZone);
      if (local.minute % BOOKING_POLICY.proposed.slotIncrementMinutes !== 0 || local.second !== 0 || local.millisecond !== 0) continue;

      const startMs = cursor.epochMilliseconds;
      const endMs = startMs + durationMinutes * 60_000;
      if (startMs < minimumStart) continue;
      const conflicts = busyIntervals.some((lesson) =>
        startMs < lesson.endsAt.getTime() + bufferMs &&
        endMs > lesson.startsAt.getTime() - bufferMs,
      );
      if (conflicts) continue;

      const end = cursor.add({ minutes: durationMinutes });
      const slots = dates.get(window.date) ?? [];
      slots.push({
        startsAt: cursor.toString(),
        endsAt: end.toString(),
        startTime: local.toPlainTime().toString({ smallestUnit: "minute" }),
        endTime: end.toZonedDateTimeISO(timeZone).toPlainTime().toString({ smallestUnit: "minute" }),
      });
      dates.set(window.date, slots);
    }
  }

  return {
    status: "READY",
    teacherId,
    teacherName: teacher.name,
    studentTimeZone: student.timeZone ?? null,
    timeZone,
    durationMinutes,
    dates: [...dates.entries()].sort(([left], [right]) => left.localeCompare(right)).map(([date, slots]) => ({ date, slots })),
  };
}
