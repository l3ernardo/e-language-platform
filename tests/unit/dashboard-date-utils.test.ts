import { describe, expect, it } from "vitest";

import {
  getDashboardGreeting,
  getFirstName,
  getLocalDayRange,
} from "@/lib/dashboard/dashboard-date-utils";

describe("getFirstName", () => {
  it("returns the first name", () => {
    expect(getFirstName("Chris Gameiro")).toBe("Chris");
  });

  it("handles surrounding whitespace", () => {
    expect(getFirstName("  Chris  Gameiro  ")).toBe(
      "Chris",
    );
  });

  it("handles empty names", () => {
    expect(getFirstName("   ")).toBe("");
  });
});

describe("getDashboardGreeting", () => {
  const timeZone = "America/Sao_Paulo";

  it.each([
    ["03:00", "Up late, Chris?"],
    ["07:59", "Up late, Chris?"],
    ["08:00", "Good morning, Chris"],
    ["14:59", "Good morning, Chris"],
    ["15:00", "Good afternoon, Chris"],
    ["20:59", "Good afternoon, Chris"],
    ["21:00", "Good evening, Chris"],
  ])(
    "returns the correct greeting at UTC %s",
    (utcTime, expected) => {
      const now = new Date(
        `2026-12-08T${utcTime}:00Z`,
      );

      expect(
        getDashboardGreeting(
          "Chris Gameiro",
          timeZone,
          now,
        ).greeting,
      ).toBe(expected);
    },
  );

  it("formats the local calendar date", () => {
    const result = getDashboardGreeting(
      "Chris Gameiro",
      timeZone,
      new Date("2026-12-08T12:00:00Z"),
    );

    expect(result.localDate).toBe(
      "Tuesday, December 8, 2026",
    );
  });

  it("handles local dates crossing UTC midnight", () => {
    const result = getDashboardGreeting(
      "Chris",
      timeZone,
      new Date("2026-12-09T02:59:00Z"),
    );

    expect(result.greeting).toBe(
      "Good evening, Chris",
    );

    expect(result.localDate).toBe(
      "Tuesday, December 8, 2026",
    );
  });

  it("uses the configured time zone", () => {
    const now = new Date("2026-12-08T12:00:00Z");

    expect(
      getDashboardGreeting("Chris", "UTC", now)
        .greeting,
    ).toBe("Good afternoon, Chris");

    expect(
      getDashboardGreeting("Chris", timeZone, now)
        .greeting,
    ).toBe("Good morning, Chris");
  });

  it("handles a missing time zone", () => {
    expect(
      getDashboardGreeting("Chris Gameiro", null),
    ).toEqual({
      greeting: "Welcome, Chris!",
      localDate: null,
    });
  });

  it("handles an invalid time zone", () => {
    expect(
      getDashboardGreeting("Chris", "Invalid/Zone"),
    ).toEqual({
      greeting: "Welcome, Chris!",
      localDate: null,
    });
  });

  it("handles a missing first name", () => {
    const result = getDashboardGreeting(
      "",
      timeZone,
      new Date("2026-12-08T12:00:00Z"),
    );

    expect(result.greeting).toBe("Good morning");
  });
});
describe("getLocalDayRange", () => {
  it("returns local-day boundaries for Sao Paulo", () => {
    const range = getLocalDayRange(
      "America/Sao_Paulo",
      new Date("2026-12-08T15:00:00Z"),
    );

    expect(range.start.toISOString()).toBe(
      "2026-12-08T03:00:00.000Z",
    );

    expect(range.end.toISOString()).toBe(
      "2026-12-09T03:00:00.000Z",
    );
  });

  it("uses the local date rather than the UTC date", () => {
    const range = getLocalDayRange(
      "America/Sao_Paulo",
      new Date("2026-12-09T02:30:00Z"),
    );

    expect(range.start.toISOString()).toBe(
      "2026-12-08T03:00:00.000Z",
    );

    expect(range.end.toISOString()).toBe(
      "2026-12-09T03:00:00.000Z",
    );
  });

  it("handles the exact local midnight boundary", () => {
    const range = getLocalDayRange(
      "America/Sao_Paulo",
      new Date("2026-12-09T03:00:00Z"),
    );

    expect(range.start.toISOString()).toBe(
      "2026-12-09T03:00:00.000Z",
    );

    expect(range.end.toISOString()).toBe(
      "2026-12-10T03:00:00.000Z",
    );
  });

  it("handles UTC", () => {
    const range = getLocalDayRange(
      "UTC",
      new Date("2026-12-08T15:00:00Z"),
    );

    expect(range.start.toISOString()).toBe(
      "2026-12-08T00:00:00.000Z",
    );

    expect(range.end.toISOString()).toBe(
      "2026-12-09T00:00:00.000Z",
    );
  });

  it("handles a 23-hour daylight saving day", () => {
    const range = getLocalDayRange(
      "America/New_York",
      new Date("2026-03-08T15:00:00Z"),
    );

    expect(range.start.toISOString()).toBe(
      "2026-03-08T05:00:00.000Z",
    );

    expect(range.end.toISOString()).toBe(
      "2026-03-09T04:00:00.000Z",
    );

    expect(
      (range.end.getTime() -
        range.start.getTime()) /
        3_600_000,
    ).toBe(23);
  });

  it("handles a 25-hour daylight saving day", () => {
    const range = getLocalDayRange(
      "America/New_York",
      new Date("2026-11-01T15:00:00Z"),
    );

    expect(range.start.toISOString()).toBe(
      "2026-11-01T04:00:00.000Z",
    );

    expect(range.end.toISOString()).toBe(
      "2026-11-02T05:00:00.000Z",
    );

    expect(
      (range.end.getTime() -
        range.start.getTime()) /
        3_600_000,
    ).toBe(25);
  });

  it("rejects invalid time zones", () => {
    expect(() =>
      getLocalDayRange(
        "Invalid/Zone",
        new Date("2026-12-08T15:00:00Z"),
      ),
    ).toThrow(RangeError);
  });
});