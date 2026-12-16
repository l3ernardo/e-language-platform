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
  findFirstMock,
  updateManyMock,
  historyCreateMock,
  historyFindManyMock,
} = vi.hoisted(() => ({
  requireTeacherMock: vi.fn(),
  transactionMock: vi.fn(),
  findFirstMock: vi.fn(),
  updateManyMock: vi.fn(),
  historyCreateMock: vi.fn(),
  historyFindManyMock: vi.fn(),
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

    studentStatusHistory: {
      findMany: historyFindManyMock,
    },
  },
}));

import {
  changeStudentAcademicStatus,
  getStudentStatusHistory,
} from "@/lib/students/student-status-service";

const updatedAt = new Date(
  "2026-12-08T12:00:00.000Z",
);

const student = {
  id: "student-1",
  name: "Alex Morgan",
  email: "alex@example.com",
  phone: null,
  status: "ACTIVE",
  updatedAt,
};

const archiveInput = {
  expectedStatus: "ACTIVE",
  expectedUpdatedAt:
    updatedAt.toISOString(),

  status: "ARCHIVED",
  reason: "TEMPORARY_PAUSE",

  observation: "Temporary absence.",

  expectedReturnDate: "2027-02-01",
};

const transaction = {
  student: {
    findFirst: findFirstMock,
    updateMany: updateManyMock,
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

  findFirstMock.mockResolvedValue(student);

  updateManyMock.mockResolvedValue({
    count: 1,
  });

  historyCreateMock.mockResolvedValue({
    id: "history-1",
    previousStatus: "ACTIVE",
    newStatus: "ARCHIVED",
    reason: "TEMPORARY_PAUSE",
    changedAt: new Date(),
  });

  historyFindManyMock.mockResolvedValue([]);
});

