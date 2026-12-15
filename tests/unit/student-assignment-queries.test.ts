import { describe, expect, it, vi } from "vitest";
import type {
  StudentAssignmentContentSnapshot,
  StudentAssignmentDetailSnapshot,
  StudentAssignmentListSnapshot,
  StudentAssignmentQueryRepository,
} from "@/modules/assignments/application/ports/student-assignment-query-repository";
import { ListMyAssignments } from "@/modules/assignments/application/use-cases/list-my-assignments";
import { GetMyAssignment } from "@/modules/assignments/application/use-cases/get-my-assignment";
import { GetMyAssignedCapsule } from "@/modules/assignments/application/use-cases/get-my-assigned-capsule";
import { GetMyAuthorizedResource } from "@/modules/assignments/application/use-cases/get-my-authorized-resource";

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
    findContentForCurrentStudent: vi.fn().mockResolvedValue({
      status: "ACTIVE",
      startedAt: new Date("2026-12-14T13:00:00.000Z"),
      capsuleVersion: {
        id: "version-1", capsuleId: "capsule-1", status: "PUBLISHED", versionNumber: 1,
        title: "First capsule", description: "A short description",
        resources: [{ id: "resource-1", title: "Reading", description: null, type: "TEXT", source: "NATIVE", position: 1, text: "Hello", url: null, assetId: null }],
      },
    }),
    findByIdForCurrentStudent: vi.fn().mockResolvedValue({
      id: "assignment-1",
      status: "ACTIVE",
      instructions: "Read carefully",
      dueDate: null,
      assignedAt: new Date("2026-12-14T12:00:00.000Z"),
      revokedAt: null,
      startedAt: new Date("2026-12-14T13:00:00.000Z"),
      revision: 2,
      resources: [{ id: "resource-1" }, { id: "resource-2" }],
      completions: [{
        resourceId: "resource-1",
        completedAt: new Date("2026-12-14T14:00:00.000Z"),
      }],
    }),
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


describe("GetMyAssignment", () => {
  const detail: StudentAssignmentDetailSnapshot = {
    id: "assignment-1",
    status: "ACTIVE",
    instructions: "Read carefully",
    dueDate: null,
    assignedAt: new Date("2026-12-14T12:00:00.000Z"),
    revokedAt: null,
    startedAt: new Date("2026-12-14T13:00:00.000Z"),
    revision: 2,
    resources: [{ id: "resource-1" }, { id: "resource-2" }],
    completions: [{
      resourceId: "resource-1",
      completedAt: new Date("2026-12-14T14:00:00.000Z"),
    }],
  };

  it("loads the requested assignment for the authenticated student and projects progress", async () => {
    const repo = repository({
      findByIdForCurrentStudent: vi.fn().mockResolvedValue(detail),
    });

    const result = await new GetMyAssignment(repo).execute("account-1", "assignment-1");

    expect(repo.findByIdForCurrentStudent).toHaveBeenCalledWith("account-1", "assignment-1");
    expect(result).toMatchObject({
      id: "assignment-1",
      status: "ACTIVE",
      instructions: "Read carefully",
      progress: {
        requiredResourceCount: 2,
        completedResourceCount: 1,
        completionPercentage: 50,
        completedResourceIds: ["resource-1"],
      },
    });
  });

  it("hides instructions for revoked assignments while preserving progress", async () => {
    const repo = repository({
      findByIdForCurrentStudent: vi.fn().mockResolvedValue({
        ...detail,
        status: "REVOKED",
        revokedAt: new Date("2026-12-15T10:00:00.000Z"),
      }),
    });

    const result = await new GetMyAssignment(repo).execute("account-1", "assignment-1");

    expect(result).toMatchObject({
      status: "REVOKED",
      instructions: null,
      revokedAt: new Date("2026-12-15T10:00:00.000Z"),
      progress: {
        requiredResourceCount: 2,
        completedResourceCount: 1,
        completionPercentage: 50,
      },
    });
  });
});


