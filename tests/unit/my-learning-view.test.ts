import { describe, expect, it } from "vitest";
import { filterLearningAssignments, learningActionLabel, learningStatusLabel, type LearningState } from "@/lib/assignments/my-learning-view";

const assignments = [
  { id: "first", status: "ACTIVE", progress: { state: "NOT_STARTED", completionPercentage: 0 } },
  { id: "second", status: "ACTIVE", progress: { state: "IN_PROGRESS", completionPercentage: 50 } },
  { id: "third", status: "ACTIVE", progress: { state: "COMPLETED", completionPercentage: 100 } },
  { id: "fourth", status: "ACTIVE", progress: { state: "NOT_STARTED", completionPercentage: 0 } },
  { id: "revoked", status: "REVOKED", progress: { state: "COMPLETED", completionPercentage: 100 } },
] as const;

describe("My Learning presentation", () => {
  it("retains all assignments including revoked history in All", () => {
    expect(filterLearningAssignments(assignments, "ALL")).toEqual(assignments);
  });
  it.each([
    ["NOT_STARTED", ["first", "fourth"]],
    ["IN_PROGRESS", ["second"]],
    ["COMPLETED", ["third"]],
  ] as const)("filters %s without including revoked history", (state, ids) => {
    expect(filterLearningAssignments(assignments, state).map(a => a.id)).toEqual(ids);
  });
  it.each([
    ["NOT_STARTED", "Not started", "Start learning"],
    ["IN_PROGRESS", "In progress", "Continue learning"],
    ["COMPLETED", "Completed", "Review"],
  ] as [LearningState, string, string][])("labels %s", (state, status, action) => {
    expect(learningStatusLabel(state)).toBe(status);
    expect(learningActionLabel(state)).toBe(action);
  });
  it("handles empty assignments", () => {
    expect(filterLearningAssignments([], "ALL")).toEqual([]);
  });
});
