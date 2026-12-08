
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
  transactionMock,
  historyCreateMock,
} = vi.hoisted(() => ({
  requireTeacherMock: vi.fn(),
  findManyMock: vi.fn(),
  findFirstMock: vi.fn(),
  createMock: vi.fn(),
  updateManyMock: vi.fn(),
  transactionMock: vi.fn(),
  historyCreateMock: vi.fn(),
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

    $transaction: transactionMock,

    studentStatusHistory: {
      create: historyCreateMock,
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

const transaction = {
  student: {
    create: createMock,
  },

  studentStatusHistory: {
    create: historyCreateMock,
  },
};

beforeEach(() => {
  vi.resetAllMocks();

  requireTeacherMock.mockResolvedValue({
    id: "teacher-1",
    role: "TEACHER",
  });

  findManyMock.mockResolvedValue([]);

  findFirstMock.mockResolvedValue({
    id: "student-1",
    ...validStudent,
    status: "ACTIVE",
  });

  createMock.mockResolvedValue({
    id: "student-1",
    ...validStudent,
    status: "INACTIVE",
    userId: null,
  });

  updateManyMock.mockResolvedValue({
    count: 1,
  });

  transactionMock.mockImplementation(
    async (
      callback: (
        tx: typeof transaction,
      ) => unknown,
    ) => callback(transaction),
  );

  historyCreateMock.mockResolvedValue({
    id: "history-1",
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
    findFirstMock.mockResolvedValueOnce(null);

    await expect(
      getStudent("other-student"),
    ).resolves.toBeNull();
  });

  it("creates a student owned by the authenticated teacher", async () => {
    const result = await createStudent(validStudent);

    expect(result.success).toBe(true);

    expect(transactionMock).toHaveBeenCalledTimes(1);

    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          ...validStudent,
          teacherId: "teacher-1",
          status: "INACTIVE",
          statusReason: "PAYMENT_AWAITING_CONFIRMATION",
          statusChangedAt: expect.any(Date),
        },
      }),
    );

    expect(historyCreateMock).toHaveBeenCalledTimes(1);
  });

  it("ignores attempted ownership injection", async () => {
    const result = await createStudent({
      ...validStudent,
      teacherId: "another-teacher",
      userId: "another-user",
      status: "ARCHIVED",
    });

    expect(result.success).toBe(true);

    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          ...validStudent,
          teacherId: "teacher-1",
          status: "INACTIVE",
          statusReason: "PAYMENT_AWAITING_CONFIRMATION",
          statusChangedAt: expect.any(Date),
        },
      }),
    );
  });

  it("rejects an invalid student name", async () => {
    const result = await createStudent({
      ...validStudent,
      name: "",
    });

    expect(result.success).toBe(false);
    expect(transactionMock).not.toHaveBeenCalled();
    expect(createMock).not.toHaveBeenCalled();
    expect(historyCreateMock).not.toHaveBeenCalled();
  });

  it("rejects an invalid email address", async () => {
    const result = await createStudent({
      name: "Alex Morgan",
      email: "invalid-email",
    });

    expect(result.success).toBe(false);
    expect(transactionMock).not.toHaveBeenCalled();
    expect(createMock).not.toHaveBeenCalled();
  });

  it("rejects registration without email", async () => {
    const result = await createStudent({
      name: "Alex Morgan",
    });

    expect(result.success).toBe(false);
    expect(transactionMock).not.toHaveBeenCalled();
    expect(createMock).not.toHaveBeenCalled();
  });

  it("restricts profile updates by teacher ownership", async () => {
    const result = await updateStudent(
      "student-1",
      validStudent,
    );

    expect(result.success).toBe(true);

    expect(findFirstMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "student-1",
          teacherId: "teacher-1",
        },
      }),
    );

    expect(updateManyMock).toHaveBeenCalledWith({
      where: {
        id: "student-1",
        teacherId: "teacher-1",
      },
      data: {
        ...validStudent,
      },
    });
  });

  it("rejects updates when the conditional update finds no student", async () => {
    updateManyMock.mockResolvedValueOnce({
      count: 0,
    });

    const result = await updateStudent(
      "student-1",
      validStudent,
    );

    expect(result.success).toBe(false);
    expect(updateManyMock).toHaveBeenCalledTimes(1);
  });

  it("does not allow direct academic status modification", async () => {
    const result = await updateStudent(
      "student-1",
      {
        ...validStudent,
        status: "ARCHIVED",
        statusReason: "WITHDRAWN",
        statusChangedAt: new Date(),
        expectedReturnDate: "2027-02-01",
      },
    );

    expect(result.success).toBe(true);

    expect(updateManyMock).toHaveBeenCalledWith({
      where: {
        id: "student-1",
        teacherId: "teacher-1",
      },
      data: {
        ...validStudent,
      },
    });

    expect(historyCreateMock).not.toHaveBeenCalled();
    expect(transactionMock).not.toHaveBeenCalled();
  });

  it("ignores invalid academic status during profile editing", async () => {
    const result = await updateStudent(
      "student-1",
      {
        ...validStudent,
        status: "UNKNOWN",
      },
    );

    expect(result.success).toBe(true);

    expect(updateManyMock).toHaveBeenCalledWith({
      where: {
        id: "student-1",
        teacherId: "teacher-1",
      },
      data: {
        ...validStudent,
      },
    });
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

    expect(transactionMock).not.toHaveBeenCalled();
    expect(createMock).not.toHaveBeenCalled();
    expect(historyCreateMock).not.toHaveBeenCalled();
  });

  it("requires teacher authorization before updating students", async () => {
    requireTeacherMock.mockRejectedValue(
      new Error("Unauthorized"),
    );

    await expect(
      updateStudent("student-1", validStudent),
    ).rejects.toThrow("Unauthorized");

    expect(findFirstMock).not.toHaveBeenCalled();
    expect(updateManyMock).not.toHaveBeenCalled();
  });

  it("allows unrelated edits to legacy students without email", async () => {
    findFirstMock.mockResolvedValueOnce({
      id: "student-1",
      email: null,
    });

    const result = await updateStudent(
      "student-1",
      {
        name: "Alex Morgan Updated",
        email: "",
        phone: "123456789",
      },
    );

    expect(result.success).toBe(true);

    expect(updateManyMock).toHaveBeenCalledWith({
      where: {
        id: "student-1",
        teacherId: "teacher-1",
      },
      data: {
        name: "Alex Morgan Updated",
        phone: "123456789",
      },
    });
  });

  it("prevents removing a previously registered email", async () => {
    findFirstMock.mockResolvedValueOnce({
      id: "student-1",
      email: "alex@example.com",
    });

    const result = await updateStudent(
      "student-1",
      {
        name: "Alex Morgan",
        email: "",
      },
    );

    expect(result.success).toBe(false);
    expect(updateManyMock).not.toHaveBeenCalled();
  });

  it("allows completing the email of a legacy student", async () => {
    findFirstMock.mockResolvedValueOnce({
      id: "student-1",
      email: null,
    });

    const result = await updateStudent(
      "student-1",
      {
        name: "Alex Morgan",
        email: "alex@example.com",
      },
    );

    expect(result.success).toBe(true);

    expect(updateManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: "alex@example.com",
        }),
      }),
    );
  });

  it("rejects updates when the student is not owned by the teacher", async () => {
    findFirstMock.mockResolvedValueOnce(null);

    const result = await updateStudent(
      "other-student",
      validStudent,
    );

    expect(result.success).toBe(false);
    expect(updateManyMock).not.toHaveBeenCalled();
  });

  it("allows registration without a phone number", async () => {
    const result = await createStudent({
      name: "Alex Morgan",
      email: "alex@example.com",
    });

    expect(result.success).toBe(true);

    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: "alex@example.com",
          phone: null,
          status: "INACTIVE",
          statusReason: "PAYMENT_AWAITING_CONFIRMATION",
          statusChangedAt: expect.any(Date),
        }),
      }),
    );
  });
});
