import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getCurrentUserState: vi.fn(),
  findStudent: vi.fn(),
  redirect: vi.fn((path: string): never => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
}));

vi.mock("@/lib/auth-authorization", () => ({
  getCurrentUserState: mocks.getCurrentUserState,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    student: {
      findUnique: mocks.findStudent,
    },
  },
}));

vi.mock("next/navigation", () => ({
  redirect: mocks.redirect,
}));

import { resolveDashboardRoute } from "@/app/dashboard/dashboard-resolver";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getCurrentUserState.mockResolvedValue({
    status: "unauthenticated",
  });
  mocks.findStudent.mockResolvedValue(null);
});

describe("dashboard workspace routing", () => {
  it("sends unauthenticated users to sign-in", async () => {
    await expect(resolveDashboardRoute()).rejects.toThrow(
      "NEXT_REDIRECT:/sign-in",
    );
    expect(mocks.findStudent).not.toHaveBeenCalled();
  });

  it("sends suspended accounts to unauthorized", async () => {
    mocks.getCurrentUserState.mockResolvedValue({
      status: "suspended",
    });

    await expect(resolveDashboardRoute()).rejects.toThrow(
      "NEXT_REDIRECT:/unauthorized",
    );
  });

  it.each([
    ["ADMIN", "/admin"],
    ["TEACHER", "/teacher"],
  ])("routes %s to its workspace", async (role, destination) => {
    mocks.getCurrentUserState.mockResolvedValue({
      status: "authenticated",
      user: { id: "user-1", role },
    });

    await expect(resolveDashboardRoute()).rejects.toThrow(
      `NEXT_REDIRECT:${destination}`,
    );
    expect(mocks.findStudent).not.toHaveBeenCalled();
  });

  it("routes an active linked Student to the Student Workspace", async () => {
    mocks.getCurrentUserState.mockResolvedValue({
      status: "authenticated",
      user: { id: "student-user-1", role: "STUDENT" },
    });
    mocks.findStudent.mockResolvedValue({ status: "ACTIVE" });

    await expect(resolveDashboardRoute()).rejects.toThrow(
      "NEXT_REDIRECT:/student",
    );
    expect(mocks.findStudent).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "student-user-1" },
      }),
    );
  });

  it.each([null, { status: "INACTIVE" }, { status: "ARCHIVED" }])(
    "denies an absent or inactive Student profile",
    async (student) => {
      mocks.getCurrentUserState.mockResolvedValue({
        status: "authenticated",
        user: { id: "student-user-1", role: "STUDENT" },
      });
      mocks.findStudent.mockResolvedValue(student);

      await expect(resolveDashboardRoute()).rejects.toThrow(
        "NEXT_REDIRECT:/unauthorized",
      );
    },
  );

  it("denies unknown roles", async () => {
    mocks.getCurrentUserState.mockResolvedValue({
      status: "authenticated",
      user: { id: "user-1", role: "UNKNOWN" },
    });

    await expect(resolveDashboardRoute()).rejects.toThrow(
      "NEXT_REDIRECT:/unauthorized",
    );
  });
});
