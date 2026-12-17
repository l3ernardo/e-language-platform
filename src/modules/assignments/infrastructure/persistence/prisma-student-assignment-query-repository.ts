import { pedagogicalMetadataSchema } from "@/lib/validations/content-metadata.schema";
import { AssignmentServiceError } from "@/modules/assignments/application/assignment-errors";
import type {
  StudentAssignmentDetailSnapshot,
  StudentAssignmentListSnapshot,
  StudentAssignmentQueryRepository,
} from "@/modules/assignments/application/ports/student-assignment-query-repository";
import { runStudentAssignmentTransaction } from "@/modules/assignments/infrastructure/persistence/prisma-assignment-transaction";

export class PrismaStudentAssignmentQueryRepository implements StudentAssignmentQueryRepository {
  async findForCurrentStudent(
    authenticatedUserId: string,
  ): Promise<StudentAssignmentListSnapshot[]> {
    return runStudentAssignmentTransaction(authenticatedUserId, async (transaction) => {
      await transaction.$queryRaw`
        SELECT "id"
        FROM "Student"
        WHERE "userId" = ${authenticatedUserId}
        FOR UPDATE
      `;

      const profile = await transaction.student.findFirst({
        where: { userId: authenticatedUserId },
        select: {
          id: true,
          status: true,
          teacherId: true,
          userId: true,
        },
      });

      if (
        !profile ||
        profile.status !== "ACTIVE" ||
        profile.userId !== authenticatedUserId
      ) {
        throw new AssignmentServiceError(
          "FORBIDDEN",
          "The linked academic student profile is unavailable.",
        );
      }

      const assignments = await transaction.studentCapsuleAssignment.findMany({
        where: { studentId: profile.id },
        select: {
          id: true,
          assignedByTeacherId: true,
          status: true,
          instructions: true,
          dueDate: true,
          assignedAt: true,
          revokedAt: true,
          startedAt: true,
          revision: true,
          capsuleVersionId: true,
          capsuleVersion: {
            select: {
              title: true,
              description: true,
              metadata: true,
              resources: { select: { id: true } },
            },
          },
          completions: {
            select: {
              resourceId: true,
              completedAt: true,
            },
          },
        },
        orderBy: [
          { assignedAt: "desc" },
          { id: "asc" },
        ],
      });

      const visible: StudentAssignmentListSnapshot[] = [];

      for (const assignment of assignments) {
        const teacher = await transaction.user.findUnique({
          where: { id: assignment.assignedByTeacherId },
          select: {
            role: true,
            banned: true,
            banExpires: true,
          },
        });

        const suspended =
          Boolean(teacher?.banned) &&
          (teacher?.banExpires === null || teacher!.banExpires >= new Date());

        if (
          !teacher ||
          teacher.role !== "TEACHER" ||
          suspended ||
          profile.teacherId !== assignment.assignedByTeacherId
        ) {
          continue;
        }

        const metadata = pedagogicalMetadataSchema.safeParse(
          assignment.capsuleVersion.metadata,
        );

        visible.push({
          id: assignment.id,
          capsuleVersionId: assignment.capsuleVersionId,
          status: assignment.status,
          instructions: assignment.instructions,
          dueDate: assignment.dueDate,
          assignedAt: assignment.assignedAt,
          revokedAt: assignment.revokedAt,
          startedAt: assignment.startedAt,
          revision: assignment.revision,
          capsuleVersion: {
            title: assignment.capsuleVersion.title,
            description: assignment.capsuleVersion.description,
            learningCycleStages: metadata.success
              ? metadata.data.learningCycleStages
              : [],
            resources: assignment.capsuleVersion.resources,
          },
          completions: assignment.completions,
        });
      }

      return visible;
    });
  }

