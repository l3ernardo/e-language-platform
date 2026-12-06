import { describe, expect, it, vi } from "vitest";

const { betterAuthMock } = vi.hoisted(() => ({
  betterAuthMock: vi.fn(
    (options: {
      emailAndPassword?: {
        enabled?: boolean;
        disableSignUp?: boolean;
      };
    }) => options,
  ),
}));

vi.mock("better-auth", () => ({
  betterAuth: betterAuthMock,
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
