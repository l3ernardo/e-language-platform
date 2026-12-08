import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const {
  requireTeacherMock,
  transactionMock,
  createMock,
  historyCreateMock,
} = vi.hoisted(() => ({
  requireTeacherMock: vi.fn(),
  transactionMock: vi.fn(),
  createMock: vi.fn(),
  historyCreateMock: vi.fn(),
}));

vi.mock(
  "@/lib/students/require-teacher",
  () => ({
    requireTeacher: requireTeacherMock,
  }),
);

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: transactionMock,
  },
}));

import {
  createStudent,
} from "@/lib/students/student-management";

const validInput = {
  name: "Alex Morgan",
  email: "alex@example.com",
  phone: "123456789",
};

const registeredStudent = {
  id: "student-1",
  ...validInput,
  teacherId: "teacher-1",
  userId: null,
  status: "INACTIVE",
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

  transactionMock.mockImplementation(
    async (
      callback: (
        tx: typeof transaction,
      ) => unknown,
    ) => callback(transaction),
  );

  createMock.mockResolvedValue(
    registeredStudent,
  );

  historyCreateMock.mockResolvedValue({
    id: "history-1",
  });
});

describe("Student registration audit history", () => {
  it("registers a student successfully", async () => {
    const result = await createStudent(
      validInput,
    );

    expect(result.success).toBe(true);

    expect(transactionMock)
      .toHaveBeenCalledTimes(1);
  });

  it("registers students as inactive", async () => {
    await createStudent(validInput);

    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "INACTIVE",

          statusReason:
            "PAYMENT_AWAITING_CONFIRMATION",

          statusChangedAt:
            expect.any(Date),
        }),
      }),
    );
  });

  it("creates an initial history record", async () => {
    await createStudent(validInput);

    expect(
      historyCreateMock,
    ).toHaveBeenCalledWith({
      data: {
        studentId: "student-1",
        changedById: "teacher-1",

        previousStatus: null,
        newStatus: "INACTIVE",

        reason:
          "PAYMENT_AWAITING_CONFIRMATION",

        observation: null,
        expectedReturnDate: null,

        changedAt: expect.any(Date),
      },
    });
  });

  it("uses the same status timestamp for both records", async () => {
    await createStudent(validInput);

    const studentData =
      createMock.mock.calls[0][0].data;

    const historyData =
      historyCreateMock.mock.calls[0][0].data;

    expect(
      studentData.statusChangedAt,
    ).toEqual(
      historyData.changedAt,
    );
  });

  it("attributes registration to the authenticated teacher", async () => {
    await createStudent(validInput);

    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          teacherId: "teacher-1",
        }),
      }),
    );

    expect(
      historyCreateMock,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          changedById: "teacher-1",
        }),
      }),
    );
  });

  it("ignores client-provided status and ownership", async () => {
    await createStudent({
      ...validInput,

      status: "ACTIVE",
      statusReason: "PAYMENT_CONFIRMED",

      teacherId: "other-teacher",
      changedById: "other-teacher",
      userId: "other-user",
    });

    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          teacherId: "teacher-1",
          status: "INACTIVE",

          statusReason:
            "PAYMENT_AWAITING_CONFIRMATION",
        }),
      }),
    );

    expect(
      createMock.mock.calls[0][0].data,
    ).not.toHaveProperty("userId");

    expect(
      historyCreateMock.mock.calls[0][0]
        .data.changedById,
    ).toBe("teacher-1");
  });

  it("does not provision a platform account", async () => {
    const result = await createStudent(
      validInput,
    );

    expect(result.success).toBe(true);

    if (result.success) {
      expect(
        result.student.userId,
      ).toBeNull();
    }

    expect(
      createMock.mock.calls[0][0].data,
    ).not.toHaveProperty("userId");

    expect(
      createMock.mock.calls[0][0].data,
    ).not.toHaveProperty("user");
  });

  it("does not create history for invalid registration", async () => {
    const result = await createStudent({
      name: "Alex Morgan",
    });

    expect(result.success).toBe(false);

    expect(transactionMock)
      .not.toHaveBeenCalled();

    expect(historyCreateMock)
      .not.toHaveBeenCalled();
  });

  it("does not create history if student creation fails", async () => {
    createMock.mockRejectedValueOnce(
      new Error("Database failure"),
    );

    const result = await createStudent(
      validInput,
    );

    expect(result.success).toBe(false);

    expect(historyCreateMock)
      .not.toHaveBeenCalled();
  });

  it("reports registration failure if history creation fails", async () => {
    historyCreateMock.mockRejectedValueOnce(
      new Error("History insert failed"),
    );

    const result = await createStudent(
      validInput,
    );

    expect(result.success).toBe(false);

    expect(transactionMock)
      .toHaveBeenCalledTimes(1);
  });

  it("requires teacher authentication", async () => {
    requireTeacherMock.mockRejectedValueOnce(
      new Error("Unauthorized"),
    );

    await expect(
      createStudent(validInput),
    ).rejects.toThrow("Unauthorized");

    expect(transactionMock)
      .not.toHaveBeenCalled();
  });
});