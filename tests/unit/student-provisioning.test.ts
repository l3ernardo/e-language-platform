
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireTeacher: vi.fn(),
  transaction: vi.fn(),
  findStudent: vi.fn(),
  findUser: vi.fn(),
  createUser: vi.fn(),
  linkStudent: vi.fn(),
}));

vi.mock("@/lib/students/require-teacher", () => ({
  requireTeacher: mocks.requireTeacher,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: mocks.transaction,
  },
}));

import { provisionStudentAccount } from "@/lib/students/student-provisioning";

const studentId =
  "550e8400-e29b-41d4-a716-446655440000";

const student = {
  id: studentId,
  name: "Alex Morgan",
  email: "alex@example.com",
  teacherId: "teacher-1",
  userId: null,
  status: "ACTIVE",
  updatedAt: new Date(),
};

beforeEach(() => {
  vi.resetAllMocks();

  mocks.requireTeacher.mockResolvedValue({
    id: "teacher-1",
    role: "TEACHER",
  });

  mocks.findStudent.mockResolvedValue(student);
  mocks.findUser.mockResolvedValue(null);

  mocks.createUser.mockResolvedValue({
    id: "student-user-1",
  });

  mocks.linkStudent.mockResolvedValue({
    count: 1,
  });

  mocks.transaction.mockImplementation(
    async (callback) =>
      callback({
        student: {
          findFirst: mocks.findStudent,
          updateMany: mocks.linkStudent,
        },
        user: {
          findUnique: mocks.findUser,
          create: mocks.createUser,
        },
      }),
  );
});

describe("Student account provisioning", () => {
  it("creates a STUDENT platform account", async () => {
    const result =
      await provisionStudentAccount(studentId);

    expect(result.success).toBe(true);

    expect(mocks.createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          id: expect.any(String),
          name: student.name,
          email: student.email,
          role: "STUDENT",
          emailVerified: false,
          banned: false,
        },
      }),
    );
  });

  it("links the new account to the academic profile", async () => {
    await provisionStudentAccount(studentId);

    expect(mocks.linkStudent).toHaveBeenCalledWith({
      where: {
        id: studentId,
        teacherId: "teacher-1",
        userId: null,
        status: "ACTIVE",
        updatedAt: student.updatedAt,
      },
      data: {
        userId: "student-user-1",
      },
    });
  });

  it("requires teacher ownership", async () => {
    await provisionStudentAccount(studentId);

    expect(mocks.findStudent).toHaveBeenCalledWith({
      where: {
        id: studentId,
        teacherId: "teacher-1",
      },
    });
  });

  it("rejects unavailable student records", async () => {
    mocks.findStudent.mockResolvedValue(null);

    expect(
      (await provisionStudentAccount(studentId)).success,
    ).toBe(false);

    expect(mocks.createUser).not.toHaveBeenCalled();
  });

  it.each(["INACTIVE", "ARCHIVED"])(
    "rejects %s students",
    async (status) => {
      mocks.findStudent.mockResolvedValue({
        ...student,
        status,
      });

      expect(
        (await provisionStudentAccount(studentId)).success,
      ).toBe(false);

      expect(mocks.createUser).not.toHaveBeenCalled();
    },
  );

  it("rejects students without email addresses", async () => {
    mocks.findStudent.mockResolvedValue({
      ...student,
      email: null,
    });

    expect(
      (await provisionStudentAccount(studentId)).success,
    ).toBe(false);

    expect(mocks.createUser).not.toHaveBeenCalled();
  });

  it("rejects duplicate email addresses", async () => {
    mocks.findUser.mockResolvedValue({
      id: "existing-user",
    });

    expect(
      (await provisionStudentAccount(studentId)).success,
    ).toBe(false);

    expect(mocks.createUser).not.toHaveBeenCalled();
  });

  it("rejects already linked students", async () => {
    mocks.findStudent.mockResolvedValue({
      ...student,
      userId: "existing-user",
    });

    expect(
      (await provisionStudentAccount(studentId)).success,
    ).toBe(false);

    expect(mocks.createUser).not.toHaveBeenCalled();
  });

  it("rejects malformed student identifiers", async () => {
    expect(
      (await provisionStudentAccount("invalid-id")).success,
    ).toBe(false);

    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("rejects unauthorized users", async () => {
    mocks.requireTeacher.mockRejectedValue(
      new Error("Unauthorized"),
    );

    await expect(
      provisionStudentAccount(studentId),
    ).rejects.toThrow("Unauthorized");

    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("returns failure when account linking fails", async () => {
    mocks.linkStudent.mockResolvedValue({
      count: 0,
    });

    expect(
      (await provisionStudentAccount(studentId)).success,
    ).toBe(false);
  });
});
