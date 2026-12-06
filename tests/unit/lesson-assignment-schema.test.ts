
import { describe, expect, it } from "vitest";

import {
  assignLessonStudentsSchema,
} from "@/lib/validations/booking.schema";

const lessonId =
  "550e8400-e29b-41d4-a716-446655440001";

const studentId =
  "550e8400-e29b-41d4-a716-446655440002";

const secondStudentId =
  "550e8400-e29b-41d4-a716-446655440003";

const validInput = {
  lessonId,
  revision: 1,
  studentIds: [studentId],
};

describe("lesson participant assignment validation", () => {
  it("accepts a valid individual assignment", () => {
    const result =
      assignLessonStudentsSchema.safeParse(validInput);

    expect(result.success).toBe(true);
  });

  it("accepts multiple distinct students", () => {
    const result =
      assignLessonStudentsSchema.safeParse({
        ...validInput,
        studentIds: [studentId, secondStudentId],
      });

    expect(result.success).toBe(true);
  });

  it("rejects an invalid lesson ID", () => {
    const result =
      assignLessonStudentsSchema.safeParse({
        ...validInput,
        lessonId: "invalid-lesson",
      });

    expect(result.success).toBe(false);
  });

  it("rejects an invalid student ID", () => {
    const result =
      assignLessonStudentsSchema.safeParse({
        ...validInput,
        studentIds: ["invalid-student"],
      });

    expect(result.success).toBe(false);
  });

  it("rejects an empty student selection", () => {
    const result =
      assignLessonStudentsSchema.safeParse({
        ...validInput,
        studentIds: [],
      });

    expect(result.success).toBe(false);
  });

  it("rejects duplicate student IDs", () => {
    const result =
      assignLessonStudentsSchema.safeParse({
        ...validInput,
        studentIds: [studentId, studentId],
      });

    expect(result.success).toBe(false);
  });

  it.each([-1, 1.5, Number.MAX_SAFE_INTEGER + 1])(
    "rejects invalid revision %s",
    (revision) => {
      const result =
        assignLessonStudentsSchema.safeParse({
          ...validInput,
          revision,
        });

      expect(result.success).toBe(false);
    },
  );

  it("accepts revision zero", () => {
    const result =
      assignLessonStudentsSchema.safeParse({
        ...validInput,
        revision: 0,
      });

    expect(result.success).toBe(true);
  });

  it("accepts the maximum assignment batch size", () => {
    const studentIds = Array.from(
      { length: 100 },
      (_, index) =>
        `550e8400-e29b-41d4-a716-${String(
          index + 1,
        ).padStart(12, "0")}`,
    );

    const result =
      assignLessonStudentsSchema.safeParse({
        ...validInput,
        studentIds,
      });

    expect(result.success).toBe(true);
  });

  it("rejects an oversized assignment batch", () => {
    const studentIds = Array.from(
      { length: 101 },
      (_, index) =>
        `550e8400-e29b-41d4-a716-${String(
          index + 1,
        ).padStart(12, "0")}`,
    );

    const result =
      assignLessonStudentsSchema.safeParse({
        ...validInput,
        studentIds,
      });

    expect(result.success).toBe(false);
  });
});
