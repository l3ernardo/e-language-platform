import { describe, expect, it } from "vitest";
import { summarizeLearningRecords } from "@/lib/assignments/summarize-learning-records";
import type { TeacherAssignmentDto } from "@/modules/assignments/application/dto/assignment-dto";

function assignment(id: string, state: TeacherAssignmentDto["progress"]["state"], status: TeacherAssignmentDto["status"] = "ACTIVE", completedAt: Date | null = null): TeacherAssignmentDto {
  return {
    id, studentId: "student", studentName: "Student", capsuleId: "block", capsuleVersionId: "version", capsuleVersionNumber: 1, capsuleTitle: "Block",
    status, instructions: null, dueDate: null, assignedAt: new Date(0), revokedAt: null, startedAt: null, revision: 0, learningCycleStages: [],
    progress: { state, requiredResourceCount: 1, completedResourceCount: state === "COMPLETED" ? 1 : 0, completionPercentage: state === "COMPLETED" ? 100 : 0, startedAt: null, completedAt, completedResourceIds: state === "COMPLETED" ? ["resource"] : [] },
    resourceProgress: [],
  };
}

describe("learning records summary", () => {
  it("handles empty records", () => expect(summarizeLearningRecords([])).toEqual({ toDo: 0, inProgress: 0, completedActive: 0, completedHistorical: 0, revoked: 0, completed: [] }));
  it("separates active progress from revoked history and sorts actual completion dates", () => {
    const result = summarizeLearningRecords([
      assignment("todo", "NOT_STARTED"),
      assignment("ongoing", "IN_PROGRESS"),
      assignment("older", "COMPLETED", "ACTIVE", new Date("2026-12-16")),
      assignment("newer", "COMPLETED", "REVOKED", new Date("2026-12-17")),
      assignment("revoked-incomplete", "IN_PROGRESS", "REVOKED"),
    ]);
    expect(result).toMatchObject({ toDo: 1, inProgress: 1, completedActive: 1, completedHistorical: 2, revoked: 2 });
    expect(result.completed.map(item => item.id)).toEqual(["newer", "older"]);
  });
});