describe("Student academic status service", () => {
  it("archives a teacher-owned student", async () => {
    const result =
      await changeStudentAcademicStatus(
        "student-1",
        archiveInput,
      );

    expect(result.success).toBe(true);

    expect(transactionMock)
      .toHaveBeenCalledTimes(1);
  });

  it("scopes student lookup to authenticated teacher", async () => {
    await changeStudentAcademicStatus(
      "student-1",
      archiveInput,
    );

    expect(findFirstMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "student-1",
          teacherId: "teacher-1",
        },
      }),
    );
  });

  it("uses a concurrency-safe conditional update", async () => {
    await changeStudentAcademicStatus(
      "student-1",
      archiveInput,
    );

    expect(updateManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "student-1",
          teacherId: "teacher-1",
          status: "ACTIVE",
          updatedAt,
        },
      }),
    );
  });

  it("stores the new status and reason", async () => {
    await changeStudentAcademicStatus(
      "student-1",
      archiveInput,
    );

    expect(updateManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "ARCHIVED",
          statusReason: "TEMPORARY_PAUSE",

          expectedReturnDate:
            new Date(
              "2027-02-01T00:00:00.000Z",
            ),
        }),
      }),
    );
  });

  it("records an attributed history entry", async () => {
    await changeStudentAcademicStatus(
      "student-1",
      archiveInput,
    );

    expect(
      historyCreateMock,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          studentId: "student-1",
          changedById: "teacher-1",
          previousStatus: "ACTIVE",
          newStatus: "ARCHIVED",
          reason: "TEMPORARY_PAUSE",
          observation: "Temporary absence.",
          changedAt: expect.any(Date),
        }),
      }),
    );
  });

  it("uses the same timestamp for student and history", async () => {
    await changeStudentAcademicStatus(
      "student-1",
      archiveInput,
    );

    const studentUpdate =
      updateManyMock.mock.calls[0][0];

    const historyEntry =
      historyCreateMock.mock.calls[0][0];

    expect(
      studentUpdate.data.statusChangedAt,
    ).toEqual(
      historyEntry.data.changedAt,
    );
  });

  it("rejects an unavailable student", async () => {
    findFirstMock.mockResolvedValueOnce(null);

    const result =
      await changeStudentAcademicStatus(
        "other-student",
        archiveInput,
      );

    expect(result).toMatchObject({
      success: false,
      code: "NOT_FOUND",
    });

    expect(updateManyMock)
      .not.toHaveBeenCalled();

    expect(historyCreateMock)
      .not.toHaveBeenCalled();
  });

  it("rejects invalid input before accessing the database", async () => {
    const result =
      await changeStudentAcademicStatus(
        "student-1",
        {
          ...archiveInput,
          reason: "PAYMENT_CONFIRMED",
        },
      );

    expect(result).toMatchObject({
      success: false,
      code: "INVALID_INPUT",
    });

    expect(transactionMock)
      .not.toHaveBeenCalled();
  });

  it("rejects an outdated academic status", async () => {
    findFirstMock.mockResolvedValueOnce({
      ...student,
      status: "INACTIVE",
    });

    const result =
      await changeStudentAcademicStatus(
        "student-1",
        archiveInput,
      );

    expect(result).toMatchObject({
      success: false,
      code: "CONFLICT",
    });

    expect(updateManyMock)
      .not.toHaveBeenCalled();
  });

  it("rejects an outdated record timestamp", async () => {
    findFirstMock.mockResolvedValueOnce({
      ...student,
      updatedAt: new Date(
        "2026-12-08T12:05:00.000Z",
      ),
    });

    const result =
      await changeStudentAcademicStatus(
        "student-1",
        archiveInput,
      );

    expect(result).toMatchObject({
      success: false,
      code: "CONFLICT",
    });

    expect(updateManyMock)
      .not.toHaveBeenCalled();
  });

  it("does not create history when a concurrent update wins", async () => {
    updateManyMock.mockResolvedValueOnce({
      count: 0,
    });

    const result =
      await changeStudentAcademicStatus(
        "student-1",
        archiveInput,
      );

    expect(result).toMatchObject({
      success: false,
      code: "CONFLICT",
    });

    expect(historyCreateMock)
      .not.toHaveBeenCalled();
  });

  it("reports failure when history persistence fails", async () => {
    historyCreateMock.mockRejectedValueOnce(
      new Error("Database failure"),
    );

    const result =
      await changeStudentAcademicStatus(
        "student-1",
        archiveInput,
      );

    expect(result).toMatchObject({
      success: false,
      code: "PERSISTENCE_ERROR",
    });
  });

  it("supports confirmed reactivation", async () => {
    findFirstMock.mockResolvedValueOnce({
      ...student,
      status: "ARCHIVED",
    });

    const result =
      await changeStudentAcademicStatus(
        "student-1",
        {
          expectedStatus: "ARCHIVED",

          expectedUpdatedAt:
            updatedAt.toISOString(),

          status: "ACTIVE",
          reason: "REACTIVATED",
          activationConfirmed: true,
        },
      );

    expect(result.success).toBe(true);

    expect(updateManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "ACTIVE",
          statusReason: null,
          expectedReturnDate: null,
        }),
      }),
    );
  });

  it("rejects activation of a legacy student without email", async () => {
    findFirstMock.mockResolvedValueOnce({
      ...student,
      status: "ARCHIVED",
      email: null,
    });

    const result =
      await changeStudentAcademicStatus(
        "student-1",
        {
          expectedStatus: "ARCHIVED",

          expectedUpdatedAt:
            updatedAt.toISOString(),

          status: "ACTIVE",
          reason: "REACTIVATED",
          activationConfirmed: true,
        },
      );

    expect(result).toMatchObject({
      success: false,
      code: "ACTIVATION_REQUIREMENTS",
    });

    expect(updateManyMock)
      .not.toHaveBeenCalled();
  });

  it("ignores client-provided actor identity", async () => {
    await changeStudentAcademicStatus(
      "student-1",
      {
        ...archiveInput,
        changedById: "another-teacher",
      },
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

  it("requires teacher authorization", async () => {
    requireTeacherMock.mockRejectedValueOnce(
      new Error("Unauthorized"),
    );

    await expect(
      changeStudentAcademicStatus(
        "student-1",
        archiveInput,
      ),
    ).rejects.toThrow("Unauthorized");

    expect(transactionMock)
      .not.toHaveBeenCalled();
  });
});

describe("Student academic status history", () => {
  it("scopes history to teacher-owned students", async () => {
    await getStudentStatusHistory(
      "student-1",
    );

    expect(
      historyFindManyMock,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          studentId: "student-1",

          student: {
            teacherId: "teacher-1",
          },
        },
      }),
    );
  });

  it("returns history in reverse chronological order", async () => {
    await getStudentStatusHistory(
      "student-1",
    );

    expect(
      historyFindManyMock,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [
          { changedAt: "desc" },
          { id: "desc" },
        ],
      }),
    );
  });

  it("returns an empty history for legacy records", async () => {
    await expect(
      getStudentStatusHistory(
        "student-1",
      ),
    ).resolves.toEqual([]);
  });

  it("requires authorization before reading history", async () => {
    requireTeacherMock.mockRejectedValueOnce(
      new Error("Unauthorized"),
    );

    await expect(
      getStudentStatusHistory("student-1"),
    ).rejects.toThrow("Unauthorized");

    expect(historyFindManyMock)
      .not.toHaveBeenCalled();
  });
});

describe("Activation without a portal account or reason", () => {
  it("reactivates the academic record without changing the linked account", async () => {
    findFirstMock.mockResolvedValueOnce({ ...student, status: "ARCHIVED", userId: "existing-account" });
    const result = await changeStudentAcademicStatus("student-1", {
      expectedStatus: "ARCHIVED", expectedUpdatedAt: updatedAt.toISOString(), status: "ACTIVE", activationConfirmed: true, observation: "Payment confirmed by teacher.",
    });
    expect(result.success).toBe(true);
    expect(updateManyMock.mock.calls[0][0].data).not.toHaveProperty("userId");
    expect(historyCreateMock.mock.calls[0][0].data).toMatchObject({ reason: null, observation: "Payment confirmed by teacher." });
  });
});
