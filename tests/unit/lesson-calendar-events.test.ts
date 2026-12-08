
import { describe, expect, it } from "vitest";

import {
  mapLessonsToCalendarEvents,
} from "@/lib/booking/lesson-calendar-events";

import type {
  TeacherCalendarLesson,
} from "@/lib/booking/lesson-queries";

const lesson: TeacherCalendarLesson = {
  id: "550e8400-e29b-41d4-a716-446655440001",
  title: "English conversation",
  kind: "GROUP",
  status: "PUBLISHED",
  capacity: 4,
  confirmedCount: 2,
  startsAt: "2027-02-08T13:00:00.000Z",
  endsAt: "2027-02-08T14:00:00.000Z",
  timeZone: "America/Sao_Paulo",
  revision: 1,
};

describe("lesson calendar event mapping", () => {
  it("returns an empty array when no lessons exist", () => {
    expect(
      mapLessonsToCalendarEvents([]),
    ).toEqual([]);
  });

  it("creates a unique lesson calendar event ID", () => {
    const [event] =
      mapLessonsToCalendarEvents([lesson]);

    expect(event.id).toBe(`lesson-${lesson.id}`);
  });

  it("preserves absolute lesson timestamps", () => {
    const [event] =
      mapLessonsToCalendarEvents([lesson]);

    expect(event.start).toBe(lesson.startsAt);
    expect(event.end).toBe(lesson.endsAt);
    expect(event.allDay).toBe(false);
  });

  it("includes lesson title and participant capacity", () => {
    const [event] =
      mapLessonsToCalendarEvents([lesson]);

    expect(event.title).toBe(
      "English conversation · Published · 2/4",
    );
  });

  it("provides lesson navigation metadata", () => {
    const [event] =
      mapLessonsToCalendarEvents([lesson]);

    expect(event.extendedProps).toEqual({
      eventType: "lesson",
      lessonId: lesson.id,
      status: "PUBLISHED",
      kind: "GROUP",
    });
  });

  it.each([
    ["DRAFT", "Draft"],
    ["PUBLISHED", "Published"],
    ["CANCELLED", "Cancelled"],
    ["COMPLETED", "Completed"],
  ] as const)(
    "maps the %s lesson status",
    (status, label) => {
      const [event] =
        mapLessonsToCalendarEvents([
          {
            ...lesson,
            status,
          },
        ]);

      expect(event.title).toContain(label);
      expect(event.extendedProps?.status).toBe(
        status,
      );

      expect(event.backgroundColor).toBeTruthy();
      expect(event.borderColor).toBeTruthy();
      expect(event.textColor).toBeTruthy();
    },
  );

  it("uses the same blue colour for all lesson statuses", () => {
    const statuses = [
      "DRAFT",
      "PUBLISHED",
      "CANCELLED",
      "COMPLETED",
    ] as const;

    const events = mapLessonsToCalendarEvents(
      statuses.map((status, index) => ({
        ...lesson,
        id: `${lesson.id}-${index}`,
        status,
      })),
    );

    const colours = events.map(
      (event) => event.backgroundColor,
    );

    expect(new Set(colours).size).toBe(1);
    expect(colours).toEqual([
      "#2563EB",
      "#2563EB",
      "#2563EB",
      "#2563EB",
    ]);
  });

  it("displays individual lesson capacity correctly", () => {
    const [event] =
      mapLessonsToCalendarEvents([
        {
          ...lesson,
          kind: "INDIVIDUAL",
          capacity: 1,
          confirmedCount: 1,
        },
      ]);

    expect(event.title).toContain("1/1");
    expect(event.extendedProps?.kind).toBe(
      "INDIVIDUAL",
    );
  });
});
