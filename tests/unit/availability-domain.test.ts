import { describe, expect, it } from "vitest";

import {
  calculateAvailabilityForRange,
  canonicalizeIanaTimeZone,
  validateAvailabilityIntervals,
  type AvailabilityWeekday,
} from "@/lib/scheduling/availability-domain";

const sunday: AvailabilityWeekday = "SUNDAY";

describe("availability domain", () => {
  it("allows adjacent intervals and intervals ending at midnight", () => {
    expect(
      validateAvailabilityIntervals([
        { startMinute: 0, endMinute: 30 },
        { startMinute: 30, endMinute: 1440 },
      ]),
    ).toBe(true);
  });

  it("rejects overlapping or cross-midnight intervals", () => {
    expect(
      validateAvailabilityIntervals([
        { startMinute: 540, endMinute: 660 },
        { startMinute: 600, endMinute: 720 },
      ]),
    ).toBe(false);
    expect(
      validateAvailabilityIntervals([
        { startMinute: 1380, endMinute: 60 },
      ]),
    ).toBe(false);
  });

  it("canonicalizes IANA aliases and rejects unsupported zones", () => {
    expect(canonicalizeIanaTimeZone("US/Eastern")).toBe(
      "America/New_York",
    );
    expect(canonicalizeIanaTimeZone("Not/A_Time_Zone")).toBeNull();
  });

  it("omits a weekly interval that falls entirely inside a DST gap", () => {
    const result = calculateAvailabilityForRange({
      fromDate: "2026-03-08",
      toDateExclusive: "2026-03-09",
      timeZone: "America/New_York",
      weeklyIntervals: [
        {
          dayOfWeek: sunday,
          startMinute: 120,
          endMinute: 180,
        },
      ],
      dateOverrides: [],
    });

    expect(result.windows).toEqual([]);
  });

  it("keeps the available instants on both sides of a DST gap", () => {
    const result = calculateAvailabilityForRange({
      fromDate: "2026-03-08",
      toDateExclusive: "2026-03-09",
      timeZone: "America/New_York",
      weeklyIntervals: [
        {
          dayOfWeek: sunday,
          startMinute: 90,
          endMinute: 210,
        },
      ],
      dateOverrides: [],
    });

    expect(result.windows).toEqual([
      {
        date: "2026-03-08",
        start: "2026-03-08T06:30Z",
        end: "2026-03-08T07:30Z",
        source: "weekly",
      },
    ]);
  });

  it("returns both instant windows for a repeated local time", () => {
    const result = calculateAvailabilityForRange({
      fromDate: "2026-11-01",
      toDateExclusive: "2026-11-02",
      timeZone: "America/New_York",
      weeklyIntervals: [
        {
          dayOfWeek: sunday,
          startMinute: 75,
          endMinute: 105,
        },
      ],
      dateOverrides: [],
    });

    expect(result.windows).toEqual([
      {
        date: "2026-11-01",
        start: "2026-11-01T05:15Z",
        end: "2026-11-01T05:45Z",
        source: "weekly",
      },
      {
        date: "2026-11-01",
        start: "2026-11-01T06:15Z",
        end: "2026-11-01T06:45Z",
        source: "weekly",
      },
    ]);
  });

  it("keeps intervals spanning a DST fold continuous in absolute time", () => {
    const result = calculateAvailabilityForRange({
      fromDate: "2026-11-01",
      toDateExclusive: "2026-11-02",
      timeZone: "America/New_York",
      weeklyIntervals: [
        {
          dayOfWeek: sunday,
          startMinute: 30,
          endMinute: 150,
        },
      ],
      dateOverrides: [],
    });

    expect(result.windows).toEqual([
      {
        date: "2026-11-01",
        start: "2026-11-01T04:30Z",
        end: "2026-11-01T07:30Z",
        source: "weekly",
      },
    ]);
  });

  it("uses a date override instead of the recurring schedule", () => {
    const result = calculateAvailabilityForRange({
      fromDate: "2026-03-08",
      toDateExclusive: "2026-03-09",
      timeZone: "America/New_York",
      weeklyIntervals: [
        {
          dayOfWeek: sunday,
          startMinute: 540,
          endMinute: 600,
        },
      ],
      dateOverrides: [
        {
          date: "2026-03-08",
          intervals: [{ startMinute: 660, endMinute: 720 }],
        },
      ],
    });

    expect(result.windows).toEqual([
      {
        date: "2026-03-08",
        start: "2026-03-08T15:00Z",
        end: "2026-03-08T16:00Z",
        source: "override",
      },
    ]);
  });

  it("treats an empty date override as all-day unavailable", () => {
    const result = calculateAvailabilityForRange({
      fromDate: "2026-03-08",
      toDateExclusive: "2026-03-09",
      timeZone: "America/New_York",
      weeklyIntervals: [
        {
          dayOfWeek: sunday,
          startMinute: 540,
          endMinute: 600,
        },
      ],
      dateOverrides: [{ date: "2026-03-08", intervals: [] }],
    });

    expect(result).toEqual({
      windows: [],
      unavailableDates: ["2026-03-08"],
    });
  });

  it("preserves wall-clock availability when the teacher changes zones", () => {
    const intervals = [
      {
        dayOfWeek: "MONDAY" as const,
        startMinute: 540,
        endMinute: 600,
      },
    ];
    const fromDate = "2026-06-15";
    const toDateExclusive = "2026-06-16";

    const newYork = calculateAvailabilityForRange({
      fromDate,
      toDateExclusive,
      timeZone: "America/New_York",
      weeklyIntervals: intervals,
      dateOverrides: [],
    });
    const chicago = calculateAvailabilityForRange({
      fromDate,
      toDateExclusive,
      timeZone: "America/Chicago",
      weeklyIntervals: intervals,
      dateOverrides: [],
    });

    expect(newYork.windows[0].start).toBe("2026-06-15T13:00Z");
    expect(chicago.windows[0].start).toBe("2026-06-15T14:00Z");
    expect(intervals[0]).toEqual({
      dayOfWeek: "MONDAY",
      startMinute: 540,
      endMinute: 600,
    });
  });
});
