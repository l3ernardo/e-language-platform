import { describe, expect, it, vi } from "vitest";

const { betterAuthMock, adminMock, createAccessControlMock } = vi.hoisted(() => ({
  betterAuthMock: vi.fn(
    (options: {
      emailAndPassword?: {
        enabled?: boolean;
        disableSignUp?: boolean;
      };
    }) => options,
  ),
  adminMock: vi.fn(() => ({ name: "admin-plugin" })),
  createAccessControlMock: vi.fn(() => ({
    newRole: vi.fn(() => ({ name: "restricted-role" })),
  })),
}));

vi.mock("better-auth", () => ({
  betterAuth: betterAuthMock,
}));

vi.mock("better-auth/plugins", () => ({
  admin: adminMock,
}));

vi.mock("better-auth/plugins/access", () => ({
  createAccessControl: createAccessControlMock,
}));

vi.mock("better-auth/adapters/prisma", () => ({
  prismaAdapter: vi.fn(() => ({})),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {},
}));

describe("auth configuration", () => {
  it("disables public email and password sign-up", async () => {
    await import("@/lib/auth");

    expect(betterAuthMock).toHaveBeenCalledWith(
      expect.objectContaining({
        emailAndPassword: expect.objectContaining({
          enabled: true,
          disableSignUp: true,
        }),
      }),
    );
  });
});
