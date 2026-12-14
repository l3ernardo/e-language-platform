import { normalizeAssignmentError } from "@/modules/assignments/infrastructure/persistence/prisma-assignment-error-mapper";

import { getCurrentUserState } from "@/lib/auth-authorization";

import {
  startAssignmentSchema,
  completeResourceSchema,
} from "@/lib/validations/assignment.schema";

import {
  deriveAssignmentCompletedAt,
  deriveLearningProgress,
  getResourceCompletionPercentage,
} from "@/modules/assignments/domain/assignment-domain";

import type {
  AssignmentProgressDto,
} from "@/modules/assignments/application/dto/assignment-dto";

import {
  AssignmentServiceError,
  assignmentFailure,
  assignmentSuccess,
  type AssignmentResult,
} from "@/modules/assignments/application/assignment-errors";

import {
  runStudentAssignmentTransaction,
  type AssignmentTransaction,
} from "@/modules/assignments/infrastructure/persistence/prisma-assignment-transaction";

async function getStudentActor() {
  const state =
    await getCurrentUserState();

  if (
    state.status === "unauthenticated" ||
    state.status === "suspended" ||
    state.user.role !== "STUDENT"
  ) {
    throw new AssignmentServiceError(
      "FORBIDDEN",
      "Student access is required.",
    );
  }

  return state.user;
}

function isSuspended(
  account: {
    banned: boolean | null;
    banExpires: Date | null;
  } | null,
): boolean {
  if (!account) {
    return true;
  }

  return (
    Boolean(account.banned) &&
    (
      account.banExpires === null ||
      account.banExpires >= new Date()
    )
  );
}

