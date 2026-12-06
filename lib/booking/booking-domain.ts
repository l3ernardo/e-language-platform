import { Temporal } from "temporal-polyfill";

import type {
  LessonBookingStatus,
  LessonKind,
  LessonStatus,
} from "@/app/generated/prisma/enums";
import {
  calculateAvailabilityForRange,
  canonicalizeIanaTimeZone,
  type AvailabilityDateOverride,
  type WeeklyAvailabilityInterval,
} from "@/lib/scheduling/availability-domain";

export type InstantInterval = {
  start: Date;
  end: Date;
};

const lessonTransitions: Record<LessonStatus, readonly LessonStatus[]> = {
  DRAFT: ["PUBLISHED", "CANCELLED"],
  PUBLISHED: ["CANCELLED", "COMPLETED"],
  CANCELLED: [],
  COMPLETED: [],
};

export function isValidLessonInterval(
  interval: InstantInterval,
): boolean {
  return (
    interval.start instanceof Date &&
    interval.end instanceof Date &&
    Number.isFinite(interval.start.getTime()) &&
    Number.isFinite(interval.end.getTime()) &&
    interval.start < interval.end
  );
}

export function intervalsOverlap(
  left: InstantInterval,
  right: InstantInterval,
): boolean {
  return (
    isValidLessonInterval(left) &&
    isValidLessonInterval(right) &&
    left.start < right.end &&
    right.start < left.end
  );
}

export function isValidLessonCapacity(
  kind: LessonKind,
  capacity: number,
): boolean {
  return (
    Number.isInteger(capacity) &&
    capacity >= 1 &&
    capacity <= 2_147_483_647 &&
    (kind !== "INDIVIDUAL" || capacity === 1)
  );
}

export function hasRemainingCapacity(
  kind: LessonKind,
  capacity: number,
  confirmedBookings: number,
): boolean {
  return (
    isValidLessonCapacity(kind, capacity) &&
    Number.isInteger(confirmedBookings) &&
    confirmedBookings >= 0 &&
    confirmedBookings < capacity
  );
}

export function canTransitionLessonStatus(
  current: LessonStatus,
  next: LessonStatus,
): boolean {
  return lessonTransitions[current].includes(next);
}

export type BookingActor = "TEACHER" | "STUDENT";

export function canTransitionBookingStatus(
  current: LessonBookingStatus,
  next: LessonBookingStatus,
  actor: BookingActor,
): boolean {
  if (current === "REQUESTED") {
    if (actor === "TEACHER") {
      return ["CONFIRMED", "DECLINED", "CANCELLED"].includes(next);
    }

    return next === "CANCELLED";
  }

  return current === "CONFIRMED" && next === "CANCELLED";
}

export function getLocalAvailabilityDate(
  instant: Date,
  timeZone: string,
): string | null {
  if (!Number.isFinite(instant.getTime())) {
    return null;
  }

  const canonicalTimeZone = canonicalizeIanaTimeZone(timeZone);

  if (!canonicalTimeZone) {
    return null;
  }

  return Temporal.Instant.from(instant.toISOString())
    .toZonedDateTimeISO(canonicalTimeZone)
    .toPlainDate()
    .toString();
}

export function isIntervalWithinAvailability({
  interval,
  timeZone,
  weeklyIntervals,
  dateOverrides,
}: {
  interval: InstantInterval;
  timeZone: string;
  weeklyIntervals: WeeklyAvailabilityInterval[];
  dateOverrides: AvailabilityDateOverride[];
}): boolean {
  if (!isValidLessonInterval(interval)) {
    return false;
  }

  const canonicalTimeZone = canonicalizeIanaTimeZone(timeZone);
  const localDate = canonicalTimeZone
    ? getLocalAvailabilityDate(interval.start, canonicalTimeZone)
    : null;

  if (!canonicalTimeZone || !localDate) {
    return false;
  }

  const availability = calculateAvailabilityForRange({
    fromDate: localDate,
    toDateExclusive: Temporal.PlainDate.from(localDate)
      .add({ days: 1 })
      .toString(),
    timeZone: canonicalTimeZone,
    weeklyIntervals,
    dateOverrides,
  });
  const start = Temporal.Instant.from(interval.start.toISOString());
  const end = Temporal.Instant.from(interval.end.toISOString());

  return availability.windows.some((window) => {
    const windowStart = Temporal.Instant.from(window.start);
    const windowEnd = Temporal.Instant.from(window.end);

    return (
      Temporal.Instant.compare(windowStart, start) <= 0 &&
      Temporal.Instant.compare(end, windowEnd) <= 0
    );
  });
}
