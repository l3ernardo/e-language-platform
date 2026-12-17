import type { Prisma } from "@/generated/prisma/client";
import { AssignmentServiceError } from "@/modules/assignments/application/assignment-errors";
import type {
  AssignableStudentSnapshot,
  CreateStudentAssignmentRecord,
  CreateStudentAssignmentRepository,
  CreateStudentAssignmentTransaction,
} from "@/modules/assignments/application/ports/create-student-assignment-repository";
import { runTeacherAssignmentTransaction } from "@/modules/assignments/infrastructure/persistence/prisma-assignment-transaction";

type PrismaTransaction = Prisma.TransactionClient;

class PrismaCreateStudentAssignmentTransaction implements CreateStudentAssignmentTransaction {
  constructor(private readonly transaction: PrismaTransaction) {}

  async lockStudent(studentId: string): Promise<boolean> {
    const rows = await this.transaction.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "Student" WHERE "id" = ${studentId} FOR UPDATE
    `;
    return rows.length === 1;
  }

  async findStudent(studentId: string): Promise<AssignableStudentSnapshot | null> {
    return this.transaction.student.findFirst({
      where: { id: studentId },
      select: { id: true, teacherId: true, status: true },
    });
  }

  async lockCapsule(capsuleId: string): Promise<void> {
    await this.transaction.$queryRaw`
      SELECT "id" FROM "LearningCapsule" WHERE "id" = ${capsuleId} FOR UPDATE
    `;
  }

  findTeacherOwnedCapsule(capsuleId: string, teacherId: string) {
    return this.transaction.learningCapsule.findFirst({
      where: { id: capsuleId, ownerType: "TEACHER", ownerId: teacherId },
      select: {
        id: true,
        status: true,
        revision: true,
        ownerType: true,
        ownerId: true,
        versions: {
          where: { status: "PUBLISHED" },
          orderBy: { versionNumber: "desc" },
          select: {
            id: true,
            capsuleId: true,
            versionNumber: true,
            status: true,
            resources: {
              select: {
                id: true,
                capsuleVersionId: true,
                type: true,
                source: true,
                text: true,
                url: true,
                assetId: true,
                asset: {
                  select: { id: true, ownerType: true, ownerId: true, status: true, resourceType: true, contentType: true, storageProvider: true },
                },
              },
              orderBy: { position: "asc" },
            },
          },
        },
      },
    });
  }

  async createAssignment(record: CreateStudentAssignmentRecord) {
    try {
      return await this.transaction.studentCapsuleAssignment.create({
        data: record,
        select: { id: true },
      });
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
        throw new AssignmentServiceError(
          "DUPLICATE_ASSIGNMENT",
          "This student already has an active assignment for the selected version.",
        );
      }
      throw error;
    }
  }
}

export class PrismaCreateStudentAssignmentRepository implements CreateStudentAssignmentRepository {
  withTeacherTransaction<T>(
    teacherId: string,
    operation: (transaction: CreateStudentAssignmentTransaction) => Promise<T>,
  ): Promise<T> {
    return runTeacherAssignmentTransaction(teacherId, (transaction) =>
      operation(new PrismaCreateStudentAssignmentTransaction(transaction)),
    );
  }
}
