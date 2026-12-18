
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getSessionMock,
  redirectMock,
  findUniqueMock,
} = vi.hoisted(() => ({
  getSessionMock: vi.fn(),
  findUniqueMock: vi.fn(),

  redirectMock: vi.fn((path: string): never => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
}));

// Mock Better Auth
vi.mock("@/lib/auth", () => ({
  auth: {
    api: {
      getSession: getSessionMock,
    },
  },
}));

// Mock Prisma
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: findUniqueMock,
    },
  },
}));

// Mock Next.js headers
vi.mock("next/headers", () => ({
  headers: vi.fn().mockResolvedValue(new Headers()),
}));

// Mock Next.js redirects
vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

import {
  getCurrentUser,
  requireAuth,
  requireRole,
  requirePermission,
  getCurrentUserState,
} from "@/lib/auth-authorization";

import type { UserRole } from "@/lib/auth-roles";

// Shared authenticated user fixture
function mockAuthenticatedUser(role: string) {
  const user = {
    id: "user-1",
    email: "user@test.com",
    role,
  };

  getSessionMock.mockResolvedValue({ user });

  findUniqueMock.mockResolvedValue({
    role,
    banned: false,
    banExpires: null,
  });

  return user;
}

// Reset mocks before every test
beforeEach(() => {
  vi.clearAllMocks();

  getSessionMock.mockReset();
  findUniqueMock.mockReset();

  getSessionMock.mockResolvedValue(null);
  findUniqueMock.mockResolvedValue(null);
});

describe("auth-authorization", () => {
  describe("getCurrentUser", () => {
    it("returns the current user when a session exists", async () => {
      const user = mockAuthenticatedUser("TEACHER");

      await expect(getCurrentUser()).resolves.toEqual(user);

      expect(getSessionMock).toHaveBeenCalled();

      expect(findUniqueMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: user.id },
        }),
      );
    });

    it("returns null when no session exists", async () => {
      await expect(getCurrentUser()).resolves.toBeNull();

      expect(findUniqueMock).not.toHaveBeenCalled();
    });

    it("distinguishes an unauthenticated request", async () => {
      await expect(getCurrentUserState()).resolves.toEqual({
        status: "unauthenticated",
      });
    });

    it("distinguishes a suspended account", async () => {
      mockAuthenticatedUser("STUDENT");
      findUniqueMock.mockResolvedValue({
        role: "STUDENT",
        banned: true,
        banExpires: null,
      });

      await expect(getCurrentUserState()).resolves.toEqual({
        status: "suspended",
      });
    });
  });

  describe("requireAuth", () => {
    it("returns the user when authenticated", async () => {
      const user = mockAuthenticatedUser("TEACHER");

      await expect(requireAuth()).resolves.toEqual(user);

      expect(redirectMock).not.toHaveBeenCalled();
    });

    it("redirects unauthenticated users to sign-in", async () => {
      await expect(requireAuth()).rejects.toThrow(
        "NEXT_REDIRECT:/sign-in",
      );
    });
  });

  describe("requireRole", () => {
    it("allows a user with an authorized role", async () => {
      const user = mockAuthenticatedUser("TEACHER");

      await expect(
        requireRole("TEACHER"),
      ).resolves.toEqual(user);

      expect(redirectMock).not.toHaveBeenCalled();
    });

    it("allows a user when their role is in the allowed roles array", async () => {
      const user = mockAuthenticatedUser("ADMIN");

      await expect(
        requireRole(["ADMIN", "TEACHER"]),
      ).resolves.toEqual(user);
    });

    it("redirects users with an unauthorized role", async () => {
      mockAuthenticatedUser("STUDENT");

      await expect(
        requireRole("TEACHER"),
      ).rejects.toThrow("NEXT_REDIRECT:/unauthorized");
    });

    it("rejects users with an invalid role", async () => {
      mockAuthenticatedUser("UNKNOWN");

      await expect(
        requireRole(["ADMIN", "TEACHER", "STUDENT"]),
      ).rejects.toThrow("NEXT_REDIRECT:/unauthorized");
    });
  });

  describe("requirePermission", () => {
    it.each([
      ["ADMIN", "administrative-functions"],
      ["TEACHER", "teacher-workspace"],
      ["STUDENT", "student-learning-space"],
    ] as const)(
      "allows %s to access %s",
      async (role, permission) => {
        const user = mockAuthenticatedUser(role);

        await expect(
          requirePermission(permission),
        ).resolves.toEqual(user);

        expect(redirectMock).not.toHaveBeenCalled();
      },
    );

    it.each([
      ["ADMIN", "teacher-workspace"],
      ["ADMIN", "student-learning-space"],
      ["TEACHER", "student-learning-space"],
      ["TEACHER", "administrative-functions"],
      ["STUDENT", "teacher-workspace"],
      ["STUDENT", "administrative-functions"],
    ] as const)(
      "denies %s access to %s",
      async (role, permission) => {
        mockAuthenticatedUser(role);

        await expect(
          requirePermission(permission),
        ).rejects.toThrow("NEXT_REDIRECT:/unauthorized");
      },
    );

    it("redirects unauthenticated users to sign-in", async () => {
      await expect(
        requirePermission("teacher-workspace"),
      ).rejects.toThrow("NEXT_REDIRECT:/sign-in");
    });

    it("redirects users with an unknown role to unauthorized", async () => {
      mockAuthenticatedUser("UNKNOWN");

      await expect(
        requirePermission("teacher-workspace"),
      ).rejects.toThrow("NEXT_REDIRECT:/unauthorized");
    });
  });
});

