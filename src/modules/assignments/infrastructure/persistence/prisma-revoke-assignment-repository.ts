import type { Prisma } from "@/generated/prisma/client";
import type {
  RevokeAssignmentRepository,
  RevokeAssignmentTransaction,
  RevokeStudentAssignmentRecord,
  TeacherAssignmentRevocationSnapshot,
} from "@/modules/assignments/application/ports/revoke-assignment-repository";
import { runTeacherAssignmentTransaction } from "@/modules/assignments/infrastructure/persistence/prisma-assignment-transaction";

type PrismaTransaction = Prisma.TransactionClient;

class PrismaRevokeAssignmentTransaction implements RevokeAssignmentTransaction {
  constructor(private readonly transaction: PrismaTransaction) {}

  async lockAssignment(assignmentId: string): Promise<void> {
    await this.transaction.$queryRaw`
      SELECT "id"
      FROM "StudentCapsuleAssignment"
      WHERE "id" = ${assignmentId}
      FOR UPDATE
    `;
  }

  findAssignment(
    assignmentId: string,
  ): Promise<TeacherAssignmentRevocationSnapshot | null> {
    return this.transaction.studentCapsuleAssignment.findFirst({
      where: { id: assignmentId },
      select: {
        id: true,
        assignedByTeacherId: true,
        status: true,
        revision: true,
        revokedAt: true,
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
            assignedByTeacherId: assignment.assignedByTeacherId,
            studentTeacherId: assignment.student.teacherId,
            status: assignment.status,
            revision: assignment.revision,
            revokedAt: assignment.revokedAt,
          }
        : null,
    );
  }

  revokeAssignment(
    assignmentId: string,
    data: RevokeStudentAssignmentRecord,
  ): Promise<{ id: string; revokedAt: Date | null }> {
    return this.transaction.studentCapsuleAssignment.update({
      where: { id: assignmentId },
      data,
      select: {
        id: true,
        revokedAt: true,
      },
    });
  }
}

export class PrismaRevokeAssignmentRepository implements RevokeAssignmentRepository {
  withTeacherTransaction<T>(
    teacherId: string,
    operation: (transaction: RevokeAssignmentTransaction) => Promise<T>,
  ): Promise<T> {
    return runTeacherAssignmentTransaction(teacherId, (transaction) =>
      operation(new PrismaRevokeAssignmentTransaction(transaction)),
    );
  }
}
