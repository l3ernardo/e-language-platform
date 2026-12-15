import { describe, expect, it, vi } from "vitest";
import type { TeacherAssignmentQueryRepository, TeacherAssignmentSnapshot } from "@/modules/assignments/application/ports/teacher-assignment-query-repository";
import { ListStudentAssignments } from "@/modules/assignments/application/use-cases/list-student-assignments";
import { GetTeacherAssignment } from "@/modules/assignments/application/use-cases/get-teacher-assignment";

function snapshot(overrides: Partial<TeacherAssignmentSnapshot> = {}): TeacherAssignmentSnapshot {
  const now = new Date("2026-12-14T12:00:00.000Z");
  return {
    id: "assignment-1",
    studentId: "student-1",
    capsuleVersionId: "version-1",
    status: "ACTIVE",
    instructions: null,
    dueDate: null,
    assignedAt: now,
    revokedAt: null,
    startedAt: null,
    revision: 0,
    student: { name: "Student One" },
    capsuleVersion: {
      id: "version-1",
      capsuleId: "capsule-1",
      versionNumber: 1,
      title: "First capsule",
      learningCycleStages: ["EXPLORE", "CONNECT"],
      resources: [{ id: "resource-1", title: "Reading", position: 0 }],
    },
    completions: [],
    ...overrides,
  };
}

function repository(overrides: Partial<TeacherAssignmentQueryRepository> = {}): TeacherAssignmentQueryRepository {
  return {
    findForStudent: vi.fn().mockResolvedValue([]),
    findById: vi.fn().mockResolvedValue(null),
    ...overrides,
  };
}

describe("ListStudentAssignments", () => {
  it("queries within the teacher scope and projects assignment DTOs", async () => {
    const record = snapshot();
    const repo = repository({
      findForStudent: vi.fn().mockResolvedValue([record]),
    });
    const useCase = new ListStudentAssignments(repo);

    const result = await useCase.execute("teacher-1", "student-1");

    expect(repo.findForStudent).toHaveBeenCalledWith("teacher-1", "student-1");
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: "assignment-1",
      studentId: "student-1",
      studentName: "Student One",
      capsuleTitle: "First capsule",
      learningCycleStages: ["EXPLORE", "CONNECT"],
      progress: {
        requiredResourceCount: 1,
        completedResourceCount: 0,
        completionPercentage: 0,
      },
      resourceProgress: [{
        id: "resource-1",
        title: "Reading",
        completedAt: null,
      }],
    });
  });

  it("sorts active assignments before revoked assignments", async () => {
    const olderActive = snapshot({
      id: "active-old",
      assignedAt: new Date("2026-12-10T12:00:00.000Z"),
    });
    const newerRevoked = snapshot({
      id: "revoked-new",
      status: "REVOKED",
      assignedAt: new Date("2026-12-13T12:00:00.000Z"),
    });
    const newerActive = snapshot({
      id: "active-new",
      assignedAt: new Date("2026-12-12T12:00:00.000Z"),
    });
    const repo = repository({
      findForStudent: vi.fn().mockResolvedValue([newerRevoked, olderActive, newerActive]),
    });

    const result = await new ListStudentAssignments(repo).execute("teacher-1", "student-1");

    expect(result.map((assignment) => assignment.id)).toEqual([
      "active-new",
      "active-old",
      "revoked-new",
    ]);
  });
});

describe("GetTeacherAssignment", () => {
  it("returns a projected assignment for the requested teacher", async () => {
    const repo = repository({
      findById: vi.fn().mockResolvedValue(snapshot()),
    });

    const result = await new GetTeacherAssignment(repo).execute("teacher-1", "assignment-1");

    expect(repo.findById).toHaveBeenCalledWith("teacher-1", "assignment-1");
    expect(result).toMatchObject({
      success: true,
      data: {
        id: "assignment-1",
        studentName: "Student One",
      },
    });
  });

  it("returns NOT_FOUND when the repository cannot find an assignment in teacher scope", async () => {
    const repo = repository({
      findById: vi.fn().mockResolvedValue(null),
    });

    const result = await new GetTeacherAssignment(repo).execute("teacher-1", "assignment-1");

    expect(result).toEqual({
      success: false,
      code: "NOT_FOUND",
      message: "The requested assignment was not found.",
    });
  });
});
