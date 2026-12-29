import { describe, expect, it } from "vitest";

import { createConfirmedLessonSchema, createLessonSchema, notifyStudentAbsenceSchema } from "@/lib/validations/booking.schema";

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


describe("confirmed lesson validation", () => {
  const valid = {
    title: "Conversation practice",
    kind: "INDIVIDUAL",
    capacity: 1,
    startsAt: "2026-03-02T09:00:00Z",
    durationMinutes: 45,
    studentIds: ["550e8400-e29b-41d4-a716-446655440003"],
    meetingUrl: "https://meet.google.com/abc-defg-hij",
  };

  it("accepts supported duration, one individual student and a valid Meet URL", () => {
    expect(createConfirmedLessonSchema.safeParse(valid).success).toBe(true);
  });

  it.each([10, 20, 90])("rejects unsupported duration %s", (durationMinutes) => {
    expect(createConfirmedLessonSchema.safeParse({ ...valid, durationMinutes }).success).toBe(false);
  });

  it("rejects invalid Google Meet hosts and malformed participant selections", () => {
    expect(createConfirmedLessonSchema.safeParse({ ...valid, meetingUrl: "https://example.com/abc" }).success).toBe(false);
    expect(createConfirmedLessonSchema.safeParse({ ...valid, studentIds: [] }).success).toBe(false);
    expect(createConfirmedLessonSchema.safeParse({ ...valid, studentIds: [valid.studentIds[0], valid.studentIds[0]] }).success).toBe(false);
  });

  it("rejects individual bookings with multiple students and group over-capacity", () => {
    expect(createConfirmedLessonSchema.safeParse({ ...valid, studentIds: [valid.studentIds[0], "550e8400-e29b-41d4-a716-446655440004"] }).success).toBe(false);
    expect(createConfirmedLessonSchema.safeParse({ ...valid, kind: "GROUP", capacity: 1, studentIds: [valid.studentIds[0], "550e8400-e29b-41d4-a716-446655440004"] }).success).toBe(false);
  });
});


describe("draft lesson duration validation", () => {
  it.each([15, 30, 45, 60])("accepts %s-minute lessons", (duration) => {
    const startsAt = new Date(validLesson.startsAt);
    const endsAt = new Date(startsAt.getTime() + duration * 60_000).toISOString();
    expect(createLessonSchema.safeParse({ ...validLesson, endsAt }).success).toBe(true);
  });

  it("rejects unsupported draft durations", () => {
    const startsAt = new Date(validLesson.startsAt);
    const endsAt = new Date(startsAt.getTime() + 20 * 60_000).toISOString();
    expect(createLessonSchema.safeParse({ ...validLesson, endsAt }).success).toBe(false);
  });
});

describe("notifyStudentAbsenceSchema", () => {
  const bookingId = "550e8400-e29b-41d4-a716-446655440002";
  it("requires a supported reason and trims optional details", () => {
    expect(notifyStudentAbsenceSchema.parse({ bookingId, reason: "OTHER", details: "  note  " })).toEqual({ bookingId, reason: "OTHER", details: "note" });
    expect(notifyStudentAbsenceSchema.safeParse({ bookingId, reason: "HEALTH" }).success).toBe(true);
    expect(notifyStudentAbsenceSchema.safeParse({ bookingId }).success).toBe(false);
    expect(notifyStudentAbsenceSchema.safeParse({ bookingId, reason: "UNKNOWN" }).success).toBe(false);
    expect(notifyStudentAbsenceSchema.safeParse({ bookingId, reason: "OTHER", details: "x".repeat(1001) }).success).toBe(false);
  });
});
