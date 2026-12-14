import { describe, expect, it } from "vitest";

import type {
  TeacherAssignmentDto,
} from "@/modules/assignments/application/dto/assignment-dto";
import {
  getStudentAssignmentSummaryCounts,
} from "@/app/teacher/students/components/student-assignment-summary";

describe("teacher assignment presentation contract", () => {
  it("provides real progress and pinned-version fields", () => {
    const assignment:
      TeacherAssignmentDto = {
      id:
        "550e8400-e29b-41d4-a716-446655440001",
      studentId:
        "550e8400-e29b-41d4-a716-446655440002",
      studentName:
        "Student",
      capsuleId:
        "550e8400-e29b-41d4-a716-446655440003",
      capsuleVersionId:
        "550e8400-e29b-41d4-a716-446655440004",
      capsuleVersionNumber: 3,
      capsuleTitle:
        "Presentation capsule",
      status: "ACTIVE",
      instructions: null,
      dueDate: null,
      assignedAt: new Date(
        "2026-12-07T12:00:00Z",
      ),
      revokedAt: null,
      startedAt: null,
      revision: 0,
      learningCycleStages:
        ["EXPLORE", "PRACTISE"],
      progress: {
        state: "NOT_STARTED",
        requiredResourceCount: 1,
        completedResourceCount: 0,
        completionPercentage: 0,
        startedAt: null,
        completedAt: null,
        completedResourceIds: [],
      },
      resourceProgress: [
        {
          id:
            "550e8400-e29b-41d4-a716-446655440005",
          title: "First resource",
          position: 0,
          completedAt: null,
        },
      ],
    };

    expect(
      assignment.capsuleVersionNumber,
    ).toBe(3);
    expect(
      assignment.progress
        .completionPercentage,
    ).toBe(0);
    expect(
      assignment.learningCycleStages,
    ).toContain("EXPLORE");
    expect(
      assignment.resourceProgress,
    ).toHaveLength(1);
  });

  it("counts revoked assignments while preserving their historical progress", () => {
    const active: TeacherAssignmentDto = {
      id:
        "550e8400-e29b-41d4-a716-446655440001",
      studentId:
        "550e8400-e29b-41d4-a716-446655440002",
      studentName: "Student",
      capsuleId:
        "550e8400-e29b-41d4-a716-446655440003",
      capsuleVersionId:
        "550e8400-e29b-41d4-a716-446655440004",
      capsuleVersionNumber: 3,
      capsuleTitle: "Capsule",
      status: "ACTIVE",
      instructions: null,
      dueDate: null,
      assignedAt: new Date("2026-12-07T12:00:00Z"),
      revokedAt: null,
      startedAt: null,
      revision: 0,
      learningCycleStages: [],
      progress: {
        state: "NOT_STARTED",
        requiredResourceCount: 1,
        completedResourceCount: 0,
        completionPercentage: 0,
        startedAt: null,
        completedAt: null,
        completedResourceIds: [],
      },
      resourceProgress: [],
    };
    const revoked = {
      ...active,
      id:
        "550e8400-e29b-41d4-a716-446655440006",
      status: "REVOKED" as const,
      progress: {
        ...active.progress,
        state: "COMPLETED" as const,
        completedResourceCount: 1,
        completionPercentage: 100,
      },
    };

    expect(
      getStudentAssignmentSummaryCounts([
        active,
        revoked,
      ]),
    ).toEqual({
      total: 2,
      active: 1,
      revoked: 1,
      notStarted: 1,
      inProgress: 0,
      completed: 1,
    });
  });
});
