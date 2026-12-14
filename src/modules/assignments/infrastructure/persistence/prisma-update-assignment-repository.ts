import type { Prisma } from "@/generated/prisma/client";
import type {
  TeacherAssignmentMetadataSnapshot,
  UpdateAssignmentMetadataTransaction,
  UpdateStudentAssignmentMetadataRecord,
  UpdateAssignmentRepository,
} from "@/modules/assignments/application/ports/update-assignment-repository";
import { runTeacherAssignmentTransaction } from "@/modules/assignments/infrastructure/persistence/prisma-assignment-transaction";

type PrismaTransaction = Prisma.TransactionClient;

class PrismaUpdateAssignmentMetadataTransaction implements UpdateAssignmentMetadataTransaction {
  constructor(private readonly transaction: PrismaTransaction) {}

  async lockAssignment(assignmentId: string): Promise<void> {
    await this.transaction.$queryRaw`
      SELECT "id"
      FROM "StudentCapsuleAssignment"
      WHERE "id" = ${assignmentId}
      FOR UPDATE
    `;
  }

  findTeacherAssignment(
    assignmentId: string,
    teacherId: string,
  ): Promise<TeacherAssignmentMetadataSnapshot | null> {
    return this.transaction.studentCapsuleAssignment.findFirst({
      where: {
        id: assignmentId,
        assignedByTeacherId: teacherId,
      },
      select: {
        id: true,
        status: true,
        revision: true,
        student: {
          select: {
            teacherId: true,
          },
        },
      },
    }).then((assignment) =>
      assignment
        ? {
            id: assignment.id,
            status: assignment.status,
            revision: assignment.revision,
            studentTeacherId: assignment.student.teacherId,
          }
        : null,
    );
  }

  updateAssignment(
    assignmentId: string,
    data: UpdateStudentAssignmentMetadataRecord,
  ): Promise<{ id: string; revision: number }> {
    return this.transaction.studentCapsuleAssignment.update({
      where: { id: assignmentId },
      data,
      select: {
        id: true,
        revision: true,
      },
    });
  }
}

export class PrismaUpdateAssignmentRepository implements UpdateAssignmentRepository {
  withTeacherTransaction<T>(
    teacherId: string,
    operation: (transaction: UpdateAssignmentMetadataTransaction) => Promise<T>,
  ): Promise<T> {
    return runTeacherAssignmentTransaction(teacherId, (transaction) =>
      operation(new PrismaUpdateAssignmentMetadataTransaction(transaction)),
    );
  }
}
