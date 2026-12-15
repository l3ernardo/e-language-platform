import { describe, expect, it, vi } from "vitest";
import { AssignmentServiceError } from "@/modules/assignments/application/assignment-errors";
import type {
  CreateStudentAssignmentRepository,
  CreateStudentAssignmentTransaction,
} from "@/modules/assignments/application/ports/create-student-assignment-repository";
import { CreateStudentAssignment } from "@/modules/assignments/application/use-cases/create-student-assignment";

const teacherId = "teacher-1";
const input = {
  studentId: "student-1",
  capsuleId: "capsule-1",
  confirmedVersionId: "version-1",
  expectedCapsuleRevision: 3,
  instructions: "Complete this activity",
  dueDate: new Date("2027-01-15T00:00:00.000Z"),
};

function createTransaction(
  overrides: Partial<CreateStudentAssignmentTransaction> = {},
): CreateStudentAssignmentTransaction {
  return {
    lockStudent: vi.fn().mockResolvedValue(true),
    findStudent: vi.fn().mockResolvedValue({
      id: "student-1",
      teacherId,
      status: "ACTIVE",
    }),
    lockCapsule: vi.fn().mockResolvedValue(undefined),
    findTeacherOwnedCapsule: vi.fn().mockResolvedValue({
      id: "capsule-1",
      status: "PUBLISHED",
      revision: 3,
      ownerType: "TEACHER",
      ownerId: teacherId,
      versions: [
        {
          id: "version-1",
          capsuleId: "capsule-1",
          versionNumber: 2,
          status: "PUBLISHED",
          resources: [
            {
              id: "resource-1",
              capsuleVersionId: "version-1",
              type: "TEXT",
              source: "NATIVE",
              text: "Learning content",
              url: null,
            },
          ],
        },
      ],
    }),
    createAssignment: vi.fn().mockResolvedValue({ id: "assignment-1" }),
    ...overrides,
  };
}

function createUseCase(transaction: CreateStudentAssignmentTransaction) {
  const repository: CreateStudentAssignmentRepository = {
    withTeacherTransaction: (_id, operation) => operation(transaction),
  };
  return new CreateStudentAssignment(repository);
}

describe("CreateStudentAssignment", () => {
  it("creates an assignment for an active student and the confirmed published version", async () => {
    const transaction = createTransaction();
    const useCase = createUseCase(transaction);

    await expect(useCase.execute(teacherId, input)).resolves.toEqual({
      assignmentId: "assignment-1",
    });

    expect(transaction.lockStudent).toHaveBeenCalledWith(input.studentId);
    expect(transaction.lockCapsule).toHaveBeenCalledWith(input.capsuleId);
    expect(transaction.createAssignment).toHaveBeenCalledWith({
      studentId: input.studentId,
      assignedByTeacherId: teacherId,
      capsuleVersionId: "version-1",
      instructions: input.instructions,
      dueDate: input.dueDate,
    });
  });

  it("rejects a student outside the teacher's scope", async () => {
    const transaction = createTransaction({
      findStudent: vi.fn().mockResolvedValue({
        id: "student-1",
        teacherId: "another-teacher",
        status: "ACTIVE",
      }),
    });

    await expect(createUseCase(transaction).execute(teacherId, input))
      .rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(transaction.createAssignment).not.toHaveBeenCalled();
  });

  it("rejects inactive students", async () => {
    const transaction = createTransaction({
      findStudent: vi.fn().mockResolvedValue({
        id: "student-1",
        teacherId,
        status: "INACTIVE",
      }),
    });

    await expect(createUseCase(transaction).execute(teacherId, input))
      .rejects.toMatchObject({ code: "NOT_ASSIGNABLE" });
    expect(transaction.createAssignment).not.toHaveBeenCalled();
  });

  it("rejects missing students", async () => {
    const transaction = createTransaction({
      lockStudent: vi.fn().mockResolvedValue(false),
    });

    await expect(createUseCase(transaction).execute(teacherId, input))
      .rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("rejects a stale capsule version or revision", async () => {
    const transaction = createTransaction({
      findTeacherOwnedCapsule: vi.fn().mockResolvedValue({
        id: "capsule-1",
        status: "PUBLISHED",
        revision: 4,
        ownerType: "TEACHER",
        ownerId: teacherId,
        versions: [{
          id: "version-1",
          capsuleId: "capsule-1",
          versionNumber: 2,
          status: "PUBLISHED",
          resources: [{
            id: "resource-1",
            capsuleVersionId: "version-1",
            type: "TEXT",
            source: "NATIVE",
            text: "Learning content",
            url: null,
          }],
        }],
      }),
    });

    await expect(createUseCase(transaction).execute(teacherId, input))
      .rejects.toMatchObject({ code: "STALE_VERSION" });
    expect(transaction.createAssignment).not.toHaveBeenCalled();
  });

  it("rejects unsupported resources", async () => {
    const transaction = createTransaction({
      findTeacherOwnedCapsule: vi.fn().mockResolvedValue({
        id: "capsule-1",
        status: "PUBLISHED",
        revision: 3,
        ownerType: "TEACHER",
        ownerId: teacherId,
        versions: [{
          id: "version-1",
          capsuleId: "capsule-1",
          versionNumber: 2,
          status: "PUBLISHED",
          resources: [{
            id: "resource-1",
            capsuleVersionId: "version-1",
            type: "DOCUMENT",
            source: "FILE",
            text: null,
            url: null,
          }],
        }],
      }),
    });

    await expect(createUseCase(transaction).execute(teacherId, input))
      .rejects.toMatchObject({ code: "UNSUPPORTED_RESOURCE" });
    expect(transaction.createAssignment).not.toHaveBeenCalled();
  });

  it("preserves duplicate assignment errors from persistence", async () => {
    const transaction = createTransaction({
      createAssignment: vi.fn().mockRejectedValue(
        new AssignmentServiceError(
          "DUPLICATE_ASSIGNMENT",
          "This student already has an active assignment for the selected version.",
        ),
      ),
    });

    await expect(createUseCase(transaction).execute(teacherId, input))
      .rejects.toMatchObject({ code: "DUPLICATE_ASSIGNMENT" });
  });
});
