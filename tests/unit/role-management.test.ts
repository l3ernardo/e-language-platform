
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  requireAdminMock,
  transactionMock,
  updateManyMock,
  sessionDeleteMock,
  invitationDeleteMock,
} = vi.hoisted(() => ({
  requireAdminMock: vi.fn(),
  transactionMock: vi.fn(),
  updateManyMock: vi.fn(),
  sessionDeleteMock: vi.fn(),
  invitationDeleteMock: vi.fn(),
}));

vi.mock("@/lib/admin/require-admin", () => ({
  requireAdmin: requireAdminMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: transactionMock,
  },
}));

import { changeUserRole } from "@/lib/admin/role-management";

beforeEach(() => {
  vi.resetAllMocks();

  requireAdminMock.mockResolvedValue({
    id: "admin-1",
    role: "ADMIN",
  });

  updateManyMock.mockResolvedValue({ count: 1 });

  sessionDeleteMock.mockResolvedValue({ count: 1 });

  invitationDeleteMock.mockResolvedValue({ count: 1 });

  transactionMock.mockImplementation(
    async (callback) =>
      callback({
        user: {
          updateMany: updateManyMock,
        },
        session: {
          deleteMany: sessionDeleteMock,
        },
        invitation: {
          deleteMany: invitationDeleteMock,
        },
      }),
  );
});

describe("Controlled role management", () => {
  it("changes an eligible account to TEACHER", async () => {
    const result = await changeUserRole({
      userId: "user-1",
      role: "TEACHER",
    });

    expect(result.success).toBe(true);

    expect(updateManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { role: "TEACHER" },
      }),
    );
  });

  it("changes an eligible account to STUDENT", async () => {
    const result = await changeUserRole({
      userId: "user-1",
      role: "STUDENT",
    });

    expect(result.success).toBe(true);

    expect(updateManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { role: "STUDENT" },
      }),
    );
  });

  it("rejects promotion to ADMIN", async () => {
    const result = await changeUserRole({
      userId: "user-1",
      role: "ADMIN",
    });

    expect(result.success).toBe(false);

    expect(transactionMock).not.toHaveBeenCalled();
  });

  it("rejects self role changes", async () => {
    const result = await changeUserRole({
      userId: "admin-1",
      role: "TEACHER",
    });

    expect(result.success).toBe(false);

    expect(transactionMock).not.toHaveBeenCalled();
  });

  it("requires administrator authorization", async () => {
    requireAdminMock.mockRejectedValue(
      new Error("Unauthorized"),
    );

    await expect(
      changeUserRole({
        userId: "user-1",
        role: "TEACHER",
      }),
    ).rejects.toThrow("Unauthorized");

    expect(transactionMock).not.toHaveBeenCalled();
  });

it("enforces account eligibility in the database update", async () => {
  await changeUserRole({
    userId: "user-1",
    role: "STUDENT",
  });

  expect(updateManyMock).toHaveBeenCalledWith({
    where: {
      id: "user-1",
      role: {
        in: ["TEACHER", "STUDENT"],
        not: "STUDENT",
      },
      OR: [
        { banned: false },
        { banned: null },
      ],
      accounts: {
        none: {
          providerId: "credential",
        },
      },
      studentProfile: {
        is: null,
      },
      students: {
        none: {},
      },
      schedulingPreferences: {
        is: null,
      },
    },
    data: {
      role: "STUDENT",
    },
  });
});


  it("rejects an ineligible account", async () => {
    updateManyMock.mockResolvedValue({
      count: 0,
    });

    const result = await changeUserRole({
      userId: "user-1",
      role: "TEACHER",
    });

    expect(result.success).toBe(false);

    expect(sessionDeleteMock).not.toHaveBeenCalled();

    expect(invitationDeleteMock).not.toHaveBeenCalled();
  });

  it("revokes sessions after a role change", async () => {
    await changeUserRole({
      userId: "user-1",
      role: "STUDENT",
    });

    expect(sessionDeleteMock).toHaveBeenCalledWith({
      where: { userId: "user-1" },
    });
  });

  it("invalidates invitations after a role change", async () => {
    await changeUserRole({
      userId: "user-1",
      role: "STUDENT",
    });

    expect(invitationDeleteMock).toHaveBeenCalledWith({
      where: { userId: "user-1" },
    });
  });
});
