import { normalizeAssignmentError } from "@/modules/assignments/infrastructure/persistence/prisma-assignment-error-mapper";

import { getCurrentUserState } from "@/lib/auth-authorization";
import { prisma } from "@/lib/prisma";

import {
  createAssignmentSchema,
  revokeAssignmentSchema,
  updateAssignmentMetadataSchema,
} from "@/lib/validations/assignment.schema";

import {
  isPublishedCapsuleAssignable,
  isSupportedAssignmentResource,
} from "@/modules/assignments/domain/assignment-policy";

import type {
  AssignmentResource,
} from "@/modules/assignments/domain/assignment-types";

import type {
  AssignableCapsuleDto,
} from "@/modules/assignments/application/dto/assignment-dto";

import {
  AssignmentServiceError,
  assignmentFailure,
  assignmentSuccess,
  type AssignmentResult,
} from "@/modules/assignments/application/assignment-errors";

import {
  runTeacherAssignmentTransaction,
} from "@/modules/assignments/infrastructure/persistence/prisma-assignment-transaction";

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

function validateResourceOrThrow(
  resource: AssignmentResource,
) {
  if (
    !isSupportedAssignmentResource(resource)
  ) {
    throw new AssignmentServiceError(
      "UNSUPPORTED_RESOURCE",
      "The latest published version contains unsupported resources.",
    );
  }
}

export async function listAssignableCapsules(): Promise<
  AssignmentResult<AssignableCapsuleDto[]>