  async findByIdForCurrentStudent(
    authenticatedUserId: string,
    assignmentId: string,
  ): Promise<StudentAssignmentDetailSnapshot> {
    return runStudentAssignmentTransaction(authenticatedUserId, async (transaction) => {
      await transaction.$queryRaw`
        SELECT "id"
        FROM "Student"
        WHERE "userId" = ${authenticatedUserId}
        FOR UPDATE
      `;

      const profile = await transaction.student.findFirst({
        where: { userId: authenticatedUserId },
        select: { id: true, status: true, teacherId: true, userId: true },
      });

      if (!profile || profile.status !== "ACTIVE" || profile.userId !== authenticatedUserId) {
        throw new AssignmentServiceError("FORBIDDEN", "The linked academic student profile is unavailable.");
      }

      await transaction.$queryRaw`
        SELECT "id"
        FROM "StudentCapsuleAssignment"
        WHERE "id" = ${assignmentId}
        FOR UPDATE
      `;

      const assignment = await transaction.studentCapsuleAssignment.findFirst({
        where: { id: assignmentId, studentId: profile.id },
        select: {
          id: true,
          assignedByTeacherId: true,
          status: true,
          instructions: true,
          dueDate: true,
          assignedAt: true,
          revokedAt: true,
          startedAt: true,
          revision: true,
          student: { select: { teacherId: true, status: true, userId: true } },
          capsuleVersion: {
            select: { resources: { select: { id: true } } },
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

      if (
        assignment.student.status !== "ACTIVE" ||
        assignment.student.teacherId !== assignment.assignedByTeacherId
      ) {
        throw new AssignmentServiceError("FORBIDDEN", "The assignment is no longer available.");
      }

      await transaction.$queryRaw`
        SELECT "id"
        FROM "user"
        WHERE "id" = ${assignment.assignedByTeacherId}
        FOR SHARE
      `;

      const teacher = await transaction.user.findUnique({
        where: { id: assignment.assignedByTeacherId },
        select: { role: true, banned: true, banExpires: true },
      });

      const suspended =
        Boolean(teacher?.banned) &&
        (teacher?.banExpires === null || (teacher?.banExpires !== undefined && teacher.banExpires !== null && teacher.banExpires >= new Date()));

      if (!teacher || teacher.role !== "TEACHER" || suspended) {
        throw new AssignmentServiceError("FORBIDDEN", "The assignment is currently unavailable.");
      }

      return {
        id: assignment.id,
        status: assignment.status,
        instructions: assignment.instructions,
        dueDate: assignment.dueDate,
        assignedAt: assignment.assignedAt,
        revokedAt: assignment.revokedAt,
        startedAt: assignment.startedAt,
        revision: assignment.revision,
        resources: assignment.capsuleVersion.resources,
        completions: assignment.completions,
      };
    });
  }


  async findContentForCurrentStudent(
    authenticatedUserId: string,
    assignmentId: string,
  ): Promise<import("@/modules/assignments/application/ports/student-assignment-query-repository").StudentAssignmentContentSnapshot> {
    return runStudentAssignmentTransaction(authenticatedUserId, async (transaction) => {
      await transaction.$queryRaw`
        SELECT "id"
        FROM "Student"
        WHERE "userId" = ${authenticatedUserId}
        FOR UPDATE
      `;

      const profile = await transaction.student.findFirst({
        where: { userId: authenticatedUserId },
        select: { id: true, status: true, teacherId: true, userId: true },
      });

      if (!profile || profile.status !== "ACTIVE" || profile.userId !== authenticatedUserId) {
        throw new AssignmentServiceError("FORBIDDEN", "The linked academic student profile is unavailable.");
      }

      await transaction.$queryRaw`
        SELECT "id"
        FROM "StudentCapsuleAssignment"
        WHERE "id" = ${assignmentId}
        FOR UPDATE
      `;

      const assignment = await transaction.studentCapsuleAssignment.findFirst({
        where: { id: assignmentId, studentId: profile.id },
        include: {
          student: { select: { teacherId: true, status: true, userId: true } },
          capsuleVersion: {
            select: {
              id: true,
              capsuleId: true,
              capsule: { select: { ownerType: true, ownerId: true } },
              status: true,
              versionNumber: true,
              title: true,
              description: true,
              resources: {
                select: {
                  id: true,
                  title: true,
                  description: true,
                  type: true,
                  source: true,
                  position: true,
                  text: true,
                  url: true,
                  assetId: true,
                },
                orderBy: { position: "asc" },
              },
            },
          },
        },
      });

      if (!assignment) {
        throw new AssignmentServiceError("NOT_FOUND", "The requested assignment was not found.");
      }

      if (
        assignment.student.status !== "ACTIVE" ||
        assignment.student.teacherId !== assignment.assignedByTeacherId
      ) {
        throw new AssignmentServiceError("FORBIDDEN", "The assignment is no longer available.");
      }

      await transaction.$queryRaw`
        SELECT "id"
        FROM "user"
        WHERE "id" = ${assignment.assignedByTeacherId}
        FOR SHARE
      `;

      const teacher = await transaction.user.findUnique({
        where: { id: assignment.assignedByTeacherId },
        select: { role: true, banned: true, banExpires: true },
      });

      const suspended =
        Boolean(teacher?.banned) &&
        (teacher?.banExpires === null || (teacher?.banExpires != null && teacher.banExpires >= new Date()));

      if (!teacher || teacher.role !== "TEACHER" || suspended) {
        throw new AssignmentServiceError("FORBIDDEN", "The assignment is currently unavailable.");
      }

      return {
        assignedByTeacherId: assignment.assignedByTeacherId,
        capsuleOwner: assignment.capsuleVersion.capsule,
        status: assignment.status,
        startedAt: assignment.startedAt,
        capsuleVersion: {
          id: assignment.capsuleVersion.id,
          capsuleId: assignment.capsuleVersion.capsuleId,
          status: assignment.capsuleVersion.status,
          versionNumber: assignment.capsuleVersion.versionNumber,
          title: assignment.capsuleVersion.title,
          description: assignment.capsuleVersion.description,
          resources: assignment.capsuleVersion.resources,
        },
      };
    });
  }
}
