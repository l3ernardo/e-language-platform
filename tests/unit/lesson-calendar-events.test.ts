import { describe, expect, it } from "vitest";

import { mapLessonsToCalendarEvents } from "@/lib/booking/lesson-calendar-events";
import type { TeacherCalendarLesson } from "@/lib/booking/lesson-queries";

const lesson: TeacherCalendarLesson = {
  id: "550e8400-e29b-41d4-a716-446655440001",
  title: "English conversation",
  kind: "GROUP",
  status: "PUBLISHED",
  capacity: 4,
  confirmedCount: 2,
  requestedCount: 0,
  startsAt: "2027-02-08T13:00:00.000Z",
  endsAt: "2027-02-08T14:00:00.000Z",
  timeZone: "America/Sao_Paulo",
  revision: 1,
};

describe("lesson calendar event mapping", () => {
  it("returns no events for an empty lesson list", () => {
    expect(mapLessonsToCalendarEvents([])).toEqual([]);
  });

  it("preserves the lesson ID and absolute timestamps", () => {
    const [event] = mapLessonsToCalendarEvents([lesson]);
    expect(event.id).toBe(`lesson-${lesson.id}`);
    expect(event.start).toBe(lesson.startsAt);
    expect(event.end).toBe(lesson.endsAt);
    expect(event.allDay).toBe(false);
    expect(event.interactive).toBe(true);
  });

  it("shows title, status and confirmed capacity", () => {
    const [event] = mapLessonsToCalendarEvents([lesson]);
    expect(event.title).toBe("English conversation");
    expect(event.extendedProps).toMatchObject({
      statusLabel: "Confirmed",
      bookingSummary: "2/4",
      eventType: "lesson",
      lessonId: lesson.id,
      status: "PUBLISHED",
      kind: "GROUP",
    });
    expect(event.backgroundColor).toBe("#166534");
  });

  it("maps a lesson with requested student bookings to Reserved in blue", () => {
    const [event] = mapLessonsToCalendarEvents([{ ...lesson, requestedCount: 1 }]);
    expect(event.extendedProps?.statusLabel).toBe("Reserved");
    expect(event.backgroundColor).toBe("#1D4ED8");
  });

  it.each([
    ["CANCELLED", "Cancelled", "#B91C1C"],
    ["COMPLETED", "Completed", "#4B5563"],
    ["DRAFT", "Draft", "#EEEBFA"],
  ] as const)("maps %s lesson status", (status, label, color) => {
    const [event] = mapLessonsToCalendarEvents([{ ...lesson, status }]);
    expect(event.extendedProps?.statusLabel).toBe(label);
    expect(event.backgroundColor).toBe(color);
  });

  it("displays individual lesson capacity correctly", () => {
    const [event] = mapLessonsToCalendarEvents([
      { ...lesson, kind: "INDIVIDUAL", capacity: 1, confirmedCount: 1 },
    ]);
    expect(event.extendedProps?.bookingSummary).toBe("1/1");
    expect(event.extendedProps?.kind).toBe("INDIVIDUAL");
  });
});
