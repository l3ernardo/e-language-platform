import { describe, expect, it } from "vitest";

import { createLessonSchema } from "@/lib/validations/booking.schema";

const validLesson = {
  title: "Conversation practice",
  kind: "INDIVIDUAL",
  capacity: 1,
  startsAt: "2026-03-02T09:00:00Z",
  endsAt: "2026-03-02T09:45:00Z",
};

describe("createLessonSchema", () => {
  it("accepts absolute instants and valid individual lessons", () => {
    const parsed = createLessonSchema.safeParse(validLesson);

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.startsAt.toISOString()).toBe(
        "2026-03-02T09:00:00.000Z",
      );
    }
  });

  it("rejects intervals that are empty or reversed", () => {
    expect(
      createLessonSchema.safeParse({
        ...validLesson,
        endsAt: validLesson.startsAt,
      }).success,
    ).toBe(false);
    expect(
      createLessonSchema.safeParse({
        ...validLesson,
        endsAt: "2026-03-02T08:00:00Z",
      }).success,
    ).toBe(false);
  });

  it("rejects individual capacities above one and invalid group capacities", () => {
    expect(
      createLessonSchema.safeParse({
        ...validLesson,
        capacity: 2,
      }).success,
    ).toBe(false);
    expect(
      createLessonSchema.safeParse({
        ...validLesson,
        kind: "GROUP",
        capacity: 0,
      }).success,
    ).toBe(false);
    expect(
      createLessonSchema.safeParse({
        ...validLesson,
        kind: "GROUP",
        capacity: 8,
      }).success,
    ).toBe(true);
  });

  it("requires a timezone offset on input timestamps", () => {
    expect(
      createLessonSchema.safeParse({
        ...validLesson,
        startsAt: "2026-03-02T09:00:00",
      }).success,
    ).toBe(false);
  });
});
