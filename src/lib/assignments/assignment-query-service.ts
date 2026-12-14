import { normalizeAssignmentError } from "@/modules/assignments/infrastructure/persistence/prisma-assignment-error-mapper";

import { getCurrentUserState } from "@/lib/auth-authorization";
import { prisma } from "@/lib/prisma";

import {
  pedagogicalMetadataSchema,
} from "@/lib/validations/content-metadata.schema";

import {
  assignmentLookupSchema,
  studentAssignmentListingSchema,
} from "@/lib/validations/assignment.schema";

import {
  deriveAssignmentCompletedAt,
  deriveLearningProgress,
  getResourceCompletionPercentage,
} from "@/modules/assignments/domain/assignment-domain";

import type {
  AssignmentProgressDto,
  TeacherAssignmentDto,
} from "@/modules/assignments/application/dto/assignment-dto";

import {
  AssignmentServiceError,
  assignmentFailure,
  assignmentSuccess,
  type AssignmentResult,
} from "@/modules/assignments/application/assignment-errors";

async function getTeacherActor() {
  const state =
    await getCurrentUserState();

  if (
    state.status === "unauthenticated" ||
    state.status === "suspended" ||
    state.user.role !== "TEACHER"
  ) {
    throw new AssignmentServiceError(
      "FORBIDDEN",
      "Teacher access is required.",
    );
  }

  return state.user;
}

function buildProgress(
  startedAt: Date | null,
  requiredResourceIds: readonly string[],
  completions: readonly {
    resourceId: string;
    completedAt: Date;
  }[],
): AssignmentProgressDto {
  const completedIds =
    completions.map(
      (completion) =>
        completion.resourceId,
    );

  const state =
    deriveLearningProgress(
      startedAt,
      requiredResourceIds,
      completedIds,
    );

  return {
    state,
    requiredResourceCount:
      requiredResourceIds.length,
    completedResourceCount:
      new Set(completedIds).size,
    completionPercentage:
      getResourceCompletionPercentage(
        requiredResourceIds,
        completedIds,
      ),
    startedAt,
    completedAt:
      deriveAssignmentCompletedAt(
        state,
        completions.map(
          (completion) =>
            completion.completedAt,
        ),
      ),
    completedResourceIds:
      [...new Set(completedIds)],
  };
}

async function projectTeacherAssignment(
  assignment: {
    id: string;
    studentId: string;
    capsuleVersionId: string;
    status: "ACTIVE" | "REVOKED";
    instructions: string | null;
    dueDate: Date | null;
    assignedAt: Date;
    revokedAt: Date | null;
    startedAt: Date | null;
    revision: number;
    student: {
      name: string;
    };
    capsuleVersion: {
      id: string;
      capsuleId: string;
      versionNumber: number;
      title: string;
      metadata: unknown;
      resources: {
        id: string;
        title: string;
        position: number;
      }[];
    };
    completions: {
      resourceId: string;
      completedAt: Date;
    }[];
  },
): Promise<TeacherAssignmentDto> {
  const requiredIds =
    assignment.capsuleVersion.resources
      .map(
        (resource) => resource.id,
      );
  const completedAtByResource =
    new Map(
      assignment.completions.map(
        (completion) => [
          completion.resourceId,
          completion.completedAt,
        ],
      ),
    );

  return {
    id: assignment.id,
    studentId: assignment.studentId,
    studentName:
      assignment.student.name,
    capsuleId:
      assignment.capsuleVersion
        .capsuleId,
    capsuleVersionId:
      assignment.capsuleVersionId,
    capsuleVersionNumber:
      assignment.capsuleVersion
        .versionNumber,
    capsuleTitle:
      assignment.capsuleVersion
        .title,
    status: assignment.status,
    instructions:
      assignment.instructions,
    dueDate: assignment.dueDate,
    assignedAt:
      assignment.assignedAt,
    revokedAt:
      assignment.revokedAt,
    startedAt:
      assignment.startedAt,
    revision:
      assignment.revision,
    learningCycleStages:
      pedagogicalMetadataSchema
        .safeParse(
          assignment
            .capsuleVersion
            .metadata,
        )
        .success
        ? pedagogicalMetadataSchema.parse(
            assignment
              .capsuleVersion
              .metadata,
          ).learningCycleStages
        : [],
    progress: buildProgress(
      assignment.startedAt,
      requiredIds,
      assignment.completions,
    ),
    resourceProgress:
      assignment.capsuleVersion.resources.map(
        (resource) => ({
          id: resource.id,
          title: resource.title,
          position: resource.position,
          completedAt:
            completedAtByResource.get(
              resource.id,
            ) ?? null,
        }),
      ),
  };
}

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
          position: "asc",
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
      completedAt: "asc",
    },
  },
} as const;

export async function listStudentAssignments(
  input: unknown,
): Promise<
  AssignmentResult<
    TeacherAssignmentDto[]
  >
> {
  const parsed =
    studentAssignmentListingSchema.safeParse(
      input,
    );

  if (!parsed.success) {
    return assignmentFailure(
      "INVALID_INPUT",
      "The assignment listing request is invalid.",
    );
  }

  try {
    const teacher =
      await getTeacherActor();

    const assignments =
      await prisma.studentCapsuleAssignment.findMany({
        where: {
          assignedByTeacherId:
            teacher.id,
          studentId:
            parsed.data.studentId,
          student: {
            teacherId: teacher.id,
          },
        },
        select:
          assignmentSelection,
        orderBy: [
          { assignedAt: "desc" },
          { id: "asc" },
        ],
      });

    const projected =
      await Promise.all(
        assignments.map(
          projectTeacherAssignment,
        ),
      );

    projected.sort((left, right) =>
      left.status === right.status
        ? right.assignedAt.getTime() -
          left.assignedAt.getTime()
        : left.status === "ACTIVE"
          ? -1
          : 1,
    );

    return assignmentSuccess(
      projected,
    );
  } catch (error) {
    return normalizeAssignmentError(error);
  }
}

export async function getTeacherAssignment(
  input: unknown,
): Promise<
  AssignmentResult<
    TeacherAssignmentDto
  >
> {
  const parsed =
    assignmentLookupSchema.safeParse(
      input,
    );

  if (!parsed.success) {
    return assignmentFailure(
      "INVALID_INPUT",
      "The assignment lookup is invalid.",
    );
  }

  try {
    const teacher =
      await getTeacherActor();

    const assignment =
      await prisma.studentCapsuleAssignment.findFirst({
        where: {
          id: parsed.data.assignmentId,
          assignedByTeacherId:
            teacher.id,
          student: {
            teacherId: teacher.id,
          },
        },
        select:
          assignmentSelection,
      });

    if (!assignment) {
      return assignmentFailure(
        "NOT_FOUND",
        "The requested assignment was not found.",
      );
    }

    return assignmentSuccess(
      await projectTeacherAssignment(
        assignment,
      ),
    );
  } catch (error) {
    return normalizeAssignmentError(error);
  }
}

export async function getStudentProgress(
  input: unknown,
): Promise<
  AssignmentResult<
    AssignmentProgressDto
  >
> {
  const result =
    await getTeacherAssignment(input);

  if (!result.success) {
    return result;
  }

  return assignmentSuccess(
    result.data.progress,
  );
}
