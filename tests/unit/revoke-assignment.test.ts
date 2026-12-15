import { describe, expect, it, vi } from "vitest";
import type {
  RevokeAssignmentRepository,
  RevokeAssignmentTransaction,
} from "@/modules/assignments/application/ports/revoke-assignment-repository";
import { RevokeAssignment } from "@/modules/assignments/application/use-cases/revoke-assignment";

const teacherId = "teacher-1";
const input = {
  assignmentId: "assignment-1",
  revision: 4,
};
const revokedAt = new Date("2026-12-01T10:00:00.000Z");

function createTransaction(
  overrides: Partial<RevokeAssignmentTransaction> = {},
): RevokeAssignmentTransaction {
  return {
    lockAssignment: vi.fn().mockResolvedValue(undefined),
    findAssignment: vi.fn().mockResolvedValue({
      id: input.assignmentId,
      assignedByTeacherId: teacherId,
      studentTeacherId: teacherId,
      status: "ACTIVE",
      revision: 4,
      revokedAt: null,
    }),
    revokeAssignment: vi.fn().mockImplementation(async (id, data) => ({
      id,
      revokedAt: data.revokedAt,
    })),
    ...overrides,
  };
}

function createUseCase(transaction: RevokeAssignmentTransaction) {
  const repository: RevokeAssignmentRepository = {
    withTeacherTransaction: (_id, operation) => operation(transaction),
  };
  return new RevokeAssignment(repository);
}

describe("RevokeAssignment", () => {
  it("revokes an active assignment and increments its revision", async () => {
    const transaction = createTransaction();

    const result = await createUseCase(transaction).execute(teacherId, input);

    expect(result.assignmentId).toBe(input.assignmentId);
    expect(result.revokedAt).toBeInstanceOf(Date);
    expect(transaction.lockAssignment).toHaveBeenCalledWith(input.assignmentId);
    expect(transaction.findAssignment).toHaveBeenCalledWith(input.assignmentId);
    expect(transaction.revokeAssignment).toHaveBeenCalledWith(input.assignmentId, {
      status: "REVOKED",
      revokedAt: result.revokedAt,
      revision: 5,
    });
  });

  it("returns the existing timestamp without mutating an already revoked assignment", async () => {
    const transaction = createTransaction({
      findAssignment: vi.fn().mockResolvedValue({
        id: input.assignmentId,
        assignedByTeacherId: teacherId,
        studentTeacherId: teacherId,
        status: "REVOKED",
        revision: 9,
        revokedAt,
      }),
    });

    await expect(createUseCase(transaction).execute(teacherId, input)).resolves.toEqual({
      assignmentId: input.assignmentId,
      revokedAt,
    });
    expect(transaction.revokeAssignment).not.toHaveBeenCalled();
  });

  it("rejects a revoked assignment with a missing revocation timestamp", async () => {
    const transaction = createTransaction({
      findAssignment: vi.fn().mockResolvedValue({
        id: input.assignmentId,
        assignedByTeacherId: teacherId,
        studentTeacherId: teacherId,
        status: "REVOKED",
        revision: 9,
        revokedAt: null,
      }),
    });

    await expect(createUseCase(transaction).execute(teacherId, input))
      .rejects.toMatchObject({ code: "INVALID_STATUS" });
    expect(transaction.revokeAssignment).not.toHaveBeenCalled();
  });

  it("returns not found when the assignment does not exist", async () => {
    const transaction = createTransaction({
      findAssignment: vi.fn().mockResolvedValue(null),
    });

    await expect(createUseCase(transaction).execute(teacherId, input))
      .rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(transaction.revokeAssignment).not.toHaveBeenCalled();
  });

  it("returns not found when another teacher created the assignment", async () => {
    const transaction = createTransaction({
      findAssignment: vi.fn().mockResolvedValue({
        id: input.assignmentId,
        assignedByTeacherId: "another-teacher",
        studentTeacherId: teacherId,
        status: "ACTIVE",
        revision: 4,
        revokedAt: null,
      }),
    });

    await expect(createUseCase(transaction).execute(teacherId, input))
      .rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(transaction.revokeAssignment).not.toHaveBeenCalled();
  });

  it("returns not found when the student is no longer assigned to the teacher", async () => {
    const transaction = createTransaction({
      findAssignment: vi.fn().mockResolvedValue({
        id: input.assignmentId,
        assignedByTeacherId: teacherId,
        studentTeacherId: "another-teacher",
        status: "ACTIVE",
        revision: 4,
        revokedAt: null,
      }),
    });

    await expect(createUseCase(transaction).execute(teacherId, input))
      .rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(transaction.revokeAssignment).not.toHaveBeenCalled();
  });

  it("rejects stale revisions", async () => {
    const transaction = createTransaction({
      findAssignment: vi.fn().mockResolvedValue({
        id: input.assignmentId,
        assignedByTeacherId: teacherId,
        studentTeacherId: teacherId,
        status: "ACTIVE",
        revision: 5,
        revokedAt: null,
      }),
    });

    await expect(createUseCase(transaction).execute(teacherId, input))
      .rejects.toMatchObject({ code: "CONFLICT" });
    expect(transaction.revokeAssignment).not.toHaveBeenCalled();
  });
});
