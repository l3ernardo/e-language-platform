import { prisma } from "@/lib/prisma";
import type {
  TeacherAssignmentQueryRepository,
  TeacherAssignmentSnapshot,
} from "@/modules/assignments/application/ports/teacher-assignment-query-repository";

const assignmentSelection = {
  id: true,
  studentId: true,
  capsuleVersionId: true,
  status: true,
  instructions: true,
  dueDate: true,
  assignedAt: true,
  revokedAt: true,
  startedAt: true,
  revision: true,
  student: {
    select: {
      name: true,
    },
  },
  capsuleVersion: {
    select: {
      id: true,
      capsuleId: true,
      versionNumber: true,
      title: true,
      metadata: true,
      resources: {
        select: {
          id: true,
          title: true,
          position: true,
        },
        orderBy: {
          position: "asc" as const,
        },
      },
    },
  },
  completions: {
    select: {
      resourceId: true,
      completedAt: true,
    },
    orderBy: {
      completedAt: "asc" as const,
    },
  },
} as const;

export class PrismaTeacherAssignmentQueryRepository
  implements TeacherAssignmentQueryRepository
{
  async findForStudent(
    teacherId: string,
    studentId: string,
  ): Promise<TeacherAssignmentSnapshot[]> {
    return prisma.studentCapsuleAssignment.findMany({
      where: {
        assignedByTeacherId: teacherId,
        studentId,
        student: {
          teacherId,
        },
      },
      select: assignmentSelection,
      orderBy: [
        { assignedAt: "desc" },
        { id: "asc" },
      ],
    });
  }

  async findById(
    teacherId: string,
    assignmentId: string,
  ): Promise<TeacherAssignmentSnapshot | null> {
    return prisma.studentCapsuleAssignment.findFirst({
      where: {
        id: assignmentId,
        assignedByTeacherId: teacherId,
        student: {
          teacherId,
        },
      },
      select: assignmentSelection,
    });
  }
}
