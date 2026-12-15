import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  authState: {
    current: { status: "unauthenticated" } as
      | { status: "unauthenticated" }
      | { status: "suspended" }
      | { status: "authenticated"; user: { id: string; role: string } },
  },
  startExecute: vi.fn(),
  completeExecute: vi.fn(),
}));

vi.mock("@/lib/auth-authorization", () => ({
  getCurrentUserState: async () => mocks.authState.current,
}));

vi.mock("@/modules/assignments/infrastructure/assignment-module", () => ({
  createAssignmentModule: () => ({
    startMyAssignment: { execute: mocks.startExecute },
    completeMyResource: { execute: mocks.completeExecute },
  }),
}));

import { completeMyResource } from "@/lib/assignments/complete-my-resource";
import { startMyAssignment } from "@/lib/assignments/start-my-assignment";

const assignmentId = "550e8400-e29b-41d4-a716-446655440001";
const resourceId = "550e8400-e29b-41d4-a716-446655440002";

describe("student assignment progress boundaries", () => {
  beforeEach(() => {
    mocks.authState.current = { status: "unauthenticated" };
    vi.clearAllMocks();
    mocks.startExecute.mockResolvedValue({
      state: "IN_PROGRESS",
      requiredResourceCount: 2,
      completedResourceCount: 0,
      completionPercentage: 0,
      startedAt: new Date("2026-12-07T12:00:00Z"),
      completedAt: null,
      completedResourceIds: [],
    });
    mocks.completeExecute.mockResolvedValue({
      state: "IN_PROGRESS",
      requiredResourceCount: 2,
      completedResourceCount: 1,
      completionPercentage: 50,
      startedAt: new Date("2026-12-07T12:00:00Z"),
      completedAt: null,
      completedResourceIds: [resourceId],
    });
  });

  it("rejects a missing student session", async () => {
    await expect(startMyAssignment({ assignmentId })).resolves.toMatchObject({
      success: false,
      code: "FORBIDDEN",
    });
    expect(mocks.startExecute).not.toHaveBeenCalled();
  });

  it("rejects a suspended student session", async () => {
    mocks.authState.current = { status: "suspended" };

    await expect(completeMyResource({ assignmentId, resourceId })).resolves.toMatchObject({
      success: false,
      code: "FORBIDDEN",
    });
    expect(mocks.completeExecute).not.toHaveBeenCalled();
  });

  it("rejects TEACHER and ADMIN progress mutations", async () => {
    for (const role of ["TEACHER", "ADMIN"]) {
      mocks.authState.current = {
        status: "authenticated",
        user: { id: "user-1", role },
      };

      await expect(startMyAssignment({ assignmentId })).resolves.toMatchObject({
        success: false,
        code: "FORBIDDEN",
      });
    }

    expect(mocks.startExecute).not.toHaveBeenCalled();
  });

  it("rejects invalid start and completion input before executing use cases", async () => {
    mocks.authState.current = {
      status: "authenticated",
      user: { id: "student-1", role: "STUDENT" },
    };

    await expect(startMyAssignment({ assignmentId: "invalid" })).resolves.toMatchObject({
      success: false,
      code: "INVALID_INPUT",
    });
    await expect(completeMyResource({ assignmentId, resourceId: "invalid" })).resolves.toMatchObject({
      success: false,
      code: "INVALID_INPUT",
    });

    expect(mocks.startExecute).not.toHaveBeenCalled();
    expect(mocks.completeExecute).not.toHaveBeenCalled();
  });

  it("delegates start to the use case with the authenticated account identity", async () => {
    mocks.authState.current = {
      status: "authenticated",
      user: { id: "student-1", role: "STUDENT" },
    };

    await expect(startMyAssignment({ assignmentId })).resolves.toMatchObject({
      success: true,
      data: { state: "IN_PROGRESS" },
    });
    expect(mocks.startExecute).toHaveBeenCalledWith("student-1", assignmentId);
  });

  it("delegates resource completion with the authenticated identity and resource", async () => {
    mocks.authState.current = {
      status: "authenticated",
      user: { id: "student-1", role: "STUDENT" },
    };

    await expect(completeMyResource({ assignmentId, resourceId })).resolves.toMatchObject({
      success: true,
      data: {
        state: "IN_PROGRESS",
        requiredResourceCount: 2,
        completedResourceCount: 1,
        completionPercentage: 50,
        completedResourceIds: [resourceId],
      },
    });
    expect(mocks.completeExecute).toHaveBeenCalledWith(
      "student-1",
      assignmentId,
      resourceId,
    );
  });
});
