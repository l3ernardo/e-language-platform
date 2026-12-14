import { describe, expect, it } from "vitest";

import {
  canStartAssignment,
  canTransitionAssignmentStatus,
  deriveAssignmentCompletedAt,
  deriveLearningProgress,
  getResourceCompletionPercentage,
  isDuplicateAssignment,
  validateAssignmentMetadata,
} from "@/modules/assignments/domain/assignment-domain";

describe("assignment domain", () => {
  it("allows only active-to-revoked transitions", () => {
    expect(
      canTransitionAssignmentStatus(
        "ACTIVE",
        "REVOKED",
      ),
    ).toBe(true);
    expect(
      canTransitionAssignmentStatus(
        "REVOKED",
        "ACTIVE",
      ),
    ).toBe(false);
  });

  it("allows one explicit start for an active assignment", () => {
    expect(
      canStartAssignment("ACTIVE", null),
    ).toBe(true);
    expect(
      canStartAssignment(
        "ACTIVE",
        new Date("2026-12-07T12:00:00Z"),
      ),
    ).toBe(false);
  });

  it("rejects duplicate active assignments", () => {
    expect(
      isDuplicateAssignment(["REVOKED", "ACTIVE"]),
    ).toBe(true);
    expect(
      isDuplicateAssignment(["REVOKED"]),
    ).toBe(false);
  });

  it("derives not started, in progress and completed states", () => {
    expect(
      deriveLearningProgress(
        null,
        ["r1", "r2"],
        [],
      ),
    ).toBe("NOT_STARTED");
    expect(
      deriveLearningProgress(
        new Date("2026-12-07T12:00:00Z"),
        ["r1", "r2"],
        ["r1"],
      ),
    ).toBe("IN_PROGRESS");
    expect(
      deriveLearningProgress(
        new Date("2026-12-07T12:00:00Z"),
        ["r1", "r2"],
        ["r1", "r2"],
      ),
    ).toBe("COMPLETED");
  });

  it("calculates completion percentage", () => {
    expect(
      getResourceCompletionPercentage(
        ["r1", "r2", "r3"],
        ["r1", "r3"],
      ),
    ).toBe(67);
  });

  it("derives completion from the latest completion", () => {
    const first =
      new Date("2026-12-07T12:00:00Z");
    const last =
      new Date("2026-12-07T13:00:00Z");

    expect(
      deriveAssignmentCompletedAt(
        "COMPLETED",
        [first, last],
      ),
    ).toEqual(last);
  });

  it("rejects oversized assignment metadata", () => {
    expect(
      validateAssignmentMetadata({
        instructions: "a".repeat(5001),
        dueDate: null,
      }),
    ).toBe(false);
  });

  it("rejects empty assignment content", () => {
    expect(() =>
      deriveLearningProgress(
        null,
        [],
        [],
      ),
    ).toThrow();
  });
});