> {
  try {
    const teacher =
      await getTeacherActor();

    const capsules =
      await prisma.learningCapsule.findMany({
        where: {
          ownerType: "TEACHER",
          ownerId: teacher.id,
        },
        select: {
          id: true,
          status: true,
          revision: true,
          versions: {
            orderBy: {
              versionNumber: "desc",
            },
            select: {
              id: true,
              versionNumber: true,
              status: true,
              title: true,
              metadata: true,
              resources: {
                select: {
                  id: true,
                  capsuleVersionId: true,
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
        },
        orderBy: [
          { updatedAt: "desc" },
          { id: "asc" },
        ],
      });

    const result =
      capsules.map<AssignableCapsuleDto>(
        (capsule) => {
          const latestPublished =
            capsule.versions.find(
              (version) =>
                version.status ===
                "PUBLISHED",
            ) ?? null;

          let rejectionReason:
            | AssignableCapsuleDto["rejectionReason"] =
            "NOT_PUBLISHED";

          if (
            capsule.status === "ARCHIVED"
          ) {
            rejectionReason = "ARCHIVED";
          } else if (
            capsule.status !== "PUBLISHED"
          ) {
            rejectionReason =
              "NOT_PUBLISHED";
          } else if (
            !latestPublished
          ) {
            rejectionReason =
              "NOT_PUBLISHED";
          } else if (
            latestPublished.resources
              .length === 0
          ) {
            rejectionReason = "EMPTY";
          } else {
            const unsupported =
              latestPublished.resources
                .some(
                  (resource) =>
                    !isSupportedAssignmentResource(
                      {
                        id: resource.id,
                        capsuleVersionId:
                          resource.capsuleVersionId,
                        type: resource.type,
                        source:
                          resource.source,
                        text: resource.text,
                        url: resource.url,
                      },
                    ),
                );

            rejectionReason =
              unsupported
                ? "UNSUPPORTED_RESOURCE"
                : "NONE";
          }

          const eligible =
            rejectionReason === "NONE";

          return {
            capsuleId: capsule.id,
            title:
              latestPublished?.title ??
              capsule.versions[0]
                ?.title ??
              "",
            capsuleVersionId:
              latestPublished?.id ??
              null,
            versionNumber:
              latestPublished
                ?.versionNumber ??
              null,
            capsuleRevision:
              capsule.revision,
            metadata:
              latestPublished?.metadata ??
              {},
            resourceCount:
              latestPublished
                ?.resources.length ??
              0,
            eligible,
            rejectionReason,
          };
        },
      );

    return assignmentSuccess(result);
  } catch (error) {
    return normalizeAssignmentError(error);
  }
}

export async function createStudentAssignment(
  input: unknown,
): Promise<
  AssignmentResult<
    { assignmentId: string }
  >
> {
  const parsed =
    createAssignmentSchema.safeParse(
      input,
    );

  if (!parsed.success) {
    return assignmentFailure(
      "INVALID_INPUT",
      "The assignment request is invalid.",
    );
  }

  try {
    const teacher =
      await getTeacherActor();

    const assignment =
      await runTeacherAssignmentTransaction(
        teacher.id,
        async (transaction) => {
          const lockedStudents =
            await transaction.$queryRaw<
              { id: string }[]
            >`
              SELECT "id"
              FROM "Student"
              WHERE "id" =
                ${parsed.data.studentId}
              FOR UPDATE
            `;

          if (
            lockedStudents.length !== 1
          ) {
            throw new AssignmentServiceError(
              "NOT_FOUND",
              "The requested student was not found.",
            );
          }

          const student =
            await transaction.student.findFirst({
              where: {
                id: parsed.data.studentId,
              },
              select: {
                id: true,
                teacherId: true,
                status: true,
              },
            });

          if (
            !student ||
            student.teacherId !==
              teacher.id
          ) {
            throw new AssignmentServiceError(
              "FORBIDDEN",
              "The student is not available to this teacher.",
            );
          }

          if (
            student.status !== "ACTIVE"
          ) {
            throw new AssignmentServiceError(
              "NOT_ASSIGNABLE",
              "Assignments require an active academic student.",
            );
          }

          await transaction.$queryRaw`
            SELECT "id"
            FROM "LearningCapsule"
            WHERE "id" =
              ${parsed.data.capsuleId}
            FOR UPDATE
          `;

          const capsule =
            await transaction.learningCapsule.findFirst({
              where: {
                id: parsed.data.capsuleId,
                ownerType: "TEACHER",
                ownerId: teacher.id,
              },
              select: {
                id: true,
                status: true,
                revision: true,
                ownerType: true,
                ownerId: true,
                versions: {
                  where: {
                    status: "PUBLISHED",
                  },
                  orderBy: {
                    versionNumber:
                      "desc",
                  },
                  select: {
                    id: true,
                    capsuleId: true,
                    versionNumber:
                      true,
                    status: true,
                    resources: {
                      select: {
                        id: true,
                        capsuleVersionId:
                          true,
                        type: true,
                        source: true,
                        text: true,
                        url: true,
                      },
                      orderBy: {
                        position: "asc",
                      },
                    },
                  },
                },
              },
            });

          if (!capsule) {
            throw new AssignmentServiceError(
              "NOT_FOUND",
              "The requested capsule was not found.",
            );
          }

          if (
            capsule.status === "ARCHIVED"
          ) {
            throw new AssignmentServiceError(
              "NOT_ASSIGNABLE",
              "Archived capsules cannot receive assignments.",
            );
          }

          const latestVersion =
            capsule.versions[0] ??
            null;

          if (!latestVersion) {
            throw new AssignmentServiceError(
              "NOT_ASSIGNABLE",
              "The capsule has no published version.",
            );
          }

          if (
            parsed.data.confirmedVersionId !==
              latestVersion.id ||
            parsed.data
              .expectedCapsuleRevision !==
              capsule.revision
          ) {
            throw new AssignmentServiceError(
              "STALE_VERSION",
              "The capsule changed. Refresh the published version.",
            );
          }

          if (
            latestVersion.resources
              .length === 0
          ) {
            throw new AssignmentServiceError(
              "NOT_ASSIGNABLE",
              "Empty published capsules cannot be assigned.",
            );
          }

          for (const resource of
            latestVersion.resources) {
            validateResourceOrThrow({
              id: resource.id,
              capsuleVersionId:
                resource.capsuleVersionId,
              type: resource.type,
              source: resource.source,
              text: resource.text,
              url: resource.url,
            });
          }

          const eligibility =
            isPublishedCapsuleAssignable({
              capsuleId: capsule.id,
              capsuleOwnerType:
                capsule.ownerType,
              capsuleOwnerId:
                capsule.ownerId,
              capsuleStatus:
                capsule.status,
              teacherId: teacher.id,
              confirmedVersionId:
                parsed.data
                  .confirmedVersionId,
              expectedCapsuleRevision:
                parsed.data
                  .expectedCapsuleRevision,
              capsuleRevision:
                capsule.revision,
              latestPublishedVersionId:
                latestVersion.id,
              latestPublishedVersionStatus:
                latestVersion.status,
              resources:
                latestVersion.resources.map(
                  (resource) => ({
                    id: resource.id,
                    capsuleVersionId:
                      resource.capsuleVersionId,
                    type: resource.type,
                    source: resource.source,
                    text: resource.text,
                    url: resource.url,
                  }),
                ),
            });

          if (!eligibility) {
            throw new AssignmentServiceError(
              "NOT_ASSIGNABLE",
              "The capsule is not eligible for assignment.",
            );
          }

          try {
            return await transaction.studentCapsuleAssignment.create({
              data: {
                studentId:
                  parsed.data.studentId,
                assignedByTeacherId:
                  teacher.id,
                capsuleVersionId:
                  latestVersion.id,
                instructions:
                  parsed.data.instructions ??
                  null,
                dueDate:
                  parsed.data.dueDate ??
                  null,
              },
              select: {
                id: true,
              },
            });
          } catch (error) {
            if (
              typeof error === "object" &&
              error !== null &&
              "code" in error &&
              error.code === "P2002"
            ) {
              throw new AssignmentServiceError(
                "DUPLICATE_ASSIGNMENT",
                "This student already has an active assignment for the selected version.",
              );
            }
            throw error;
          }
        },
      );

    return assignmentSuccess({
      assignmentId: assignment.id,
    });
  } catch (error) {
    return normalizeAssignmentError(error);
  }
}

export async function updateAssignment(
  input: unknown,
): Promise<
  AssignmentResult<{ assignmentId: string; revision: number }>
> {
  const parsed =
    updateAssignmentMetadataSchema.safeParse(
      input,
    );

  if (!parsed.success) {
    return assignmentFailure(
      "INVALID_INPUT",
      "The assignment update is invalid.",
    );
  }

  try {
    const teacher =
      await getTeacherActor();

    const result =
      await runTeacherAssignmentTransaction(
        teacher.id,
        async (transaction) => {
          await transaction.$queryRaw`
            SELECT "id"
            FROM "StudentCapsuleAssignment"
            WHERE "id" =
              ${parsed.data.assignmentId}
            FOR UPDATE
          `;

          const assignment =
            await transaction.studentCapsuleAssignment.findFirst({
              where: {
                id: parsed.data.assignmentId,
                assignedByTeacherId:
                  teacher.id,
              },
              include: {
                student: {
                  select: {
                    teacherId: true,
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
            assignment.student
              .teacherId !== teacher.id
          ) {
            throw new AssignmentServiceError(
              "FORBIDDEN",
              "The assignment is no longer in this teacher's scope.",
            );
          }

          if (
            assignment.status === "REVOKED"
          ) {
            throw new AssignmentServiceError(
              "INVALID_STATUS",
              "Revoked assignments cannot be updated.",
            );
          }

          if (
            assignment.revision !==
            parsed.data.revision
          ) {
            throw new AssignmentServiceError(
              "CONFLICT",
              "The assignment changed. Refresh and try again.",
            );
          }

          const data: {
            instructions?: string | null;
            dueDate?: Date | null;
          } = {};

          if (
            parsed.data.instructions !==
            undefined
          ) {
            data.instructions =
              parsed.data.instructions;
          }

          if (
            parsed.data.dueDate !==
            undefined
          ) {
            data.dueDate =
              parsed.data.dueDate;
          }

          const updated =
            await transaction.studentCapsuleAssignment.update({
              where: {
                id: assignment.id,
              },
              data: {
                ...data,
                revision:
                  assignment.revision +
                  1,
              },
              select: {
                id: true,
                revision: true,
              },
            });

          return updated;
        },
      );

    return assignmentSuccess({
      assignmentId: result.id,
      revision: result.revision,
    });
  } catch (error) {
    return normalizeAssignmentError(error);
  }
}

export async function revokeAssignment(
  input: unknown,
): Promise<
  AssignmentResult<
    { assignmentId: string; revokedAt: Date }
  >
> {
  const parsed =
    revokeAssignmentSchema.safeParse(
      input,
    );

  if (!parsed.success) {
    return assignmentFailure(
      "INVALID_INPUT",
      "The revoke request is invalid.",
    );
  }

  try {
    const teacher =
      await getTeacherActor();

    const result =
      await runTeacherAssignmentTransaction(
        teacher.id,
        async (transaction) => {
          await transaction.$queryRaw`
            SELECT "id"
            FROM "StudentCapsuleAssignment"
            WHERE "id" =
              ${parsed.data.assignmentId}
            FOR UPDATE
          `;

          const assignment =
            await transaction.studentCapsuleAssignment.findFirst({
              where: {
                id: parsed.data.assignmentId,
              },
              include: {
                student: {
                  select: {
                    teacherId: true,
                  },
                },
              },
            });

          if (
            !assignment ||
            assignment.assignedByTeacherId !==
              teacher.id ||
            assignment.student.teacherId !==
              teacher.id
          ) {
            throw new AssignmentServiceError(
              "NOT_FOUND",
              "The requested assignment was not found.",
            );
          }

          if (
            assignment.status === "REVOKED"
          ) {
            if (
              !assignment.revokedAt
            ) {
              throw new AssignmentServiceError(
                "INVALID_STATUS",
                "The revoked assignment has inconsistent timestamps.",
              );
            }

            return {
              id: assignment.id,
              revokedAt:
                assignment.revokedAt,
            };
          }

          if (
            assignment.revision !==
            parsed.data.revision
          ) {
            throw new AssignmentServiceError(
              "CONFLICT",
              "The assignment changed. Refresh and try again.",
            );
          }

          const revokedAt =
            new Date();

          const updated =
            await transaction.studentCapsuleAssignment.update({
              where: {
                id: assignment.id,
              },
              data: {
                status: "REVOKED",
                revokedAt,
                revision:
                  assignment.revision +
                  1,
              },
              select: {
                id: true,
                revokedAt: true,
              },
            });

          return {
            id: updated.id,
            revokedAt:
              updated.revokedAt!,
          };
        },
      );

    return assignmentSuccess({
      assignmentId: result.id,
      revokedAt: result.revokedAt,
    });
  } catch (error) {
    return normalizeAssignmentError(error);
  }
}
