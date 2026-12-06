
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findInvitation: vi.fn(),
  transaction: vi.fn(),
  queryRaw: vi.fn(),
  findUser: vi.fn(),
  findStudent: vi.fn(),
  findCredential: vi.fn(),
  claimInvitation: vi.fn(),
  createCredential: vi.fn(),
  hashPassword: vi.fn(),
}));

vi.mock("better-auth/crypto", () => ({
  hashPassword: mocks.hashPassword,
}));

vi.mock("@/lib/invitations/invitation-service", () => ({
  hashInvitationToken: () => "test-token-hash",
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    invitation: {
      findUnique: mocks.findInvitation,
    },
    $transaction: mocks.transaction,
  },
}));

import { activateAccount } from "@/lib/invitations/activation-service";

const validInput = {
  token: "a".repeat(64),
  password: "TestPassword123!",
};

beforeEach(() => {
  vi.resetAllMocks();

  mocks.findInvitation.mockResolvedValue({
    id: "invitation-1",
    userId: "user-1",
    consumedAt: null,
    expiresAt: new Date(Date.now() + 3600000),
  });

  mocks.queryRaw.mockResolvedValue([
    { id: "user-1" },
  ]);

  mocks.findUser.mockResolvedValue({
    id: "user-1",
    role: "STUDENT",
    banned: false,
    banExpires: null,
    studentProfile: {
      id: "student-1",
    },
  });

  mocks.findStudent.mockResolvedValue({
    teacher: {
      role: "TEACHER",
      banned: false,
      banExpires: null,
    },
  });

  mocks.findCredential.mockResolvedValue(null);

  mocks.claimInvitation.mockResolvedValue({
    count: 1,
  });

  mocks.createCredential.mockResolvedValue({
    id: "credential-1",
  });

  mocks.hashPassword.mockResolvedValue(
    "test-password-hash",
  );

  mocks.transaction.mockImplementation(
    async (callback) =>
      callback({
        $queryRaw: mocks.queryRaw,
        user: {
          findUnique: mocks.findUser,
        },
        student: {
          findFirst: mocks.findStudent,
        },
        invitation: {
          updateMany: mocks.claimInvitation,
        },
        account: {
          findFirst: mocks.findCredential,
          create: mocks.createCredential,
        },
      }),
  );
});

describe("Account activation", () => {
  it("activates an eligible student account", async () => {
    const result = await activateAccount(validInput);

    expect(result.success).toBe(true);

    expect(mocks.createCredential).toHaveBeenCalledWith({
      data: {
        id: expect.any(String),
        userId: "user-1",
        accountId: "user-1",
        providerId: "credential",
        password: "test-password-hash",
      },
    });
  });

  it("preserves teacher activation", async () => {
    mocks.findUser.mockResolvedValue({
      id: "user-1",
      role: "TEACHER",
      banned: false,
      banExpires: null,
      studentProfile: null,
    });

    expect(
      (await activateAccount(validInput)).success,
    ).toBe(true);

    expect(mocks.findStudent).not.toHaveBeenCalled();
  });

  it("rejects malformed tokens", async () => {
    const result = await activateAccount({
      ...validInput,
      token: "invalid-token",
    });

    expect(result.success).toBe(false);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("rejects short passwords", async () => {
    const result = await activateAccount({
      ...validInput,
      password: "short",
    });

    expect(result.success).toBe(false);
    expect(mocks.hashPassword).not.toHaveBeenCalled();
  });

  it("rejects unknown invitations", async () => {
    mocks.findInvitation.mockResolvedValue(null);

    expect(
      (await activateAccount(validInput)).success,
    ).toBe(false);

    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("rejects expired invitations", async () => {
    mocks.findInvitation.mockResolvedValue({
      id: "invitation-1",
      userId: "user-1",
      consumedAt: null,
      expiresAt: new Date(Date.now() - 3600000),
    });

    expect(
      (await activateAccount(validInput)).success,
    ).toBe(false);

    expect(mocks.createCredential).not.toHaveBeenCalled();
  });

  it("rejects consumed invitations", async () => {
    mocks.findInvitation.mockResolvedValue({
      id: "invitation-1",
      userId: "user-1",
      consumedAt: new Date(),
      expiresAt: new Date(Date.now() + 3600000),
    });

    expect(
      (await activateAccount(validInput)).success,
    ).toBe(false);

    expect(mocks.createCredential).not.toHaveBeenCalled();
  });

  it("rejects suspended accounts", async () => {
    mocks.findUser.mockResolvedValue({
      id: "user-1",
      role: "STUDENT",
      banned: true,
      banExpires: null,
      studentProfile: {
        id: "student-1",
      },
    });

    expect(
      (await activateAccount(validInput)).success,
    ).toBe(false);

    expect(mocks.createCredential).not.toHaveBeenCalled();
  });

  it("rejects ADMIN activation", async () => {
    mocks.findUser.mockResolvedValue({
      id: "user-1",
      role: "ADMIN",
      banned: false,
      banExpires: null,
      studentProfile: null,
    });

    expect(
      (await activateAccount(validInput)).success,
    ).toBe(false);

    expect(mocks.createCredential).not.toHaveBeenCalled();
  });

  it("rejects students without academic profiles", async () => {
    mocks.findUser.mockResolvedValue({
      id: "user-1",
      role: "STUDENT",
      banned: false,
      banExpires: null,
      studentProfile: null,
    });

    expect(
      (await activateAccount(validInput)).success,
    ).toBe(false);

    expect(mocks.createCredential).not.toHaveBeenCalled();
  });

  it("requires an active linked academic profile", async () => {
    await activateAccount(validInput);

    expect(mocks.findStudent).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "student-1",
          userId: "user-1",
          status: "ACTIVE",
        },
      }),
    );
  });

  it("rejects unavailable or inactive student profiles", async () => {
    mocks.findStudent.mockResolvedValue(null);

    expect(
      (await activateAccount(validInput)).success,
    ).toBe(false);

    expect(mocks.createCredential).not.toHaveBeenCalled();
  });

  it("rejects students whose teacher is suspended", async () => {
    mocks.findStudent.mockResolvedValue({
      teacher: {
        role: "TEACHER",
        banned: true,
        banExpires: null,
      },
    });

    expect(
      (await activateAccount(validInput)).success,
    ).toBe(false);

    expect(mocks.createCredential).not.toHaveBeenCalled();
  });

  it("rejects accounts with existing credentials", async () => {
    mocks.findCredential.mockResolvedValue({
      id: "existing-credential",
    });

    expect(
      (await activateAccount(validInput)).success,
    ).toBe(false);

    expect(mocks.claimInvitation).not.toHaveBeenCalled();
    expect(mocks.createCredential).not.toHaveBeenCalled();
  });

  it("rejects invitations that cannot be atomically claimed", async () => {
    mocks.claimInvitation.mockResolvedValue({
      count: 0,
    });

    expect(
      (await activateAccount(validInput)).success,
    ).toBe(false);

    expect(mocks.createCredential).not.toHaveBeenCalled();
  });

  it("returns failure when credential creation fails", async () => {
    mocks.createCredential.mockRejectedValue(
      new Error("Database error"),
    );

    expect(
      (await activateAccount(validInput)).success,
    ).toBe(false);
  });
});
