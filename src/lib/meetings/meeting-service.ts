import type { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireTeacher } from "@/lib/students/require-teacher";
import {
  configureLessonMeetingSchema,
  removeLessonMeetingSchema,
} from "@/lib/validations/meeting.schema";

type Transaction = Prisma.TransactionClient;

type MeetingFailureReason =
  | "INVALID_INPUT"
  | "FORBIDDEN"
  | "LESSON_NOT_FOUND"
  | "INVALID_LESSON_STATUS"
  | "CONFLICT"
  | "MEETING_NOT_FOUND";

type MeetingFailure = {
  success: false;
  reason: MeetingFailureReason;
};

type MeetingResult =
  | {
      success: true;
      meeting: {
        lessonId: string;
        provider: "GOOGLE_MEET";
        meetingUrl: string;
        revision: number;
      };
    }
  | MeetingFailure;

type LockedUser = {
  id: string;
  role: string;
  banned: boolean | null;
  banExpires: Date | null;
};

type LockedLesson = {
  id: string;
  teacherId: string;
  status: string;
};

function isSuspended(user: {
  banned: boolean | null;
  banExpires: Date | null;
}): boolean {
  return (
    Boolean(user.banned) &&
    (!user.banExpires || user.banExpires >= new Date())
  );
}

async function lockTeacher(
  transaction: Transaction,
  teacherId: string,
): Promise<boolean> {
  const users = await transaction.$queryRaw<LockedUser[]>`
    SELECT "id", "role", "banned", "banExpires"
    FROM "user"
    WHERE "id" = ${teacherId}
    FOR UPDATE
  `;

  const teacher = users[0];

  return Boolean(
    teacher &&
      teacher.role === "TEACHER" &&
      !isSuspended(teacher),
  );
}

async function lockLesson(
  transaction: Transaction,
  lessonId: string,
  teacherId: string,
): Promise<LockedLesson | null> {
  const lessons = await transaction.$queryRaw<LockedLesson[]>`
    SELECT "id", "teacherId", "status"
    FROM "Lesson"
    WHERE "id" = ${lessonId}
      AND "teacherId" = ${teacherId}
    FOR UPDATE
  `;

  return lessons[0] ?? null;
}

function isPrismaError(
  error: unknown,
  code: string,
): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === code
  );
}

function isConcurrencyError(error: unknown): boolean {
  return (
    isPrismaError(error, "P2002") ||
    isPrismaError(error, "P2034")
  );
}

export async function configureLessonMeeting(
  input: unknown,
): Promise<MeetingResult> {
  const teacher = await requireTeacher();
  const parsed = configureLessonMeetingSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      reason: "INVALID_INPUT",
    };
  }

  const { lessonId, meetingUrl, revision } = parsed.data;

  try {
    return await prisma.$transaction(
      async (transaction) => {
        // Keep the same lock order as booking-service:
        // teacher account first, then lesson.
        const teacherIsActive = await lockTeacher(
          transaction,
          teacher.id,
        );

        if (!teacherIsActive) {
          return {
            success: false,
            reason: "FORBIDDEN",
          };
        }

        const lesson = await lockLesson(
          transaction,
          lessonId,
          teacher.id,
        );

        if (!lesson) {
          return {
            success: false,
            reason: "LESSON_NOT_FOUND",
          };
        }

        if (
          lesson.status === "CANCELLED" ||
          lesson.status === "COMPLETED"
        ) {
          return {
            success: false,
            reason: "INVALID_LESSON_STATUS",
          };
        }

        const existingMeeting =
          await transaction.lessonMeeting.findUnique({
            where: { lessonId },
            select: {
              id: true,
              revision: true,
            },
          });

        if (existingMeeting) {
          if (existingMeeting.revision !== revision) {
            return {
              success: false,
              reason: "CONFLICT",
            };
          }

          const updated =
            await transaction.lessonMeeting.updateMany({
              where: {
                id: existingMeeting.id,
                revision,
              },
              data: {
                meetingUrl,
                revision: {
                  increment: 1,
                },
              },
            });

          if (updated.count !== 1) {
            return {
              success: false,
              reason: "CONFLICT",
            };
          }
        } else {
          if (revision !== 0) {
            return {
              success: false,
              reason: "CONFLICT",
            };
          }

          await transaction.lessonMeeting.create({
            data: {
              lessonId,
              meetingUrl,
            },
          });
        }

        const meeting =
          await transaction.lessonMeeting.findUniqueOrThrow({
            where: { lessonId },
            select: {
              lessonId: true,
              provider: true,
              meetingUrl: true,
              revision: true,
            },
          });

        return {
          success: true,
          meeting,
        };
      },
      {
        isolationLevel: "Serializable",
      },
    );
  } catch (error) {
    if (isConcurrencyError(error)) {
      return {
        success: false,
        reason: "CONFLICT",
      };
    }

    throw error;
  }
}

export async function removeLessonMeeting(
  input: unknown,
): Promise<
  | { success: true }
  | MeetingFailure
> {
  const teacher = await requireTeacher();
  const parsed = removeLessonMeetingSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      reason: "INVALID_INPUT",
    };
  }

  const { lessonId, revision } = parsed.data;

  try {
    return await prisma.$transaction(
      async (transaction) => {
        // Match the booking-service lock order.
        const teacherIsActive = await lockTeacher(
          transaction,
          teacher.id,
        );

        if (!teacherIsActive) {
          return {
            success: false,
            reason: "FORBIDDEN",
          };
        }

        const lesson = await lockLesson(
          transaction,
          lessonId,
          teacher.id,
        );

        if (!lesson) {
          return {
            success: false,
            reason: "LESSON_NOT_FOUND",
          };
        }

        const existingMeeting =
          await transaction.lessonMeeting.findUnique({
            where: { lessonId },
            select: {
              id: true,
              revision: true,
            },
          });

        if (!existingMeeting) {
          return {
            success: false,
            reason: "MEETING_NOT_FOUND",
          };
        }

        if (existingMeeting.revision !== revision) {
          return {
            success: false,
            reason: "CONFLICT",
          };
        }

        const deleted =
          await transaction.lessonMeeting.deleteMany({
            where: {
              id: existingMeeting.id,
              revision,
            },
          });

        if (deleted.count !== 1) {
          return {
            success: false,
            reason: "CONFLICT",
          };
        }

        return {
          success: true,
        };
      },
      {
        isolationLevel: "Serializable",
      },
    );
  } catch (error) {
    if (isConcurrencyError(error)) {
      return {
        success: false,
        reason: "CONFLICT",
      };
    }

    throw error;
  }
}