describe("Workspace authorization", () => {
  it.each([
    ["ADMIN", "ADMIN"],
    ["TEACHER", "TEACHER"],
    ["STUDENT", "STUDENT"],
  ] as const)(
    "allows role %s to access its own workspace",
    async (userRole, requiredRole) => {
      const user = mockAuthenticatedUser(userRole);

      await expect(
        requireRole(requiredRole),
      ).resolves.toEqual(user);

      expect(redirectMock).not.toHaveBeenCalled();
    },
  );

  it("does not allow ADMIN to enter the Teacher Workspace by role", async () => {
    mockAuthenticatedUser("ADMIN");

    await expect(
      requireRole("TEACHER"),
    ).rejects.toThrow("NEXT_REDIRECT:/unauthorized");
  });
});

describe("Database-backed authorization", () => {
  it("rejects a session when the database user no longer exists", async () => {
    mockAuthenticatedUser("TEACHER");

    findUniqueMock.mockResolvedValue(null);

    await expect(getCurrentUser()).resolves.toBeNull();

    expect(findUniqueMock).toHaveBeenCalled();
  });

  it("rejects an indefinitely suspended user", async () => {
    mockAuthenticatedUser("TEACHER");

    findUniqueMock.mockResolvedValue({
      role: "TEACHER",
      banned: true,
      banExpires: null,
    });

    await expect(getCurrentUser()).resolves.toBeNull();

    expect(findUniqueMock).toHaveBeenCalled();

    await expect(requireAuth()).rejects.toThrow(
      "NEXT_REDIRECT:/sign-in",
    );
  });

  it("rejects a temporarily suspended user", async () => {
    mockAuthenticatedUser("TEACHER");

    findUniqueMock.mockResolvedValue({
      role: "TEACHER",
      banned: true,
      banExpires: new Date(Date.now() + 3600000),
    });

    await expect(getCurrentUser()).resolves.toBeNull();

    expect(findUniqueMock).toHaveBeenCalled();
  });

  it("allows access after a temporary suspension expires", async () => {
    const user = mockAuthenticatedUser("TEACHER");

    findUniqueMock.mockResolvedValue({
      role: "TEACHER",
      banned: true,
      banExpires: new Date(Date.now() - 3600000),
    });

    await expect(getCurrentUser()).resolves.toEqual(user);

    expect(findUniqueMock).toHaveBeenCalled();
  });

  it("uses the current database role instead of a stale session role", async () => {
    const user = mockAuthenticatedUser("ADMIN");

    findUniqueMock.mockResolvedValue({
      role: "STUDENT",
      banned: false,
      banExpires: null,
    });

    await expect(getCurrentUser()).resolves.toEqual({
      ...user,
      role: "STUDENT",
    });

    await expect(
      requirePermission("administrative-functions"),
    ).rejects.toThrow("NEXT_REDIRECT:/unauthorized");

    expect(findUniqueMock).toHaveBeenCalled();
  });
});
