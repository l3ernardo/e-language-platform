
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  getCurrentUser,
  requireAuth,
  requireRole,
  requirePermission,
} from "@/lib/auth-authorization";



const { getSessionMock, redirectMock } = vi.hoisted(() => ({
  getSessionMock: vi.fn(),
  redirectMock: vi.fn((path: string): never => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
}));

vi.mock("@/lib/auth", () => ({
  auth: {
    api: {
      getSession: getSessionMock,
    },
  },
}));

vi.mock("next/headers", () => ({
  headers: vi.fn().mockResolvedValue(new Headers()),
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));


describe("auth-authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getCurrentUser", () => {
    it("returns the current user when a session exists", async () => {
      const user = {
        id: "user-1",
        email: "teacher@test.com",
        role: "TEACHER",
      };

      getSessionMock.mockResolvedValue({ user });

      await expect(getCurrentUser()).resolves.toEqual(user);
    });

    it("returns null when no session exists", async () => {
      getSessionMock.mockResolvedValue(null);

      await expect(getCurrentUser()).resolves.toBeNull();
    });
  });

  describe("requireAuth", () => {
    it("returns the user when authenticated", async () => {
      const user = {
        id: "user-1",
        email: "teacher@test.com",
        role: "TEACHER",
      };

      getSessionMock.mockResolvedValue({ user });

      await expect(requireAuth()).resolves.toEqual(user);
      expect(redirectMock).not.toHaveBeenCalled();
    });

    it("redirects unauthenticated users to sign-in", async () => {
      getSessionMock.mockResolvedValue(null);

      await expect(requireAuth()).rejects.toThrow(
        "NEXT_REDIRECT:/sign-in",
      );
    });
  });

  describe("requireRole", () => {
    it("allows a user with an authorized role", async () => {
      const user = {
        id: "user-1",
        email: "teacher@test.com",
        role: "TEACHER",
      };

      getSessionMock.mockResolvedValue({ user });

      await expect(requireRole("TEACHER")).resolves.toEqual(user);
      expect(redirectMock).not.toHaveBeenCalled();
    });

    it("allows a user when their role is in the allowed roles array", async () => {
      const user = {
        id: "user-1",
        email: "admin@test.com",
        role: "ADMIN",
      };

      getSessionMock.mockResolvedValue({ user });

      await expect(
        requireRole(["ADMIN", "TEACHER"]),
      ).resolves.toEqual(user);
    });

    it("redirects users with an unauthorized role", async () => {
      getSessionMock.mockResolvedValue({
        user: {
          id: "user-1",
          email: "student@test.com",
          role: "STUDENT",
        },
      });

      await expect(requireRole("TEACHER")).rejects.toThrow(
        "NEXT_REDIRECT:/unauthorized",
      );
    });

    it("rejects users with an invalid role", async () => {
      getSessionMock.mockResolvedValue({
        user: {
          id: "user-1",
          email: "unknown@test.com",
          role: "UNKNOWN",
        },
      });

      await expect(
        requireRole(["ADMIN", "TEACHER", "STUDENT"]),
      ).rejects.toThrow("NEXT_REDIRECT:/unauthorized");
    });
  });

  describe("requirePermission", () => {
    it.each([
      ["ADMIN", "teacher-workspace"],
      ["ADMIN", "student-learning-space"],
      ["ADMIN", "administrative-functions"],
      ["TEACHER", "teacher-workspace"],
      ["STUDENT", "student-learning-space"],
    ] as const)(
      "allows %s to access %s",
      async (role, permission) => {
        const user = {
          id: "user-1",
          email: "user@test.com",
          role,
        };
  
        getSessionMock.mockResolvedValue({ user });
  
        await expect(
          requirePermission(permission),
        ).resolves.toEqual(user);
  
        expect(redirectMock).not.toHaveBeenCalled();
      },
    );
  
    it.each([
      ["TEACHER", "student-learning-space"],
      ["TEACHER", "administrative-functions"],
      ["STUDENT", "teacher-workspace"],
      ["STUDENT", "administrative-functions"],
    ] as const)(
      "denies %s access to %s",
      async (role, permission) => {
        getSessionMock.mockResolvedValue({
          user: {
            id: "user-1",
            email: "user@test.com",
            role,
          },
        });
  
        await expect(
          requirePermission(permission),
        ).rejects.toThrow("NEXT_REDIRECT:/unauthorized");
      },
    );
  
    it("redirects unauthenticated users to sign-in", async () => {
      getSessionMock.mockResolvedValue(null);
  
      await expect(
        requirePermission("teacher-workspace"),
      ).rejects.toThrow("NEXT_REDIRECT:/sign-in");
    });

    it("redirects users with an unknown role to unauthorized", async () => {
      getSessionMock.mockResolvedValue({
        user: {
          id: "user-1",
          email: "unknown@test.com",
          role: "UNKNOWN",
        },
      });

      await expect(
        requirePermission("teacher-workspace"),
      ).rejects.toThrow("NEXT_REDIRECT:/unauthorized");
    });
  });
});


it.each([
  ["ADMIN", "TEACHER"],
  ["ADMIN", "STUDENT"],
  ["ADMIN", "ADMIN"],
  ["TEACHER", "TEACHER"],
  ["STUDENT", "STUDENT"],
])(
  "allows role %s to access the %s workspace",
  async (userRole, requiredRole) => {
    const user = {
      id: "user-1",
      email: "user@test.com",
      role: userRole,
    };

    getSessionMock.mockResolvedValue({ user });

    await expect(requireRole(
      userRole === "ADMIN"
        ? ["ADMIN", requiredRole as "TEACHER" | "STUDENT" | "ADMIN"]
        : requiredRole as "TEACHER" | "STUDENT" | "ADMIN",
    )).resolves.toEqual(user);

    expect(redirectMock).not.toHaveBeenCalled();
  },
);
