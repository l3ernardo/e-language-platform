import { beforeEach, describe, expect, it, vi } from "vitest";

const { getCurrentUserState, findUnique, redirect } = vi.hoisted(() => ({
  getCurrentUserState: vi.fn(),
  findUnique: vi.fn(),
  redirect: vi.fn((path: string) => { throw new Error(path); }),
}));
vi.mock("@/lib/auth-authorization", () => ({ getCurrentUserState }));
vi.mock("@/lib/prisma", () => ({ prisma: { student: { findUnique } } }));
vi.mock("next/navigation", () => ({ redirect }));

import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";

describe("Student portal academic eligibility", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getCurrentUserState.mockResolvedValue({ status: "authenticated", user: { id: "linked-account", role: "STUDENT" } });
  });

  it.each(["INACTIVE", "ARCHIVED"])("blocks an existing session after transition to %s and restores eligibility on reactivation", async status => {
    const profile = { id: "student", status: "ACTIVE", teacherId: "teacher" };
    findUnique.mockResolvedValueOnce(profile).mockResolvedValueOnce({ ...profile, status }).mockResolvedValueOnce(profile);
    await expect(requireStudentWorkspaceAccess()).resolves.toMatchObject({ student: profile });
    await expect(requireStudentWorkspaceAccess()).rejects.toThrow("/unauthorized");
    await expect(requireStudentWorkspaceAccess()).resolves.toMatchObject({ user: { id: "linked-account" }, student: profile });
    expect(findUnique).toHaveBeenCalledTimes(3);
  });

  it("does not bypass suspension even for an academically active profile", async () => {
    getCurrentUserState.mockResolvedValueOnce({ status: "suspended" });
    await expect(requireStudentWorkspaceAccess()).rejects.toThrow("/unauthorized");
    expect(findUnique).not.toHaveBeenCalled();
  });

  it.each(["TEACHER", "ADMIN"])("does not grant student workspace access to %s", async role => {
    getCurrentUserState.mockResolvedValueOnce({ status: "authenticated", user: { id: "other", role } });
    await expect(requireStudentWorkspaceAccess()).rejects.toThrow("/unauthorized");
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("rejects a missing linked academic profile", async () => {
    findUnique.mockResolvedValueOnce(null);
    await expect(requireStudentWorkspaceAccess()).rejects.toThrow("/unauthorized");
  });
});
