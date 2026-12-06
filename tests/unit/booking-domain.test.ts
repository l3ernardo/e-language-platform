import { describe, expect, it } from "vitest";

import {
  canTransitionBookingStatus,
  canTransitionLessonStatus,
  hasRemainingCapacity,
  intervalsOverlap,
  isIntervalWithinAvailability,
  isValidLessonCapacity,
  isValidLessonInterval,
} from "@/lib/booking/booking-domain";

describe("booking interval rules", () => {
  it("uses half-open intervals so adjacent lessons do not overlap", () => {
    const first = {
      start: new Date("2026-03-02T09:00:00Z"),
      end: new Date("2026-03-02T09:45:00Z"),
    };
    const adjacent = {
      start: first.end,
      end: new Date("2026-03-02T10:30:00Z"),
    };

    expect(isValidLessonInterval(first)).toBe(true);
    expect(intervalsOverlap(first, adjacent)).toBe(false);
    expect(
      intervalsOverlap(first, {
        start: new Date("2026-03-02T09:44:00Z"),
        end: new Date("2026-03-02T10:00:00Z"),
      }),
    ).toBe(true);
  });

  it("rejects invalid and reversed intervals", () => {
    expect(
      isValidLessonInterval({
        start: new Date("invalid"),
        end: new Date("2026-03-02T10:00:00Z"),
      }),
    ).toBe(false);
    expect(
      isValidLessonInterval({
        start: new Date("2026-03-02T10:00:00Z"),
        end: new Date("2026-03-02T10:00:00Z"),
      }),
    ).toBe(false);
  });
});

describe("lesson capacity rules", () => {
  it("requires individual capacity one and permits multiple group seats", () => {
    expect(isValidLessonCapacity("INDIVIDUAL", 1)).toBe(true);
    expect(isValidLessonCapacity("INDIVIDUAL", 2)).toBe(false);
    expect(isValidLessonCapacity("GROUP", 5)).toBe(true);
    expect(hasRemainingCapacity("GROUP", 5, 4)).toBe(true);
    expect(hasRemainingCapacity("GROUP", 5, 5)).toBe(false);
  });
});

describe("booking state transitions", () => {
  it("allows only the supported lesson transitions", () => {
    expect(canTransitionLessonStatus("DRAFT", "PUBLISHED")).toBe(true);
    expect(canTransitionLessonStatus("PUBLISHED", "COMPLETED")).toBe(true);
    expect(canTransitionLessonStatus("COMPLETED", "PUBLISHED")).toBe(false);
    expect(canTransitionLessonStatus("CANCELLED", "PUBLISHED")).toBe(false);
  });

  it("limits booking transitions by actor and preserves terminal states", () => {
    expect(
      canTransitionBookingStatus("REQUESTED", "CONFIRMED", "TEACHER"),
    ).toBe(true);
    expect(
      canTransitionBookingStatus("REQUESTED", "DECLINED", "STUDENT"),
    ).toBe(false);
    expect(
      canTransitionBookingStatus("CONFIRMED", "CANCELLED", "STUDENT"),
    ).toBe(true);
    expect(
      canTransitionBookingStatus("CANCELLED", "REQUESTED", "STUDENT"),
    ).toBe(false);
  });
});

describe("teacher availability validation", () => {
  const mondaySchedule = [
    { dayOfWeek: "MONDAY" as const, startMinute: 540, endMinute: 600 },
  ];

  it("requires the whole lesson interval to fit configured availability", () => {
    expect(
      isIntervalWithinAvailability({
        interval: {
          start: new Date("2026-03-02T09:15:00Z"),
          end: new Date("2026-03-02T09:45:00Z"),
        },
        timeZone: "UTC",
        weeklyIntervals: mondaySchedule,
        dateOverrides: [],
      }),
    ).toBe(true);

    expect(
      isIntervalWithinAvailability({
        interval: {
          start: new Date("2026-03-02T09:45:00Z"),
          end: new Date("2026-03-02T10:15:00Z"),
        },
        timeZone: "UTC",
        weeklyIntervals: mondaySchedule,
        dateOverrides: [],
      }),
    ).toBe(false);
  });

  it("uses a date override instead of the weekly schedule", () => {
    const dateOverrides = [
      {
        date: "2026-03-02",
        intervals: [{ startMinute: 660, endMinute: 720 }],
      },
    ];

    expect(
      isIntervalWithinAvailability({
        interval: {
          start: new Date("2026-03-02T09:15:00Z"),
          end: new Date("2026-03-02T09:45:00Z"),
        },
        timeZone: "UTC",
        weeklyIntervals: mondaySchedule,
        dateOverrides,
      }),
    ).toBe(false);
    expect(
      isIntervalWithinAvailability({
        interval: {
          start: new Date("2026-03-02T11:15:00Z"),
          end: new Date("2026-03-02T11:45:00Z"),
        },
        timeZone: "UTC",
        weeklyIntervals: mondaySchedule,
        dateOverrides,
      }),
    ).toBe(true);
  });

  it("converts absolute instants using the teacher's IANA time zone", () => {
    expect(
      isIntervalWithinAvailability({
        interval: {
          start: new Date("2026-03-08T13:00:00Z"),
          end: new Date("2026-03-08T13:30:00Z"),
        },
        timeZone: "America/New_York",
        weeklyIntervals: [
          { dayOfWeek: "SUNDAY", startMinute: 540, endMinute: 600 },
        ],
        dateOverrides: [],
      }),
    ).toBe(true);
  });

  it("does not map nonexistent daylight-saving local times to instants", () => {
    expect(
      isIntervalWithinAvailability({
        interval: {
          start: new Date("2026-03-08T07:00:00Z"),
          end: new Date("2026-03-08T07:30:00Z"),
        },
        timeZone: "America/New_York",
        weeklyIntervals: [
          { dayOfWeek: "SUNDAY", startMinute: 120, endMinute: 180 },
        ],
        dateOverrides: [],
      }),
    ).toBe(false);
  });
});
