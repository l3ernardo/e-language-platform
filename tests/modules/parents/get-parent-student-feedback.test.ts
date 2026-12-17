
import { describe, expect, it, vi } from "vitest";

import type { ParentStudentFeedback } from "@/modules/parents/application/dto/parent-student-feedback";
import type { ParentStudentFeedbackReader } from "@/modules/parents/application/ports/parent-student-feedback-reader";

import { GetParentStudentFeedback } from "@/modules/parents/application/use-cases/get-parent-student-feedback";

describe("GetParentStudentFeedback", () => {
  it("returns feedback for the requested parent", async () => {
    const expectedFeedback: ParentStudentFeedback[] = [
      {
        id: "student-1",
        name: "John",
        learningLanguage: null,
        proficiencyLevel: null,
        learningGoals: null,
        status: "ACTIVE",
        feedback: [],
      },
    ];

    const reader: ParentStudentFeedbackReader = {
      findByGuardianId: vi.fn().mockResolvedValue(expectedFeedback),
    };

    const useCase = new GetParentStudentFeedback(reader);

    const result = await useCase.execute("parent-1");

    expect(reader.findByGuardianId).toHaveBeenCalledWith("parent-1");
    expect(result).toEqual(expectedFeedback);
  });

  it("propagates errors from the reader", async () => {
    const error = new Error("Database error");

    const reader: ParentStudentFeedbackReader = {
      findByGuardianId: vi.fn().mockRejectedValue(error),
    };

    const useCase = new GetParentStudentFeedback(reader);

    await expect(useCase.execute("parent-1")).rejects.toThrow(
      "Database error",
    );
  });
});
