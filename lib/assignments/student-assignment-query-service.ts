import { getCurrentUserState } from "@/lib/auth-authorization";

import {
  assignmentLookupSchema,
  completeResourceSchema,
} from "@/lib/validations/assignment.schema";
import { pedagogicalMetadataSchema } from "@/lib/validations/content-metadata.schema";

import {
  deriveAssignmentCompletedAt,
  deriveLearningProgress,
  getResourceCompletionPercentage,
} from "./assignment-domain";

import type {
  AssignmentProgressDto,
  AssignmentResourceDto,
} from "./assignment-dto";

import {
  AssignmentServiceError,
  assignmentFailure,
  assignmentSuccess,
  normalizeAssignmentError,
  type AssignmentResult,
} from "./assignment-errors";

import {
  runStudentAssignmentTransaction,
  type AssignmentTransaction,
} from "./assignment-transaction";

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

async function requireLinkedStudent(
  transaction: AssignmentTransaction,
  authenticatedUserId: string,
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
        name: true,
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

  return student;
}

async function requireAuthorizedAssignment(
  transaction: AssignmentTransaction,
  studentId: string,
  assignmentId: string,
) {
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
        studentId,
      },
      include: {
        student: {
          select: {
            teacherId: true,
            status: true,
            userId: true,
          },
        },
        capsuleVersion: {
          select: {
            id: true,
            capsuleId: true,
            status: true,
            versionNumber: true,
            title: true,
            description: true,
            metadata: true,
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
                allowDownload: true,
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
    assignment.student.status !== "ACTIVE" ||
    assignment.student.teacherId !==
      assignment.assignedByTeacherId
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

  const suspended =
    Boolean(teacher?.banned) &&
    (
      teacher?.banExpires === null ||
      teacher!.banExpires >= new Date()
    );

  if (
    !teacher ||
    teacher.role !== "TEACHER" ||
    suspended
  ) {
    throw new AssignmentServiceError(
      "FORBIDDEN",
      "The assignment is currently unavailable.",
    );
  }

  return assignment;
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

  const state =
    deriveLearningProgress(
      startedAt,
      requiredIds,
      completedIds,
    );

  return {
    state,
    requiredResourceCount:
      requiredIds.length,
    completedResourceCount:
      new Set(completedIds).size,
    completionPercentage:
      getResourceCompletionPercentage(
        requiredIds,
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

export async function listMyAssignments(
): Promise<
  AssignmentResult<
    {
      id: string;
      capsuleVersionId: string;
      capsuleTitle: string;
      capsuleDescription: string | null;
      learningCycleStages:
        (
          | "EXPLORE"
          | "CONNECT"
          | "REFLECT"
          | "PRACTISE"
        )[];
      resourceCount: number;
      status: "ACTIVE" | "REVOKED";
      instructions: string | null;
      dueDate: Date | null;
      assignedAt: Date;
      revokedAt: Date | null;
      startedAt: Date | null;
      revision: number;
      progress: AssignmentProgressDto;
    }[]
  >
> {
  try {
    const student =
      await getStudentActor();

    return await runStudentAssignmentTransaction(
      student.id,
      async (transaction) => {
        const profile =
          await requireLinkedStudent(
            transaction,
            student.id,
          );

        const assignments =
          await transaction.studentCapsuleAssignment.findMany({
            where: {
              studentId: profile.id,
            },
            select: {
              id: true,
              assignedByTeacherId:
                true,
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
                  resources: {
                    select: {
                      id: true,
                    },
                  },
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

        const visible = [];

        for (const assignment of
          assignments) {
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

          const suspended =
            Boolean(
              teacher?.banned,
            ) &&
            (
              teacher?.banExpires ===
                null ||
              teacher!.banExpires >=
                new Date()
            );

          if (
            !teacher ||
            teacher.role !==
              "TEACHER" ||
            suspended ||
            profile.teacherId !==
              assignment.assignedByTeacherId
          ) {
            continue;
          }

          visible.push({
            id: assignment.id,
            capsuleVersionId:
              assignment.capsuleVersionId,
            capsuleTitle:
              assignment.status ===
              "ACTIVE"
                ? assignment
                    .capsuleVersion
                    .title
                : "Revoked assignment",
            capsuleDescription:
              assignment.status ===
              "ACTIVE"
                ? assignment
                    .capsuleVersion
                    .description
                : null,
            learningCycleStages:
              assignment.status ===
              "ACTIVE"
                ? pedagogicalMetadataSchema
                    .safeParse(
                      assignment
                        .capsuleVersion
                        .metadata,
                    )
                    .success
                  ? pedagogicalMetadataSchema
                      .parse(
                        assignment
                          .capsuleVersion
                          .metadata,
                      )
                      .learningCycleStages
                  : []
                : [],
            resourceCount:
              assignment.status ===
              "ACTIVE"
                ? assignment
                    .capsuleVersion
                    .resources
                    .length
                : 0,
            status:
              assignment.status,
            instructions:
              assignment.status ===
              "ACTIVE"
                ? assignment.instructions
                : null,
            dueDate:
              assignment.dueDate,
            assignedAt:
              assignment.assignedAt,
            revokedAt:
              assignment.status ===
              "REVOKED"
                ? assignment.revokedAt
                : null,
            startedAt:
              assignment.startedAt,
            revision:
              assignment.revision,
            progress: buildProgress(
              assignment.startedAt,
              assignment
                .capsuleVersion
                .resources,
              assignment.completions,
            ),
          });
        }

        return assignmentSuccess(
          visible,
        );
      },
    );
  } catch (error) {
    return normalizeAssignmentError(error);
  }
}

export async function getMyAssignment(
  input: unknown,
): Promise<
  AssignmentResult<{
    id: string;
    status: "ACTIVE" | "REVOKED";
    instructions: string | null;
    dueDate: Date | null;
    assignedAt: Date;
    revokedAt: Date | null;
    startedAt: Date | null;
    revision: number;
    progress: AssignmentProgressDto;
  }>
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
    const student =
      await getStudentActor();

    return await runStudentAssignmentTransaction(
      student.id,
      async (transaction) => {
        const profile =
          await requireLinkedStudent(
            transaction,
            student.id,
          );
        const assignment =
          await requireAuthorizedAssignment(
            transaction,
            profile.id,
            parsed.data.assignmentId,
          );

        if (
          assignment.status === "REVOKED"
        ) {
          return assignmentSuccess({
            id: assignment.id,
            status: assignment.status,
            instructions: null,
            dueDate: assignment.dueDate,
            assignedAt:
              assignment.assignedAt,
            revokedAt:
              assignment.revokedAt,
            startedAt:
              assignment.startedAt,
            revision:
              assignment.revision,
            progress: buildProgress(
              assignment.startedAt,
              assignment.capsuleVersion.resources,
              assignment.completions,
            ),
          });
        }

        return assignmentSuccess({
          id: assignment.id,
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
          progress: buildProgress(
            assignment.startedAt,
            assignment.capsuleVersion
              .resources,
            assignment.completions,
          ),
        });
      },
    );
  } catch (error) {
    return normalizeAssignmentError(error);
  }
}

export async function getMyAssignedCapsule(
  input: unknown,
): Promise<
  AssignmentResult<{
    capsuleId: string;
    capsuleVersionId: string;
    title: string;
    description: string | null;
    versionNumber: number;
    resources: AssignmentResourceDto[];
  }>
> {
  const parsed =
    assignmentLookupSchema.safeParse(
      input,
    );

  if (!parsed.success) {
    return assignmentFailure(
      "INVALID_INPUT",
      "The capsule lookup is invalid.",
    );
  }

  try {
    const student =
      await getStudentActor();

    return await runStudentAssignmentTransaction(
      student.id,
      async (transaction) => {
        const profile =
          await requireLinkedStudent(
            transaction,
            student.id,
          );
        const assignment =
          await requireAuthorizedAssignment(
            transaction,
            profile.id,
            parsed.data.assignmentId,
          );

        if (
          assignment.status !== "ACTIVE"
        ) {
          throw new AssignmentServiceError(
            "INVALID_STATUS",
            "Revoked assignments do not expose content.",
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

        const resources:
          AssignmentResourceDto[] =
          [];

        for (const resource of
          assignment.capsuleVersion
            .resources) {
          if (
            resource.source === "FILE"
          ) {
            continue;
          }

          if (
            resource.source ===
              "NATIVE" &&
            resource.type === "TEXT"
          ) {
            if (
              resource.text &&
              resource.assetId === null
            ) {
              resources.push({
                id: resource.id,
                title: resource.title,
                description:
                  resource.description,
                type: "TEXT",
                position:
                  resource.position,
                text: resource.text,
                url: null,
              });
            }
            continue;
          }

          if (
            resource.source ===
              "EXTERNAL" &&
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
              if (
                url.protocol ===
                  "https:" &&
                url.username ===
                  "" &&
                url.password ===
                  "" &&
                url.port === ""
              ) {
                resources.push({
                  id: resource.id,
                  title: resource.title,
                  description:
                    resource.description,
                  type: resource.type,
                  position:
                    resource.position,
                  text: null,
                  url: resource.url,
                });
              }
            } catch {
              continue;
            }
          }
        }

        return assignmentSuccess({
          capsuleId:
            assignment.capsuleVersion
              .capsuleId,
          capsuleVersionId:
            assignment.capsuleVersion
              .id,
          title:
            assignment.capsuleVersion
              .title,
          description:
            assignment.capsuleVersion
              .description,
          versionNumber:
            assignment.capsuleVersion
              .versionNumber,
          resources,
        });
      },
    );
  } catch (error) {
    return normalizeAssignmentError(error);
  }
}

export async function getMyAuthorizedResource(
  input: unknown,
): Promise<
  AssignmentResult<
    AssignmentResourceDto
  >
> {
  const parsed =
    completeResourceSchema.safeParse(
      input,
    );

  if (!parsed.success) {
    return assignmentFailure(
      "INVALID_INPUT",
      "The resource lookup is invalid.",
    );
  }

  try {
    const student =
      await getStudentActor();

    return await runStudentAssignmentTransaction(
      student.id,
      async (transaction) => {
        const profile =
          await requireLinkedStudent(
            transaction,
            student.id,
          );
        const assignment =
          await requireAuthorizedAssignment(
            transaction,
            profile.id,
            parsed.data.assignmentId,
          );

        if (
          assignment.status !==
          "ACTIVE"
        ) {
          throw new AssignmentServiceError(
            "INVALID_STATUS",
            "Revoked assignments do not expose content.",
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
          resource.source === "FILE"
        ) {
          throw new AssignmentServiceError(
            "RESOURCE_UNAVAILABLE",
            "Managed file resources are unavailable.",
          );
        }

        if (
          resource.source ===
            "NATIVE" &&
          resource.type === "TEXT" &&
          resource.text
        ) {
          return assignmentSuccess({
            id: resource.id,
            title: resource.title,
            description:
              resource.description,
            type: "TEXT",
            position:
              resource.position,
            text: resource.text,
            url: null,
          });
        }

        if (
          resource.source ===
            "EXTERNAL" &&
          resource.url &&
          (
            resource.type ===
              "EXTERNAL_VIDEO" ||
            resource.type ===
              "EXTERNAL_ACTIVITY" ||
            resource.type ===
              "PRESENTATION"
          )
        ) {
          try {
            const url =
              new URL(resource.url);
            if (
              url.protocol === "https:" &&
              url.username === "" &&
              url.password === "" &&
              url.port === ""
            ) {
              return assignmentSuccess({
                id: resource.id,
                title: resource.title,
                description:
                  resource.description,
                type: resource.type,
                position:
                  resource.position,
                text: null,
                url: resource.url,
              });
            }
          } catch {
            // Fall through to unavailable.
          }
        }

        throw new AssignmentServiceError(
          "RESOURCE_UNAVAILABLE",
          "The requested resource is unavailable.",
        );
      },
    );
  } catch (error) {
    return normalizeAssignmentError(error);
  }
}

export async function getMyAssignmentProgress(
  input: unknown,
): Promise<
  AssignmentResult<
    AssignmentProgressDto
  >
> {
  const result =
    await getMyAssignment(input);

  if (!result.success) {
    return result;
  }

  return assignmentSuccess(
    result.data.progress,
  );
}

export async function listMyAssignmentHistory(
): Promise<
  AssignmentResult<
    {
      id: string;
      status: "ACTIVE" | "REVOKED";
      assignedAt: Date;
      revokedAt: Date | null;
      progress: AssignmentProgressDto;
    }[]
  >
> {
  const result =
    await listMyAssignments();

  if (!result.success) {
    return result;
  }

  return assignmentSuccess(
    result.data
      .map((assignment) => ({
        id: assignment.id,
        status: assignment.status,
        assignedAt:
          assignment.assignedAt,
        revokedAt:
          assignment.revokedAt,
        progress:
          assignment.progress,
      })),
  );
}
