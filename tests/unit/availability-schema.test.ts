import { describe, expect, it } from "vitest";

import {
  availabilityDateOverrideSchema,
  availabilityRangeSchema,
  timeZoneSchema,
  weeklyAvailabilitySchema,
} from "@/lib/validations/availability.schema";
import {
  AVAILABILITY_WEEKDAYS,
  type AvailabilityInterval,
  type AvailabilityWeekday,
} from "@/lib/scheduling/availability-domain";

function emptyWeek(): Array<{
  dayOfWeek: AvailabilityWeekday;
  intervals: AvailabilityInterval[];
}> {
  return AVAILABILITY_WEEKDAYS.map((dayOfWeek) => ({
    dayOfWeek,
    intervals: [],
  }));
}

describe("availability schemas", () => {
  it("accepts multiple adjacent intervals and a 1440 end minute", () => {
    const week = emptyWeek();
    week[0].intervals = [
      { startMinute: 0, endMinute: 30 },
      { startMinute: 30, endMinute: 1440 },
    ];

    expect(weeklyAvailabilitySchema.safeParse(week).success).toBe(true);
  });

  it("rejects overlap and cross-midnight input", () => {
    const overlap = emptyWeek();
    overlap[0].intervals = [
      { startMinute: 540, endMinute: 660 },
      { startMinute: 600, endMinute: 720 },
    ];

    expect(weeklyAvailabilitySchema.safeParse(overlap).success).toBe(false);

    const crossMidnight = emptyWeek();
    crossMidnight[0].intervals = [
      { startMinute: 1380, endMinute: 60 },
    ];

    expect(
      weeklyAvailabilitySchema.safeParse(crossMidnight).success,
    ).toBe(false);
  });

  it("requires each weekday exactly once", () => {
    const week = emptyWeek();
    week[1].dayOfWeek = week[0].dayOfWeek;

    expect(weeklyAvailabilitySchema.safeParse(week).success).toBe(false);
  });

  it("rejects invalid IANA zones and accepts canonical zones", () => {
    expect(timeZoneSchema.safeParse("America/New_York")).toMatchObject({
      success: true,
      data: "America/New_York",
    });
    expect(timeZoneSchema.safeParse("UTC+03:00").success).toBe(false);
    expect(timeZoneSchema.safeParse("Not/A_Time_Zone").success).toBe(
      false,
    );
  });

  it("accepts an all-day unavailable date override", () => {
    expect(
      availabilityDateOverrideSchema.safeParse({
        date: "2026-03-08",
        intervals: [],
      }).success,
    ).toBe(true);
  });

  it("rejects invalid dates and calendar ranges over 62 days", () => {
    expect(
      availabilityDateOverrideSchema.safeParse({
        date: "2026-02-30",
        intervals: [],
      }).success,
    ).toBe(false);
    expect(
      availabilityRangeSchema.safeParse({
        fromDate: "2026-01-01",
        toDateExclusive: "2026-03-10",
      }).success,
    ).toBe(false);
  });
});
