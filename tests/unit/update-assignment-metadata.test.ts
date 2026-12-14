import { describe, expect, it, vi } from "vitest";
import type {
  UpdateAssignmentMetadataTransaction,
  UpdateAssignmentRepository,
} from "@/modules/assignments/application/ports/update-assignment-repository";
import { UpdateAssignmentMetadata } from "@/modules/assignments/application/use-cases/update-assignment-metadata";

const teacherId = "teacher-1";
const input = {
  assignmentId: "assignment-1",
  revision: 4,
  instructions: "Updated instructions",
  dueDate: new Date("2027-02-10T00:00:00.000Z"),
};

function createTransaction(
  overrides: Partial<UpdateAssignmentMetadataTransaction> = {},
): UpdateAssignmentMetadataTransaction {
  return {
    lockAssignment: vi.fn().mockResolvedValue(undefined),
    findTeacherAssignment: vi.fn().mockResolvedValue({
      id: "assignment-1",
      status: "ACTIVE",
      revision: 4,
      studentTeacherId: teacherId,
    }),
    updateAssignment: vi.fn().mockImplementation(async (_id, data) => ({
      id: "assignment-1",
      revision: data.revision,
    })),
    ...overrides,
  };
}

function createUseCase(transaction: UpdateAssignmentMetadataTransaction) {
  const repository: UpdateAssignmentRepository = {
    withTeacherTransaction: (_id, operation) => operation(transaction),
  };
  return new UpdateAssignmentMetadata(repository);
}

describe("UpdateAssignmentMetadata", () => {
  it("updates supplied metadata and increments the revision", async () => {
    const transaction = createTransaction();
    const useCase = createUseCase(transaction);

    await expect(useCase.execute(teacherId, input)).resolves.toEqual({
      assignmentId: "assignment-1",
      revision: 5,
    });

    expect(transaction.lockAssignment).toHaveBeenCalledWith(input.assignmentId);
    expect(transaction.findTeacherAssignment).toHaveBeenCalledWith(
      input.assignmentId,
      teacherId,
    );
    expect(transaction.updateAssignment).toHaveBeenCalledWith("assignment-1", {
      instructions: input.instructions,
      dueDate: input.dueDate,
      revision: 5,
    });
  });

  it("preserves omitted metadata fields while still incrementing the revision", async () => {
    const transaction = createTransaction();
    const useCase = createUseCase(transaction);

    await expect(useCase.execute(teacherId, {
      assignmentId: input.assignmentId,
      revision: 4,
    })).resolves.toEqual({
      assignmentId: "assignment-1",
      revision: 5,
    });

    expect(transaction.updateAssignment).toHaveBeenCalledWith("assignment-1", {
      revision: 5,
    });
  });

  it("allows explicitly clearing metadata with null", async () => {
    const transaction = createTransaction();
    const useCase = createUseCase(transaction);

    await useCase.execute(teacherId, {
      assignmentId: input.assignmentId,
      revision: 4,
      instructions: null,
      dueDate: null,
    });

    expect(transaction.updateAssignment).toHaveBeenCalledWith("assignment-1", {
      instructions: null,
      dueDate: null,
      revision: 5,
    });
  });

  it("returns not found when the assignment is outside the teacher's assignment scope", async () => {
    const transaction = createTransaction({
      findTeacherAssignment: vi.fn().mockResolvedValue(null),
    });

    await expect(createUseCase(transaction).execute(teacherId, input))
      .rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(transaction.updateAssignment).not.toHaveBeenCalled();
  });

  it("rejects an assignment whose student is no longer assigned to the teacher", async () => {
    const transaction = createTransaction({
      findTeacherAssignment: vi.fn().mockResolvedValue({
        id: "assignment-1",
        status: "ACTIVE",
        revision: 4,
        studentTeacherId: "another-teacher",
      }),
    });

    await expect(createUseCase(transaction).execute(teacherId, input))
      .rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(transaction.updateAssignment).not.toHaveBeenCalled();
  });

  it("rejects revoked assignments", async () => {
    const transaction = createTransaction({
      findTeacherAssignment: vi.fn().mockResolvedValue({
        id: "assignment-1",
        status: "REVOKED",
        revision: 4,
        studentTeacherId: teacherId,
      }),
    });

    await expect(createUseCase(transaction).execute(teacherId, input))
      .rejects.toMatchObject({ code: "INVALID_STATUS" });
    expect(transaction.updateAssignment).not.toHaveBeenCalled();
  });

  it("rejects stale revisions", async () => {
    const transaction = createTransaction({
      findTeacherAssignment: vi.fn().mockResolvedValue({
        id: "assignment-1",
        status: "ACTIVE",
        revision: 5,
        studentTeacherId: teacherId,
      }),
    });

    await expect(createUseCase(transaction).execute(teacherId, input))
      .rejects.toMatchObject({ code: "CONFLICT" });
    expect(transaction.updateAssignment).not.toHaveBeenCalled();
  });
});
