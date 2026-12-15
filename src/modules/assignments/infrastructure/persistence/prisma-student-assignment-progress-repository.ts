import { AssignmentServiceError } from "@/modules/assignments/application/assignment-errors";
import type {
  StudentAssignmentProgressRepository,
  StudentAssignmentProgressSnapshot,
  StudentAssignmentProgressTransaction,
  StudentProgressCompletionSnapshot,
} from "@/modules/assignments/application/ports/student-assignment-progress-repository";
import {
  runStudentAssignmentTransaction,
  type AssignmentTransaction,
} from "@/modules/assignments/infrastructure/persistence/prisma-assignment-transaction";

function isSuspended(account: { banned: boolean | null; banExpires: Date | null } | null): boolean {
  if (!account) return true;
  return Boolean(account.banned) && (account.banExpires === null || account.banExpires >= new Date());
}

class PrismaStudentAssignmentProgressTransaction implements StudentAssignmentProgressTransaction {
  constructor(
    private readonly transaction: AssignmentTransaction,
    private readonly authenticatedUserId: string,
  ) {}

  async findProgressContext(assignmentId: string): Promise<StudentAssignmentProgressSnapshot> {
    await this.transaction.$queryRaw`
      SELECT "id" FROM "Student" WHERE "userId" = ${this.authenticatedUserId} FOR UPDATE
    `;

    const student = await this.transaction.student.findFirst({
      where: { userId: this.authenticatedUserId },
      select: { id: true, status: true, teacherId: true, userId: true },
    });

    if (!student || student.status !== "ACTIVE" || student.userId !== this.authenticatedUserId) {
      throw new AssignmentServiceError("FORBIDDEN", "The linked academic student profile is unavailable.");
    }

    await this.transaction.$queryRaw`
      SELECT "id" FROM "StudentCapsuleAssignment" WHERE "id" = ${assignmentId} FOR UPDATE
    `;

    const assignment = await this.transaction.studentCapsuleAssignment.findFirst({
      where: { id: assignmentId, studentId: student.id },
      include: {
        student: { select: { status: true, teacherId: true, userId: true } },
        capsuleVersion: {
          select: {
            id: true,
            status: true,
            resources: {
              select: { id: true, type: true, source: true, text: true, url: true, position: true },
              orderBy: { position: "asc" },
            },
          },
        },
        completions: {
          select: { resourceId: true, completedAt: true },
          orderBy: { completedAt: "asc" },
        },
      },
    });

    if (!assignment) {
      throw new AssignmentServiceError("NOT_FOUND", "The requested assignment was not found.");
    }
    if (assignment.status !== "ACTIVE") {
      throw new AssignmentServiceError("INVALID_STATUS", "The assignment is not active.");
    }
    if (
      assignment.student.status !== "ACTIVE" ||
      assignment.student.teacherId !== assignment.assignedByTeacherId ||
      assignment.student.userId !== this.authenticatedUserId
    ) {
      throw new AssignmentServiceError("FORBIDDEN", "The assignment is no longer available.");
    }

    await this.transaction.$queryRaw`
      SELECT "id" FROM "user" WHERE "id" = ${assignment.assignedByTeacherId} FOR SHARE
    `;

    const teacher = await this.transaction.user.findUnique({
      where: { id: assignment.assignedByTeacherId },
      select: { role: true, banned: true, banExpires: true },
    });

    if (!teacher || teacher.role !== "TEACHER" || isSuspended(teacher)) {
      throw new AssignmentServiceError("FORBIDDEN", "The assignment is currently unavailable.");
    }
    if (assignment.capsuleVersion.status !== "PUBLISHED") {
      throw new AssignmentServiceError("RESOURCE_UNAVAILABLE", "The assigned capsule is unavailable.");
    }

    return {
      id: assignment.id,
      status: assignment.status,
      startedAt: assignment.startedAt,
      capsuleVersionId: assignment.capsuleVersionId,
      capsuleVersion: {
        status: assignment.capsuleVersion.status,
        resources: assignment.capsuleVersion.resources,
      },
      completions: assignment.completions,
    };
  }

  async setStartedAt(assignmentId: string, startedAt: Date): Promise<Date> {
    const updated = await this.transaction.studentCapsuleAssignment.update({
      where: { id: assignmentId },
      data: { startedAt },
      select: { startedAt: true },
    });
    return updated.startedAt ?? startedAt;
  }

  findCompletion(assignmentId: string, resourceId: string): Promise<StudentProgressCompletionSnapshot | null> {
    return this.transaction.studentResourceCompletion.findUnique({
      where: { assignmentId_resourceId: { assignmentId, resourceId } },
      select: { resourceId: true, completedAt: true },
    });
  }

  async createCompletion(
    assignmentId: string,
    resourceId: string,
    capsuleVersionId: string,
  ): Promise<StudentProgressCompletionSnapshot> {
    try {
      return await this.transaction.studentResourceCompletion.create({
        data: { assignmentId, resourceId, capsuleVersionId },
        select: { resourceId: true, completedAt: true },
      });
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
        const retained = await this.findCompletion(assignmentId, resourceId);
        if (retained) return retained;
      }
      throw error;
    }
  }

}

export class PrismaStudentAssignmentProgressRepository implements StudentAssignmentProgressRepository {
  withStudentTransaction<T>(
    authenticatedUserId: string,
    operation: (transaction: StudentAssignmentProgressTransaction) => Promise<T>,
  ): Promise<T> {
    return runStudentAssignmentTransaction(authenticatedUserId, (transaction) =>
      operation(new PrismaStudentAssignmentProgressTransaction(transaction, authenticatedUserId)),
    );
  }
}