async function requireProgressContext(
  transaction: AssignmentTransaction,
  authenticatedUserId: string,
  assignmentId: string,
) {
  await transaction.$queryRaw`
    SELECT "id"
    FROM "Student"
    WHERE "userId" =
      ${authenticatedUserId}
    FOR UPDATE
  `;

  const student =
    await transaction.student.findFirst({
      where: {
        userId: authenticatedUserId,
      },
      select: {
        id: true,
        status: true,
        teacherId: true,
        userId: true,
      },
    });

  if (
    !student ||
    student.status !== "ACTIVE" ||
    student.userId !== authenticatedUserId
  ) {
    throw new AssignmentServiceError(
      "FORBIDDEN",
      "The linked academic student profile is unavailable.",
    );
  }

  await transaction.$queryRaw`
    SELECT "id"
    FROM "StudentCapsuleAssignment"
    WHERE "id" =
      ${assignmentId}
    FOR UPDATE
  `;

  const assignment =
    await transaction.studentCapsuleAssignment.findFirst({
      where: {
        id: assignmentId,
        studentId: student.id,
      },
      include: {
        student: {
          select: {
            status: true,
            teacherId: true,
            userId: true,
          },
        },
        capsuleVersion: {
          select: {
            id: true,
            status: true,
            resources: {
              select: {
                id: true,
                type: true,
                source: true,
                text: true,
                url: true,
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
      },
    });

  if (!assignment) {
    throw new AssignmentServiceError(
      "NOT_FOUND",
      "The requested assignment was not found.",
    );
  }

  if (
    assignment.status !== "ACTIVE"
  ) {
    throw new AssignmentServiceError(
      "INVALID_STATUS",
      "The assignment is not active.",
    );
  }

  if (
    assignment.student.status !== "ACTIVE" ||
    assignment.student.teacherId !==
      assignment.assignedByTeacherId ||
    assignment.student.userId !==
      authenticatedUserId
  ) {
    throw new AssignmentServiceError(
      "FORBIDDEN",
      "The assignment is no longer available.",
    );
  }

  await transaction.$queryRaw`
    SELECT "id"
    FROM "user"
    WHERE "id" =
      ${assignment.assignedByTeacherId}
    FOR SHARE
  `;

  const teacher =
    await transaction.user.findUnique({
      where: {
        id:
          assignment.assignedByTeacherId,
      },
      select: {
        role: true,
        banned: true,
        banExpires: true,
      },
    });

  if (
    !teacher ||
    teacher.role !== "TEACHER" ||
    isSuspended(teacher)
  ) {
    throw new AssignmentServiceError(
      "FORBIDDEN",
      "The assignment is currently unavailable.",
    );
  }

  if (
    assignment.capsuleVersion
      .status !== "PUBLISHED"
  ) {
    throw new AssignmentServiceError(
      "RESOURCE_UNAVAILABLE",
      "The assigned capsule is unavailable.",
    );
  }

  return {
    student,
    assignment,
  };
}

function buildProgress(
  startedAt: Date | null,
  resources: readonly {
    id: string;
  }[],
  completions: readonly {
    resourceId: string;
    completedAt: Date;
  }[],
): AssignmentProgressDto {
  const requiredIds =
    resources.map(
      (resource) => resource.id,
    );
  const completedIds =
    completions.map(
      (completion) =>
        completion.resourceId,
    );
  const uniqueCompletedIds =
    [...new Set(completedIds)];
  const state =
    deriveLearningProgress(
      startedAt,
      requiredIds,
      uniqueCompletedIds,
    );

  return {
    state,
    requiredResourceCount:
      requiredIds.length,
    completedResourceCount:
      uniqueCompletedIds.length,
    completionPercentage:
      getResourceCompletionPercentage(
        requiredIds,
        uniqueCompletedIds,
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
      uniqueCompletedIds,
  };
}

function isSupportedResource(
  resource: {
    type:
      | "TEXT"
      | "DOCUMENT"
      | "IMAGE"
      | "AUDIO"
      | "EXTERNAL_VIDEO"
      | "EXTERNAL_ACTIVITY"
      | "PRESENTATION";
    source:
      | "NATIVE"
      | "FILE"
      | "EXTERNAL";
    text: string | null;
    url: string | null;
  },
): boolean {
  if (
    resource.source === "NATIVE" &&
    resource.type === "TEXT"
  ) {
    return (
      resource.text !== null &&
      resource.text.trim().length >
        0
    );
  }

  if (
    resource.source === "EXTERNAL" &&
    (
      resource.type ===
        "EXTERNAL_VIDEO" ||
      resource.type ===
        "EXTERNAL_ACTIVITY" ||
      resource.type ===
        "PRESENTATION"
    ) &&
    resource.url
  ) {
    try {
      const url =
        new URL(resource.url);
      return (
        url.protocol === "https:" &&
        url.username === "" &&
        url.password === "" &&
        url.port === ""
      );
    } catch {
      return false;
    }
  }

  return false;
}

export async function startMyAssignment(
  input: unknown,
): Promise<
  AssignmentResult<
    AssignmentProgressDto
  >
> {
  const parsed =
    startAssignmentSchema.safeParse(
      input,
    );

  if (!parsed.success) {
    return assignmentFailure(
      "INVALID_INPUT",
      "The start request is invalid.",
    );
  }

  try {
    const student =
      await getStudentActor();

    return await runStudentAssignmentTransaction(
      student.id,
      async (transaction) => {
        const context =
          await requireProgressContext(
            transaction,
            student.id,
            parsed.data.assignmentId,
          );

        const assignment =
          context.assignment;
        let startedAt =
          assignment.startedAt;

        if (startedAt === null) {
          const now = new Date();
          const updated =
            await transaction.studentCapsuleAssignment.update({
              where: {
                id: assignment.id,
              },
              data: {
                startedAt: now,
              },
              select: {
                startedAt: true,
              },
            });

          startedAt =
            updated.startedAt;
        }

        const resources =
          assignment.capsuleVersion
            .resources;
        const completions =
          assignment.completions;

        return assignmentSuccess(
          buildProgress(
            startedAt,
            resources,
            completions,
          ),
        );
      },
    );
  } catch (error) {
    return normalizeAssignmentError(error);
  }
}

export async function completeMyResource(
  input: unknown,
): Promise<
  AssignmentResult<
    AssignmentProgressDto
  >
> {
  const parsed =
    completeResourceSchema.safeParse(
      input,
    );

  if (!parsed.success) {
    return assignmentFailure(
      "INVALID_INPUT",
      "The resource completion request is invalid.",
    );
  }

  try {
    const student =
      await getStudentActor();

    return await runStudentAssignmentTransaction(
      student.id,
      async (transaction) => {
        const context =
          await requireProgressContext(
            transaction,
            student.id,
            parsed.data.assignmentId,
          );

        const assignment =
          context.assignment;

        if (
          assignment.startedAt ===
          null
        ) {
          throw new AssignmentServiceError(
            "INVALID_STATUS",
            "The assignment must be started before resource completion.",
          );
        }

        const resource =
          assignment.capsuleVersion
            .resources.find(
              (item) =>
                item.id ===
                parsed.data.resourceId,
            );

        if (!resource) {
          throw new AssignmentServiceError(
            "NOT_FOUND",
            "The requested resource was not found.",
          );
        }

        if (
          !isSupportedResource(
            resource,
          )
        ) {
          throw new AssignmentServiceError(
            "UNSUPPORTED_RESOURCE",
            "The requested resource is unavailable.",
          );
        }

        const existing =
          await transaction.studentResourceCompletion.findUnique({
            where: {
              assignmentId_resourceId: {
                assignmentId:
                  assignment.id,
                resourceId:
                  resource.id,
              },
            },
            select: {
              resourceId: true,
              completedAt: true,
            },
          });

        let completions =
          assignment.completions;

        if (!existing) {
          try {
            const created =
              await transaction.studentResourceCompletion.create({
                data: {
                  assignmentId:
                    assignment.id,
                  resourceId:
                    resource.id,
                  capsuleVersionId:
                    assignment
                      .capsuleVersionId,
                },
                select: {
                  resourceId: true,
                  completedAt: true,
                },
              });

            completions = [
              ...completions,
              created,
            ].sort(
              (left, right) =>
                left.completedAt
                  .getTime() -
                right.completedAt
                  .getTime(),
            );
          } catch (error) {
            if (
              typeof error ===
                "object" &&
              error !== null &&
              "code" in error &&
              error.code === "P2002"
            ) {
              const retained =
                await transaction.studentResourceCompletion.findUnique({
                  where: {
                    assignmentId_resourceId: {
                      assignmentId:
                        assignment.id,
                      resourceId:
                        resource.id,
                    },
                  },
                  select: {
                    resourceId: true,
                    completedAt: true,
                  },
                });

              if (retained) {
                completions =
                  completions
                    .filter(
                      (completion) =>
                        completion.resourceId !==
                        retained.resourceId,
                    )
                    .concat(retained);
              }
            } else {
              throw error;
            }
          }
        }

        return assignmentSuccess(
          buildProgress(
            assignment.startedAt,
            assignment
              .capsuleVersion
              .resources,
            completions,
          ),
        );
      },
    );
  } catch (error) {
    return normalizeAssignmentError(error);
  }
}
