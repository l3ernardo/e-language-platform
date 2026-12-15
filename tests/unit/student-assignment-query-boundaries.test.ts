import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  authState: {
    current: { status: "unauthenticated" } as
      | { status: "unauthenticated" }
      | { status: "suspended" }
      | { status: "authenticated"; user: { id: string; role: string } },
  },
  listMyAssignments: vi.fn(),
  getMyAssignment: vi.fn(),
  getMyAssignedCapsule: vi.fn(),
  getMyAuthorizedResource: vi.fn(),
}));

vi.mock("@/lib/auth-authorization", () => ({
  getCurrentUserState: async () => mocks.authState.current,
}));

vi.mock("@/modules/assignments/infrastructure/assignment-module", () => ({
  createAssignmentModule: () => ({
    listMyAssignments: { execute: mocks.listMyAssignments },
    getMyAssignment: { execute: mocks.getMyAssignment },
    getMyAssignedCapsule: { execute: mocks.getMyAssignedCapsule },
    getMyAuthorizedResource: { execute: mocks.getMyAuthorizedResource },
  }),
}));

import { getMyAssignedCapsule } from "@/lib/assignments/get-my-assigned-capsule";
import { getMyAssignment } from "@/lib/assignments/get-my-assignment";
import { getMyAuthorizedResource } from "@/lib/assignments/get-my-authorized-resource";
import { listMyAssignments } from "@/lib/assignments/list-my-assignments";

const assignmentId = "550e8400-e29b-41d4-a716-446655440001";
const resourceId = "550e8400-e29b-41d4-a716-446655440002";

describe("student assignment query boundaries", () => {
  beforeEach(() => {
    mocks.authState.current = { status: "unauthenticated" };
    vi.clearAllMocks();
    mocks.listMyAssignments.mockResolvedValue([]);
    mocks.getMyAssignment.mockResolvedValue({ id: assignmentId });
    mocks.getMyAssignedCapsule.mockResolvedValue({ capsuleId: "capsule-1" });
    mocks.getMyAuthorizedResource.mockResolvedValue({ id: resourceId });
  });

  it("rejects unauthenticated and non-student users", async () => {
    await expect(listMyAssignments()).resolves.toMatchObject({
      success: false,
      code: "FORBIDDEN",
    });

    for (const role of ["TEACHER", "ADMIN"]) {
      mocks.authState.current = {
        status: "authenticated",
        user: { id: "user-1", role },
      };

      await expect(listMyAssignments()).resolves.toMatchObject({
        success: false,
        code: "FORBIDDEN",
      });
    }

    expect(mocks.listMyAssignments).not.toHaveBeenCalled();
  });

  it("delegates the assignment list using the authenticated account identity", async () => {
    mocks.authState.current = {
      status: "authenticated",
      user: { id: "student-1", role: "STUDENT" },
    };

    await expect(listMyAssignments()).resolves.toMatchObject({
      success: true,
      data: [],
    });
    expect(mocks.listMyAssignments).toHaveBeenCalledWith("student-1");
  });

  it("validates assignment IDs before calling detail and capsule use cases", async () => {
    mocks.authState.current = {
      status: "authenticated",
      user: { id: "student-1", role: "STUDENT" },
    };

    await expect(getMyAssignment({ assignmentId: "invalid" })).resolves.toMatchObject({
      success: false,
      code: "INVALID_INPUT",
    });
    await expect(getMyAssignedCapsule({ assignmentId: "invalid" })).resolves.toMatchObject({
      success: false,
      code: "INVALID_INPUT",
    });

    expect(mocks.getMyAssignment).not.toHaveBeenCalled();
    expect(mocks.getMyAssignedCapsule).not.toHaveBeenCalled();
  });

  it("delegates assignment detail and capsule queries with the authenticated identity", async () => {
    mocks.authState.current = {
      status: "authenticated",
      user: { id: "student-1", role: "STUDENT" },
    };

    await expect(getMyAssignment({ assignmentId })).resolves.toMatchObject({
      success: true,
      data: { id: assignmentId },
    });
    await expect(getMyAssignedCapsule({ assignmentId })).resolves.toMatchObject({
      success: true,
      data: { capsuleId: "capsule-1" },
    });

    expect(mocks.getMyAssignment).toHaveBeenCalledWith("student-1", assignmentId);
    expect(mocks.getMyAssignedCapsule).toHaveBeenCalledWith("student-1", assignmentId);
  });

  it("validates resource lookup input and delegates authorized access", async () => {
    mocks.authState.current = {
      status: "authenticated",
      user: { id: "student-1", role: "STUDENT" },
    };

    await expect(getMyAuthorizedResource({ assignmentId, resourceId: "invalid" })).resolves.toMatchObject({
      success: false,
      code: "INVALID_INPUT",
    });
    expect(mocks.getMyAuthorizedResource).not.toHaveBeenCalled();

    await expect(getMyAuthorizedResource({ assignmentId, resourceId })).resolves.toMatchObject({
      success: true,
      data: { id: resourceId },
    });
    expect(mocks.getMyAuthorizedResource).toHaveBeenCalledWith(
      "student-1",
      assignmentId,
      resourceId,
    );
  });
});