describe("GetMyAssignedCapsule", () => {
  const contentSnapshot: StudentAssignmentContentSnapshot = {
    status: "ACTIVE",
    startedAt: new Date("2026-12-14T13:00:00.000Z"),
    capsuleVersion: {
      id: "version-1",
      capsuleId: "capsule-1",
      status: "PUBLISHED",
      versionNumber: 1,
      title: "First capsule",
      description: "A short description",
      resources: [
        { id: "resource-1", title: "Reading", description: null, type: "TEXT", source: "NATIVE", position: 1, text: "Hello", url: null, assetId: null },
        { id: "resource-2", title: "Video", description: null, type: "EXTERNAL_VIDEO", source: "EXTERNAL", position: 2, text: null, url: "https://example.com/video", assetId: null },
        { id: "resource-3", title: "File", description: null, type: "PDF", source: "FILE", position: 3, text: null, url: null, assetId: "asset-1" },
      ],
    },
  };

  it("returns only supported deliverable resources and their content after start", async () => {
    const repo = repository({ findContentForCurrentStudent: vi.fn().mockResolvedValue(contentSnapshot) });
    const result = await new GetMyAssignedCapsule(repo).execute("account-1", "assignment-1");
    expect(repo.findContentForCurrentStudent).toHaveBeenCalledWith("account-1", "assignment-1");
    expect(result.resources).toEqual([
      { id: "resource-1", title: "Reading", description: null, type: "TEXT", position: 1, text: "Hello", url: null },
      { id: "resource-2", title: "Video", description: null, type: "EXTERNAL_VIDEO", position: 2, text: null, url: "https://example.com/video" },
    ]);
  });

  it("hides resource payloads before the assignment is started", async () => {
    const repo = repository({ findContentForCurrentStudent: vi.fn().mockResolvedValue({ ...contentSnapshot, startedAt: null }) });
    const result = await new GetMyAssignedCapsule(repo).execute("account-1", "assignment-1");
    expect(result.resources[0].text).toBeNull();
    expect(result.resources[1].url).toBeNull();
  });

  it("does not expose content from a revoked assignment", async () => {
    const repo = repository({ findContentForCurrentStudent: vi.fn().mockResolvedValue({ ...contentSnapshot, status: "REVOKED" }) });
    await expect(new GetMyAssignedCapsule(repo).execute("account-1", "assignment-1")).rejects.toThrow("Revoked assignments do not expose content.");
  });
});

describe("GetMyAuthorizedResource", () => {
  const contentSnapshot: StudentAssignmentContentSnapshot = {
    status: "ACTIVE",
    startedAt: new Date("2026-12-14T13:00:00.000Z"),
    capsuleVersion: {
      id: "version-1",
      capsuleId: "capsule-1",
      status: "PUBLISHED",
      versionNumber: 1,
      title: "First capsule",
      description: null,
      resources: [
        { id: "resource-1", title: "Reading", description: null, type: "TEXT", source: "NATIVE", position: 1, text: "Hello", url: null, assetId: null },
        { id: "resource-2", title: "Video", description: null, type: "EXTERNAL_VIDEO", source: "EXTERNAL", position: 2, text: null, url: "https://example.com/video", assetId: null },
        { id: "resource-3", title: "File", description: null, type: "PDF", source: "FILE", position: 3, text: null, url: null, assetId: "asset-1" },
      ],
    },
  };

  it("returns the exact authorized native text resource", async () => {
    const repo = repository({ findContentForCurrentStudent: vi.fn().mockResolvedValue(contentSnapshot) });
    const result = await new GetMyAuthorizedResource(repo).execute("account-1", "assignment-1", "resource-1");
    expect(result).toMatchObject({ id: "resource-1", type: "TEXT", text: "Hello", url: null });
  });

  it("rejects access before the assignment has started", async () => {
    const repo = repository({ findContentForCurrentStudent: vi.fn().mockResolvedValue({ ...contentSnapshot, startedAt: null }) });
    await expect(new GetMyAuthorizedResource(repo).execute("account-1", "assignment-1", "resource-1")).rejects.toThrow("Start the assignment before opening resources.");
  });

  it("does not deliver managed file resources", async () => {
    const repo = repository({ findContentForCurrentStudent: vi.fn().mockResolvedValue(contentSnapshot) });
    await expect(new GetMyAuthorizedResource(repo).execute("account-1", "assignment-1", "resource-3")).rejects.toThrow("Managed file resources are unavailable.");
  });

  it("rejects external URLs that are not HTTPS", async () => {
    const unsafe = {
      ...contentSnapshot,
      capsuleVersion: {
        ...contentSnapshot.capsuleVersion,
        resources: [{ ...contentSnapshot.capsuleVersion.resources[1], url: "http://example.com/video" }],
      },
    };
    const repo = repository({ findContentForCurrentStudent: vi.fn().mockResolvedValue(unsafe) });
    await expect(new GetMyAuthorizedResource(repo).execute("account-1", "assignment-1", "resource-2")).rejects.toThrow("The requested resource is unavailable.");
  });
});
