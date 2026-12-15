import { pedagogicalMetadataSchema } from "@/lib/validations/content-metadata.schema";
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

function toTeacherAssignmentSnapshot<
  T extends { capsuleVersion: { metadata: unknown } },
>(
  assignment: T,
): T & {
  capsuleVersion: T["capsuleVersion"] & {
    learningCycleStages: ("EXPLORE" | "CONNECT" | "REFLECT" | "PRACTISE")[];
  };
} {
  const metadata = pedagogicalMetadataSchema.safeParse(
    assignment.capsuleVersion.metadata,
  );

  return {
    ...assignment,
    capsuleVersion: {
      ...assignment.capsuleVersion,
      learningCycleStages: metadata.success
        ? metadata.data.learningCycleStages
        : [],
    },
  };
}

export class PrismaTeacherAssignmentQueryRepository
  implements TeacherAssignmentQueryRepository
{
  async findForStudent(
    teacherId: string,
    studentId: string,
  ): Promise<TeacherAssignmentSnapshot[]> {
    const assignments = await prisma.studentCapsuleAssignment.findMany({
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

    return assignments.map(toTeacherAssignmentSnapshot);
  }

  async findById(
    teacherId: string,
    assignmentId: string,
  ): Promise<TeacherAssignmentSnapshot | null> {
    const assignment = await prisma.studentCapsuleAssignment.findFirst({
      where: {
        id: assignmentId,
        assignedByTeacherId: teacherId,
        student: {
          teacherId,
        },
      },
      select: assignmentSelection,
    });

    return assignment ? toTeacherAssignmentSnapshot(assignment) : null;
  }
}
