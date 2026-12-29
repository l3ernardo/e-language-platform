import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/teacher/calendar/actions", () => ({
  removeDateOverride: vi.fn(), saveAvailabilityTimeZone: vi.fn(), saveTeacherIndividualLessonDuration: vi.fn(),
  saveDateOverride: vi.fn(), saveWeeklyAvailabilitySchedule: vi.fn(),
}));

import { AvailabilityEditor } from "@/app/teacher/calendar/availability-editor";
import { CalendarLegend } from "@/app/teacher/calendar/calendar-legend";
import { lessonCalendarPalette, availabilityCalendarPalette } from "@/components/calendar/calendar-presentation";

describe("teacher calendar presentation", () => {
  it("renders a legend using the exact lesson and availability event colors", () => {
    const html = renderToStaticMarkup(createElement(CalendarLegend));
    for (const [label, colors] of Object.entries(lessonCalendarPalette)) {
      expect(html).toContain(label);
      expect(html).toContain(colors.backgroundColor);
    }
    expect(html).toContain("Teaching hours");
    expect(html).toContain("Unavailable");
    expect(html).toContain(availabilityCalendarPalette.configured.backgroundColor);
    expect(html).toContain(availabilityCalendarPalette.unavailable.backgroundColor);
    expect(html).toContain("Draft lessons do not reserve availability");
    expect(new Set(Object.values(lessonCalendarPalette).map(color => color.backgroundColor)).size).toBe(5);
  });

  it("renders time zone setup before weekly and date-specific availability", () => {
    const html = renderToStaticMarkup(createElement(AvailabilityEditor, {
      settings: {
        timeZone: "America/Sao_Paulo", individualLessonDurationMinutes: null, revision: 1,
        weeklySchedule: [{ dayOfWeek: "MONDAY", intervals: [{ id: "slot", startMinute: 540, endMinute: 600 }] }],
        dateOverrides: [{ date: "2027-02-08", intervals: [] }],
      },
      timeZoneOptions: ["America/Sao_Paulo"],
    }));
    expect(html.indexOf('id="time-zone"')).toBeLessThan(html.indexOf('id="weekly-availability"'));
    for (const label of ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday", "2027-02-08", "Unavailable all day", "Save weekly hours"]) {
      expect(html).toContain(label);
    }
    expect(html).toContain('value="09:00"');
    expect(html).toContain('value="10:00"');
  });

  it("does not expose weekly or override forms without a saved time zone", () => {
    const html = renderToStaticMarkup(createElement(AvailabilityEditor, {
      settings: { timeZone: null, individualLessonDurationMinutes: null, revision: 1, weeklySchedule: [], dateOverrides: [] },
      timeZoneOptions: ["America/Sao_Paulo"],
    }));
    expect(html).toContain("Save time zone");
    expect(html).toContain("Suggest browser time zone");
    expect(html).not.toContain('id="weekly-availability"');
    expect(html).not.toContain('id="date-overrides"');
  });
});
