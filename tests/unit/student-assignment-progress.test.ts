import { describe, expect, it, vi } from "vitest";
import type {
  StudentAssignmentProgressRepository,
  StudentAssignmentProgressSnapshot,
  StudentAssignmentProgressTransaction,
} from "@/modules/assignments/application/ports/student-assignment-progress-repository";
import { StartMyAssignment } from "@/modules/assignments/application/use-cases/start-my-assignment";
import { CompleteMyResource } from "@/modules/assignments/application/use-cases/complete-my-resource";

const startedAt = new Date("2026-12-15T10:00:00.000Z");

function snapshot(overrides: Partial<StudentAssignmentProgressSnapshot> = {}): StudentAssignmentProgressSnapshot {
  return {
    id: "assignment-1",
    status: "ACTIVE",
    startedAt,
    capsuleVersionId: "version-1",
    capsuleVersion: {
      status: "PUBLISHED",
      resources: [
        { id: "resource-text", type: "TEXT", source: "NATIVE", text: "Read this", url: null, position: 1 },
        { id: "resource-video", type: "EXTERNAL_VIDEO", source: "EXTERNAL", text: null, url: "https://example.com/video", position: 2 },
        { id: "resource-file", type: "DOCUMENT", source: "FILE", text: null, url: null, position: 3 },
      ],
    },
    completions: [],
    ...overrides,
  };
}

function setup(
  assignment = snapshot(),
  transactionOverrides: Partial<StudentAssignmentProgressTransaction> = {},
) {
  const transaction: StudentAssignmentProgressTransaction = {
    findProgressContext: vi.fn().mockResolvedValue(assignment),
    setStartedAt: vi.fn().mockResolvedValue(startedAt),
    findCompletion: vi.fn().mockResolvedValue(null),
    createCompletion: vi.fn().mockResolvedValue({
      resourceId: "resource-text",
      completedAt: new Date("2026-12-15T11:00:00.000Z"),
    }),
    ...transactionOverrides,
  };
  const repository: StudentAssignmentProgressRepository = {
    withStudentTransaction: vi.fn((_userId, operation) => operation(transaction)),
  };
  return { transaction, repository };
}

describe("StartMyAssignment", () => {
  it("starts an assignment once and returns initial progress", async () => {
    const { transaction, repository } = setup(snapshot({ startedAt: null }));
    const result = await new StartMyAssignment(repository).execute("student-account", "assignment-1");

    expect(transaction.findProgressContext).toHaveBeenCalledWith("assignment-1");
    expect(transaction.setStartedAt).toHaveBeenCalledOnce();
    expect(result).toMatchObject({
      state: "IN_PROGRESS",
      requiredResourceCount: 3,
      completedResourceCount: 0,
      completionPercentage: 0,
    });
  });

  it("does not overwrite an existing start timestamp", async () => {
    const { transaction, repository } = setup();
    await new StartMyAssignment(repository).execute("student-account", "assignment-1");
    expect(transaction.setStartedAt).not.toHaveBeenCalled();
  });
});

describe("CompleteMyResource", () => {
  it("records a supported native resource completion and returns updated progress", async () => {
    const { transaction, repository } = setup();
    const result = await new CompleteMyResource(repository).execute(
      "student-account",
      "assignment-1",
      "resource-text",
    );

    expect(transaction.findCompletion).toHaveBeenCalledWith("assignment-1", "resource-text");
    expect(transaction.createCompletion).toHaveBeenCalledWith("assignment-1", "resource-text", "version-1");
    expect(result).toMatchObject({
      state: "IN_PROGRESS",
      requiredResourceCount: 3,
      completedResourceCount: 1,
      completionPercentage: 33,
      completedResourceIds: ["resource-text"],
    });
  });

  it("does not create a duplicate completion", async () => {
    const existing = { resourceId: "resource-text", completedAt: new Date("2026-12-15T11:00:00.000Z") };
    const { transaction, repository } = setup(snapshot({ completions: [existing] }), {
      findCompletion: vi.fn().mockResolvedValue(existing),
    });

    const result = await new CompleteMyResource(repository).execute(
      "student-account",
      "assignment-1",
      "resource-text",
    );

    expect(transaction.createCompletion).not.toHaveBeenCalled();
    expect(result.completedResourceCount).toBe(1);
  });

  it("rejects completion before the assignment is started", async () => {
    const { repository } = setup(snapshot({ startedAt: null }));
    await expect(
      new CompleteMyResource(repository).execute("student-account", "assignment-1", "resource-text"),
    ).rejects.toThrow("The assignment must be started before resource completion.");
  });

  it("rejects managed file resources", async () => {
    const { repository } = setup();
    await expect(
      new CompleteMyResource(repository).execute("student-account", "assignment-1", "resource-file"),
    ).rejects.toThrow("The requested resource is unavailable.");
  });

  it("rejects unsafe external resource URLs", async () => {
    const unsafe = snapshot({
      capsuleVersion: {
        status: "PUBLISHED",
        resources: [
          { id: "resource-video", type: "EXTERNAL_VIDEO", source: "EXTERNAL", text: null, url: "http://example.com/video", position: 1 },
        ],
      },
    });
    const { repository } = setup(unsafe);
    await expect(
      new CompleteMyResource(repository).execute("student-account", "assignment-1", "resource-video"),
    ).rejects.toThrow("The requested resource is unavailable.");
  });

  it("rejects unknown resources", async () => {
    const { repository } = setup();
    await expect(
      new CompleteMyResource(repository).execute("student-account", "assignment-1", "missing-resource"),
    ).rejects.toThrow("The requested resource was not found.");
  });
});
