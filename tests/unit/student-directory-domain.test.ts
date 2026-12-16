import { describe, expect, it } from "vitest";

import {
  deriveStudentLearningStatus,
  type LearningAssignmentEvidence,
} from "@/lib/students/student-directory-domain";

const today = new Date("2026-12-16T12:00:00.000Z");

function assignment(
  overrides: Partial<LearningAssignmentEvidence> = {},
): LearningAssignmentEvidence {
  return {
    dueDate: new Date("2026-12-16T00:00:00.000Z"),
    resources: [{ id: "resource-1" }],
    completions: [],
    ...overrides,
  };
}

describe("student directory learning status", () => {
  it("returns a neutral state when there are no active assignments", () => {
    expect(deriveStudentLearningStatus([], today)).toEqual({
      status: "NO_ACTIVE_LEARNING",
      detail: "No active learning assigned",
    });
  });

  it("does not treat an assignment due today as overdue", () => {
    expect(deriveStudentLearningStatus([assignment()], today).status)
      .toBe("ON_TRACK");
  });

  it("marks an incomplete assignment with a past due date as needing attention", () => {
    const result = deriveStudentLearningStatus([
      assignment({ dueDate: new Date("2026-12-15T00:00:00.000Z") }),
    ], today);

    expect(result).toEqual({
      status: "NEEDS_ATTENTION",
      detail: "1 overdue assignment",
    });
  });

  it("does not flag a completed assignment even when its due date has passed", () => {
    const result = deriveStudentLearningStatus([
      assignment({
        dueDate: new Date("2026-12-15T00:00:00.000Z"),
        completions: [{ resourceId: "resource-1" }],
      }),
    ], today);

    expect(result.status).toBe("ON_TRACK");
  });

  it("flags a student when any active assignment is overdue and incomplete", () => {
    const result = deriveStudentLearningStatus([
      assignment(),
      assignment({
        dueDate: new Date("2026-12-14T00:00:00.000Z"),
        resources: [{ id: "resource-2" }],
      }),
    ], today);

    expect(result).toEqual({
      status: "NEEDS_ATTENTION",
      detail: "1 overdue assignment",
    });
  });

  it("does not treat assignments without a due date as overdue", () => {
    expect(deriveStudentLearningStatus([
      assignment({ dueDate: null }),
    ], today).status).toBe("ON_TRACK");
  });

  it("keeps inactive or archived students out of learning follow-up counts", () => {
    expect(deriveStudentLearningStatus([
      assignment({ dueDate: new Date("2026-12-10T00:00:00.000Z") }),
    ], today, "INACTIVE")).toEqual({
      status: "NO_ACTIVE_LEARNING",
      detail: "Academic status: inactive",
    });
    expect(deriveStudentLearningStatus([], today, "ARCHIVED").detail)
      .toBe("Academic status: archived");
  });
});
