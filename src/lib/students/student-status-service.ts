import { prisma } from "@/lib/prisma";

import {
  createStudentSchema,
} from "@/lib/validations/student.schema";

import {
  studentStatusTransitionSchema,
} from "@/lib/validations/student-status.schema";

import { requireTeacher } from "./require-teacher";

import {
  canTransitionStatus,
} from "./student-status-domain";

type StatusErrorCode =
  | "INVALID_INPUT"
  | "NOT_FOUND"
  | "CONFLICT"
  | "ACTIVATION_REQUIREMENTS"
  | "PERSISTENCE_ERROR";

type StatusFailure = {
  success: false;
  code: StatusErrorCode;
  message: string;
};

function failure(
  code: StatusErrorCode,
  message: string,
): StatusFailure {
  return {
    success: false,
    code,
    message,
  };
}

class StatusTransitionError extends Error {
  constructor(
    public readonly code: StatusErrorCode,
    message: string,
  ) {
    super(message);

    this.name = "StatusTransitionError";
  }
}

export async function changeStudentAcademicStatus(
  studentId: string,
  input: unknown,
) {
  const teacher = await requireTeacher();

  const parsed =
    studentStatusTransitionSchema.safeParse(input);

  if (!parsed.success) {
    return failure(
      "INVALID_INPUT",
      parsed.error.issues[0]?.message ??
        "Invalid academic status change.",
    );
  }

  if (
    typeof studentId !== "string" ||
    !studentId.trim()
  ) {
    return failure(
      "INVALID_INPUT",
      "Invalid student identifier.",
    );
  }

  const data = parsed.data;

  try {
    return await prisma.$transaction(
      async (transaction) => {
        const student =
          await transaction.student.findFirst({
            where: {
              id: studentId,
              teacherId: teacher.id,
            },
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              status: true,
              updatedAt: true,
            },
          });

        if (!student) {
          throw new StatusTransitionError(
            "NOT_FOUND",
            "Student not found.",
          );
        }

        const expectedUpdatedAt = new Date(
          data.expectedUpdatedAt,
        );

        if (
          student.status !== data.expectedStatus ||
          student.updatedAt.getTime() !==
            expectedUpdatedAt.getTime()
        ) {
          throw new StatusTransitionError(
            "CONFLICT",
            "The student record has changed. Refresh the profile and try again.",
          );
        }

        if (
          !canTransitionStatus(
            student.status,
            data.status,
          )
        ) {
          throw new StatusTransitionError(
            "INVALID_INPUT",
            "The student already has this academic status.",
          );
        }

        if (data.status === "ACTIVE") {
          const registration =
            createStudentSchema.safeParse({
              name: student.name,
              email: student.email ?? "",
              phone: student.phone ?? "",
            });

          if (!registration.success) {
            throw new StatusTransitionError(
              "ACTIVATION_REQUIREMENTS",
              "Complete the required student registration information before activation.",
            );
          }
        }

        const changedAt = new Date();

        const expectedReturnDate =
          data.expectedReturnDate
            ? new Date(
                `${data.expectedReturnDate}T00:00:00.000Z`,
              )
            : null;

        const currentReason =
          data.status === "ACTIVE"
            ? null
            : data.reason ?? null;

        const updated =
          await transaction.student.updateMany({
            where: {
              id: student.id,
              teacherId: teacher.id,
              status: student.status,
              updatedAt: student.updatedAt,
            },

            data: {
              status: data.status,
              statusReason: currentReason,
              statusChangedAt: changedAt,
              expectedReturnDate,
            },
          });

        if (updated.count !== 1) {
          throw new StatusTransitionError(
            "CONFLICT",
            "The student record has changed. Refresh the profile and try again.",
          );
        }

        const history =
          await transaction.studentStatusHistory.create({
            data: {
              studentId: student.id,
              changedById: teacher.id,

              previousStatus: student.status,
              newStatus: data.status,

              reason: data.reason ?? null,

              observation:
                data.observation || null,

              expectedReturnDate,
              changedAt,
            },

            select: {
              id: true,
              previousStatus: true,
              newStatus: true,
              reason: true,
              changedAt: true,
            },
          });

        return {
          success: true as const,
          message:
            "Academic status updated successfully.",
          history,
        };
      },
    );
  } catch (error) {
    if (error instanceof StatusTransitionError) {
      return failure(
        error.code,
        error.message,
      );
    }

    console.error(
      "[Student Status] Status transition failed.",
    );

    return failure(
      "PERSISTENCE_ERROR",
      "Unable to update academic status.",
    );
  }
}

export async function getStudentStatusHistory(
  studentId: string,
) {
  const teacher = await requireTeacher();

  return prisma.studentStatusHistory.findMany({
    where: {
      studentId,

      student: {
        teacherId: teacher.id,
      },
    },

    select: {
      id: true,
      previousStatus: true,
      newStatus: true,
      reason: true,
      observation: true,
      expectedReturnDate: true,
      changedAt: true,

      changedBy: {
        select: {
          id: true,
          name: true,
        },
      },
    },

    orderBy: [
      {
        changedAt: "desc",
      },
      {
        id: "desc",
      },
    ],
  });
}

export type StudentStatusHistoryEntry =
  Awaited<
    ReturnType<typeof getStudentStatusHistory>
  >[number];