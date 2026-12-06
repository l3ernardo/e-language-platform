
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const {
  requireTeacherMock,
  findManyMock,
  findFirstMock,
  createMock,
  updateManyMock,
} = vi.hoisted(() => ({
  requireTeacherMock: vi.fn(),
  findManyMock: vi.fn(),
  findFirstMock: vi.fn(),
  createMock: vi.fn(),
  updateManyMock: vi.fn(),
}));

vi.mock("@/lib/students/require-teacher", () => ({
  requireTeacher: requireTeacherMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    student: {
      findMany: findManyMock,
      findFirst: findFirstMock,
      create: createMock,
      updateMany: updateManyMock,
    },
  },
}));

import {
  getStudents,
  getStudent,
  createStudent,
  updateStudent,
} from "@/lib/students/student-management";

const validStudent = {
  name: "Alex Morgan",
  email: "alex@example.com",
  phone: "123456789",
};

beforeEach(() => {
  vi.resetAllMocks();

  requireTeacherMock.mockResolvedValue({
    id: "teacher-1",
    role: "TEACHER",
  });

  findManyMock.mockResolvedValue([]);
  findFirstMock.mockResolvedValue(null);

  createMock.mockResolvedValue({
    id: "student-1",
    ...validStudent,
    status: "ACTIVE",
    userId: null,
  });

  updateManyMock.mockResolvedValue({
    count: 1,
  });
});

describe("Student management", () => {
  it("lists only students belonging to the current teacher", async () => {
    await getStudents();

    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          teacherId: "teacher-1",
        },
      }),
    );
  });

  it("scopes individual student access to the current teacher", async () => {
    await getStudent("student-1");

    expect(findFirstMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "student-1",
          teacherId: "teacher-1",
        },
      }),
    );
  });

  it("returns null for an unavailable student", async () => {
    await expect(
      getStudent("other-student"),
    ).resolves.toBeNull();
  });

  it("creates a student owned by the authenticated teacher", async () => {
    const result = await createStudent(validStudent);

    expect(result.success).toBe(true);

    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          ...validStudent,
          teacherId: "teacher-1",
          status: "ACTIVE",
        },
      }),
    );
  });

  it("ignores attempted ownership injection", async () => {
    await createStudent({
      ...validStudent,
      teacherId: "another-teacher",
      userId: "another-user",
      status: "ARCHIVED",
    });

    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          ...validStudent,
          teacherId: "teacher-1",
          status: "ACTIVE",
        },
      }),
    );
  });

  it("rejects an invalid student name", async () => {
    const result = await createStudent({
      name: "",
    });

    expect(result.success).toBe(false);
    expect(createMock).not.toHaveBeenCalled();
  });

  it("rejects an invalid email address", async () => {
    const result = await createStudent({
      name: "Alex Morgan",
      email: "invalid-email",
    });

    expect(result.success).toBe(false);
    expect(createMock).not.toHaveBeenCalled();
  });

  it("allows registration without contact information", async () => {
    const result = await createStudent({
      name: "Alex Morgan",
    });

    expect(result.success).toBe(true);

    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          name: "Alex Morgan",
          email: null,
          phone: null,
          teacherId: "teacher-1",
          status: "ACTIVE",
        },
      }),
    );
  });

  it("restricts profile updates by teacher ownership", async () => {
    const result = await updateStudent("student-1", {
      ...validStudent,
      status: "INACTIVE",
    });

    expect(result.success).toBe(true);

    expect(updateManyMock).toHaveBeenCalledWith({
      where: {
        id: "student-1",
        teacherId: "teacher-1",
      },
      data: {
        ...validStudent,
        status: "INACTIVE",
      },
    });
  });

  it("rejects updates to unavailable students", async () => {
    updateManyMock.mockResolvedValue({
      count: 0,
    });

    const result = await updateStudent("other-student", {
      ...validStudent,
      status: "ACTIVE",
    });

    expect(result.success).toBe(false);
  });

  it("rejects an invalid academic status", async () => {
    const result = await updateStudent("student-1", {
      ...validStudent,
      status: "UNKNOWN",
    });

    expect(result.success).toBe(false);
    expect(updateManyMock).not.toHaveBeenCalled();
  });

  it("requires teacher authorization before retrieving data", async () => {
    requireTeacherMock.mockRejectedValue(
      new Error("Unauthorized"),
    );

    await expect(getStudents()).rejects.toThrow(
      "Unauthorized",
    );

    expect(findManyMock).not.toHaveBeenCalled();
  });

  it("requires teacher authorization before creating students", async () => {
    requireTeacherMock.mockRejectedValue(
      new Error("Unauthorized"),
    );

    await expect(
      createStudent(validStudent),
    ).rejects.toThrow("Unauthorized");

    expect(createMock).not.toHaveBeenCalled();
  });

  it("requires teacher authorization before updating students", async () => {
    requireTeacherMock.mockRejectedValue(
      new Error("Unauthorized"),
    );

    await expect(
      updateStudent("student-1", {
        ...validStudent,
        status: "ACTIVE",
      }),
    ).rejects.toThrow("Unauthorized");

    expect(updateManyMock).not.toHaveBeenCalled();
  });
});
