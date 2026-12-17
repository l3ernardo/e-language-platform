import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  findUser: vi.fn(),
  findStudent: vi.fn(),
  redirect: vi.fn((path: string): never => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
}));

vi.mock("@/lib/auth", () => ({
  auth: {
    api: {
      getSession: mocks.getSession,
    },
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: mocks.findUser,
    },
    student: {
      findUnique: mocks.findStudent,
    },
  },
}));

vi.mock("next/headers", () => ({
  headers: vi.fn().mockResolvedValue(new Headers()),
}));

vi.mock("next/navigation", () => ({
  redirect: mocks.redirect,
}));

import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";

function mockIdentity({
  id = "student-user-1",
  sessionRole = "STUDENT",
  databaseRole = sessionRole,
  banned = false,
  banExpires = null,
}: {
  id?: string;
  sessionRole?: string;
  databaseRole?: string;
  banned?: boolean;
  banExpires?: Date | null;
} = {}) {
  const user = {
    id,
    name: "Alex Student",
    email: `${id}@example.test`,
    role: sessionRole,
  };

  mocks.getSession.mockResolvedValue({ user });
  mocks.findUser.mockResolvedValue({
    role: databaseRole,
    banned,
    banExpires,
  });

  return user;
}

const activeStudent = {
  id: "profile-1",
  name: "Alex Student",
  email: "alex@example.test",
  phone: null,
  preferredName: "Alex",
  currentFocus: null,
  timeZone: "America/Sao_Paulo",
  teacherId: "teacher-1",
  status: "ACTIVE",
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getSession.mockResolvedValue(null);
  mocks.findUser.mockResolvedValue(null);
  mocks.findStudent.mockResolvedValue(activeStudent);
});

describe("Student Workspace authorization", () => {
  it("allows only an active profile linked to the current Student user", async () => {
    const user = mockIdentity();
    mocks.findStudent.mockResolvedValue(activeStudent);

    await expect(requireStudentWorkspaceAccess()).resolves.toEqual({
      user: expect.objectContaining({ id: user.id, role: "STUDENT" }),
      student: activeStudent,
    });

    expect(mocks.findStudent).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: user.id },
        select: expect.objectContaining({
          id: true,
          name: true,
          email: true,
          phone: true,
          preferredName: true,
          currentFocus: true,
          status: true,
          teacherId: true,
          timeZone: true,
          learningLanguage: true,
          proficiencyLevel: true,
          learningGoals: true,
        }),
      }),
    );
  });

  it.each(["ADMIN", "TEACHER"])(
    "denies %s without querying a student profile",
    async (role) => {
      mockIdentity({ sessionRole: role, databaseRole: role });

      await expect(requireStudentWorkspaceAccess()).rejects.toThrow(
        "NEXT_REDIRECT:/unauthorized",
      );

      expect(mocks.findStudent).not.toHaveBeenCalled();
    },
  );

  it("redirects missing sessions to sign-in", async () => {
    await expect(requireStudentWorkspaceAccess()).rejects.toThrow(
      "NEXT_REDIRECT:/sign-in",
    );

    expect(mocks.findUser).not.toHaveBeenCalled();
    expect(mocks.findStudent).not.toHaveBeenCalled();
  });

  it("denies suspended accounts before reading the student profile", async () => {
    mockIdentity({ banned: true });

    await expect(requireStudentWorkspaceAccess()).rejects.toThrow(
      "NEXT_REDIRECT:/unauthorized",
    );

    expect(mocks.findStudent).not.toHaveBeenCalled();
  });

  it("uses the current database role instead of a stale session role", async () => {
    mockIdentity({
      sessionRole: "ADMIN",
      databaseRole: "STUDENT",
    });
    mocks.findStudent.mockResolvedValue(activeStudent);

    await expect(requireStudentWorkspaceAccess()).resolves.toMatchObject({
      user: { role: "STUDENT" },
      student: activeStudent,
    });
  });

  it("denies users without a linked academic profile", async () => {
    mockIdentity();
    mocks.findStudent.mockResolvedValue(null);

    await expect(requireStudentWorkspaceAccess()).rejects.toThrow(
      "NEXT_REDIRECT:/unauthorized",
    );
  });

  it.each(["INACTIVE", "ARCHIVED"])(
    "denies a %s academic profile",
    async (status) => {
      mockIdentity();
      mocks.findStudent.mockResolvedValue({
        ...activeStudent,
        status,
      });

      await expect(requireStudentWorkspaceAccess()).rejects.toThrow(
        "NEXT_REDIRECT:/unauthorized",
      );
    },
  );

  it("keeps sequential profile reads scoped to their respective identities", async () => {
    const firstUser = mockIdentity({ id: "student-user-a" });
    const firstProfile = { ...activeStudent, id: "profile-a" };
    mocks.findStudent.mockResolvedValueOnce(firstProfile);

    const firstResult = await requireStudentWorkspaceAccess();

    const secondUser = mockIdentity({ id: "student-user-b" });
    const secondProfile = { ...activeStudent, id: "profile-b" };
    mocks.findStudent.mockResolvedValueOnce(secondProfile);

    const secondResult = await requireStudentWorkspaceAccess();

    expect(firstResult.student.id).toBe("profile-a");
    expect(secondResult.student.id).toBe("profile-b");
    expect(mocks.findStudent.mock.calls.map(([query]) => query.where.userId)).toEqual([
      firstUser.id,
      secondUser.id,
    ]);
  });
});
