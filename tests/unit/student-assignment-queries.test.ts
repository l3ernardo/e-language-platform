import { describe, expect, it, vi } from "vitest";
import type {
  StudentAssignmentListSnapshot,
  StudentAssignmentQueryRepository,
} from "@/modules/assignments/application/ports/student-assignment-query-repository";
import { ListMyAssignments } from "@/modules/assignments/application/use-cases/list-my-assignments";

function snapshot(
  overrides: Partial<StudentAssignmentListSnapshot> = {},
): StudentAssignmentListSnapshot {
  return {
    id: "assignment-1",
    capsuleVersionId: "version-1",
    status: "ACTIVE",
    instructions: "Read carefully",
    dueDate: null,
    assignedAt: new Date("2026-12-14T12:00:00.000Z"),
    revokedAt: null,
    startedAt: new Date("2026-12-14T13:00:00.000Z"),
    revision: 2,
    capsuleVersion: {
      title: "First capsule",
      description: "A short description",
      learningCycleStages: ["EXPLORE", "CONNECT"],
      resources: [{ id: "resource-1" }, { id: "resource-2" }],
    },
    completions: [
      {
        resourceId: "resource-1",
        completedAt: new Date("2026-12-14T14:00:00.000Z"),
      },
    ],
    ...overrides,
  };
}

function repository(
  overrides: Partial<StudentAssignmentQueryRepository> = {},
): StudentAssignmentQueryRepository {
  return {
    findForCurrentStudent: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

describe("ListMyAssignments", () => {
  it("loads the authenticated student's assignments and projects progress", async () => {
    const repo = repository({
      findForCurrentStudent: vi.fn().mockResolvedValue([snapshot()]),
    });

    const result = await new ListMyAssignments(repo).execute("account-1");

    expect(repo.findForCurrentStudent).toHaveBeenCalledWith("account-1");
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: "assignment-1",
      capsuleTitle: "First capsule",
      capsuleDescription: "A short description",
      learningCycleStages: ["EXPLORE", "CONNECT"],
      resourceCount: 2,
      instructions: "Read carefully",
      progress: {
        requiredResourceCount: 2,
        completedResourceCount: 1,
        completionPercentage: 50,
        completedResourceIds: ["resource-1"],
      },
    });
  });

  it("hides revoked assignment content while retaining its progress history", async () => {
    const repo = repository({
      findForCurrentStudent: vi.fn().mockResolvedValue([
        snapshot({
          status: "REVOKED",
          revokedAt: new Date("2026-12-15T10:00:00.000Z"),
        }),
      ]),
    });

    const result = await new ListMyAssignments(repo).execute("account-1");

    expect(result[0]).toMatchObject({
      status: "REVOKED",
      capsuleTitle: "Revoked assignment",
      capsuleDescription: null,
      learningCycleStages: [],
      resourceCount: 0,
      instructions: null,
      revokedAt: new Date("2026-12-15T10:00:00.000Z"),
      progress: {
        requiredResourceCount: 2,
        completedResourceCount: 1,
        completionPercentage: 50,
      },
    });
  });

  it("returns an empty list when the student has no assignments", async () => {
    const repo = repository();
    const result = await new ListMyAssignments(repo).execute("account-1");

    expect(result).toEqual([]);
  });
});
