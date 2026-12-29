
import { z } from "zod";
import { getAbsenceReviewStatus } from "@/lib/booking/absence-review-policy";
import type { LessonAttendanceStatus, LessonClassAccountingStatus } from "@/generated/prisma/enums";
import { STUDENT_CANCELLATION_NOTICE_MS } from "@/lib/booking/booking-policy";

import { prisma } from "@/lib/prisma";

import {
  requireStudentWorkspaceAccess,
} from "@/lib/students/student-workspace";

const lessonIdSchema = z.string().uuid();

export type StudentAbsenceReviewOutcome = {
  attendanceStatus: "MISSED" | "EXCUSED_ABSENCE";
  classAccountingStatus: "USED" | "NOT_USED";
  studentMessage: string | null;
};

function getCurrentAbsenceOutcome(booking: {
  absenceNotifiedAt: Date | null;
  absenceReviewVersion: number;
  attendanceStatus: LessonAttendanceStatus;
  classAccountingStatus: LessonClassAccountingStatus;
  absenceReviews: Array<{
    revision: number;
    attendanceStatus: LessonAttendanceStatus;
    classAccountingStatus: LessonClassAccountingStatus;
    studentMessage: string | null;
  }>;
}): StudentAbsenceReviewOutcome | null {
  if (!booking.absenceNotifiedAt || booking.absenceReviewVersion <= 0) return null;
  const current = booking.absenceReviews[0];
  // A missing or mismatched snapshot must not produce a fabricated outcome.
  if (!current || current.revision !== booking.absenceReviewVersion ||
      current.attendanceStatus !== booking.attendanceStatus ||
      current.classAccountingStatus !== booking.classAccountingStatus ||
      (current.attendanceStatus !== "MISSED" && current.attendanceStatus !== "EXCUSED_ABSENCE") ||
      (current.classAccountingStatus !== "USED" && current.classAccountingStatus !== "NOT_USED")) return null;
  return {
    attendanceStatus: current.attendanceStatus,
    classAccountingStatus: current.classAccountingStatus,
    studentMessage: current.studentMessage,
  };
}

const studentLessonSelect = {
  id: true,
  title: true,
  kind: true,
  status: true,
  capacity: true,
  startsAt: true,
  endsAt: true,
  timeZone: true,
  teacher: { select: { name: true, image: true } },
} as const;

/**
 * Returns published future lessons belonging
 * to the student's assigned teacher.
 *
 * Existing bookings are excluded.
 * Pending requests do not reserve capacity.
 */
export async function getAvailableStudentLessons() {
  const { student } =
    await requireStudentWorkspaceAccess();

  if (!student.teacherId) {
    return [];
  }

  const lessons = await prisma.lesson.findMany({
    where: {
      teacherId: student.teacherId,
      kind: "INDIVIDUAL",
      status: "PUBLISHED",
      startsAt: {
        gt: new Date(),
      },
      bookings: {
        none: {
          studentId: student.id,
        },
      },
    },

    select: {
      ...studentLessonSelect,

      _count: {
        select: {
          bookings: {
            where: {
              status: "CONFIRMED",
            },
          },
        },
      },
    },

    orderBy: {
      startsAt: "asc",
    },

    take: 100,
  });

  return lessons
    .filter(
      (lesson) =>
        lesson._count.bookings < lesson.capacity,
    )
    .map((lesson) => ({
      id: lesson.id,
      title: lesson.title,
      kind: lesson.kind,
      status: lesson.status,

      startsAt: lesson.startsAt.toISOString(),
      endsAt: lesson.endsAt.toISOString(),

      timeZone: lesson.timeZone,

      remainingCapacity: Math.max(
        0,
        lesson.capacity - lesson._count.bookings,
      ),
    }));
}

/**
 * Returns bookings belonging exclusively
 * to the authenticated student's profile.
 */
export async function getStudentLessonBookings() {
  const { student } =
    await requireStudentWorkspaceAccess();

  const bookings =
    await prisma.lessonBooking.findMany({
      where: {
        studentId: student.id,
      },

      select: {
        id: true,
        status: true,
        attendanceStatus: true,
        absenceNotifiedAt: true,
        absenceReviewVersion: true,
        requestedAt: true,
        confirmedAt: true,
        declinedAt: true,
        cancelledAt: true,
        expiredAt: true,

        lesson: {
          select: { ...studentLessonSelect, teacherId: true },
        },
      },

      orderBy: {
        lesson: {
          startsAt: "asc",
        },
      },
    });

  return bookings.map((booking) => ({
    id: booking.id,
    status: booking.status,
    attendanceStatus: booking.attendanceStatus,
    absenceReviewStatus: getAbsenceReviewStatus({ ...booking, assignedToLessonTeacher: booking.lesson.teacherId === student.teacherId }),

    requestedAt:
      booking.requestedAt?.toISOString() ?? null,

    confirmedAt:
      booking.confirmedAt?.toISOString() ?? null,

    declinedAt:
      booking.declinedAt?.toISOString() ?? null,

    cancelledAt:
      booking.cancelledAt?.toISOString() ?? null,

    expiredAt: booking.expiredAt?.toISOString() ?? null,

    lesson: {
      id: booking.lesson.id,
      title: booking.lesson.title,
      kind: booking.lesson.kind,
      status: booking.lesson.status,

      startsAt:
        booking.lesson.startsAt.toISOString(),

      endsAt:
        booking.lesson.endsAt.toISOString(),

      timeZone: booking.lesson.timeZone,
    },
  }));
}

/**
 * Returns a lesson only when:
 *
 * - The student has an existing booking; or
 * - The lesson is published, future and belongs
 *   to the student's assigned teacher.
 *
 * Other participants' information is never exposed.
 */
export async function getStudentLessonDetails(
  input: unknown,
) {
  const { student } =
    await requireStudentWorkspaceAccess();

  const parsed = lessonIdSchema.safeParse(input);

  if (!parsed.success) {
    return null;
  }

  const now = new Date();

  const lesson = await prisma.lesson.findFirst({
    where: {
      id: parsed.data,

      OR: [
        {
          bookings: {
            some: {
              studentId: student.id,
            },
          },
        },

        ...(student.teacherId
          ? [
              {
                teacherId: student.teacherId,
                status: "PUBLISHED" as const,
                startsAt: {
                  gt: now,
                },
              },
            ]
          : []),
      ],
    },

    select: {
      ...studentLessonSelect,
      teacherId: true,

      bookings: {
        where: {
          studentId: student.id,
        },

        select: {
          id: true,
          status: true,
          requestedAt: true,
          confirmedAt: true,
          declinedAt: true,
          cancelledAt: true,
          expiredAt: true,
          absenceNotifiedAt: true,
          absenceReviewVersion: true,
          attendanceStatus: true,
          classAccountingStatus: true,
          absenceReviews: {
            select: {
              revision: true,
              attendanceStatus: true,
              classAccountingStatus: true,
              studentMessage: true,
            },
            orderBy: { revision: "desc" },
            take: 1,
          },
          cancelledByStudent: true,
        },

        take: 1,
      },

      _count: {
        select: {
          bookings: {
            where: {
              status: "CONFIRMED",
            },
          },
        },
      },
    },
  });

  if (!lesson) {
    return null;
  }

  const booking = lesson.bookings[0] ?? null;

  const publishedAssessment =
    booking &&
    lesson.kind === "INDIVIDUAL" &&
    booking.status === "CONFIRMED" &&
    lesson.endsAt < now
      ? await prisma.teacherClassAssessment.findFirst({
        where: {
          lessonBookingId: booking.id,
          publishedAt: { not: null },
        },
        select: {
          observations: true,
          strengths: true,
          areasForImprovement: true,
          pronunciationNotes: true,
          nextSteps: true,
          publishedAt: true,
        },
      })
      : null;

  const remainingCapacity = Math.max(
    0,
    lesson.capacity - lesson._count.bookings,
  );

  const isFutureLesson =
    lesson.startsAt > now;

  const isPublished =
    lesson.status === "PUBLISHED";

  return {
    id: lesson.id,
    title: lesson.title,
    kind: lesson.kind,
    status: lesson.status,

    startsAt: lesson.startsAt.toISOString(),
    endsAt: lesson.endsAt.toISOString(),
    timeZone: lesson.timeZone,
    teacher: lesson.teacher,

    remainingCapacity,

    canRequestBooking:
      !booking &&
      lesson.kind === "INDIVIDUAL" &&
      isFutureLesson &&
      isPublished &&
      remainingCapacity > 0,

    canCancelBooking: Boolean(booking && isFutureLesson && isPublished && (booking.status === "REQUESTED" || booking.status === "CONFIRMED") && lesson.startsAt.getTime() - now.getTime() >= STUDENT_CANCELLATION_NOTICE_MS),
    canNotifyAbsence: Boolean(booking && lesson.teacherId === student.teacherId && booking.status === "CONFIRMED" && isFutureLesson && isPublished && lesson.startsAt.getTime() - now.getTime() < STUDENT_CANCELLATION_NOTICE_MS && !booking.absenceNotifiedAt),

    booking: booking
      ? {
          id: booking.id,
          status: booking.status,

          requestedAt:
            booking.requestedAt?.toISOString() ??
            null,

          confirmedAt:
            booking.confirmedAt?.toISOString() ??
            null,

          declinedAt:
            booking.declinedAt?.toISOString() ??
            null,

          cancelledAt:
            booking.cancelledAt?.toISOString() ??
            null,
          expiredAt: booking.expiredAt?.toISOString() ?? null,
          absenceNotifiedAt: booking.absenceNotifiedAt?.toISOString() ?? null,
          absenceReviewStatus: getAbsenceReviewStatus({ ...booking, lesson, assignedToLessonTeacher: lesson.teacherId === student.teacherId }),
          absenceReviewOutcome: getCurrentAbsenceOutcome(booking),
          cancelledByStudent: booking.cancelledByStudent === true,
          assessment: publishedAssessment ? {
            observations: publishedAssessment.observations,
            strengths: publishedAssessment.strengths,
            areasForImprovement: publishedAssessment.areasForImprovement,
            pronunciationNotes: publishedAssessment.pronunciationNotes,
            nextSteps: publishedAssessment.nextSteps,
            publishedAt: publishedAssessment.publishedAt?.toISOString() ?? null,
          } : null,
        }
      : null,
  };
}

export type AvailableStudentLesson =
  Awaited<
    ReturnType<typeof getAvailableStudentLessons>
  >[number];

export type StudentLessonBooking =
  Awaited<
    ReturnType<typeof getStudentLessonBookings>
  >[number];

export type StudentLessonDetails =
  NonNullable<
    Awaited<
      ReturnType<typeof getStudentLessonDetails>
    >
  >;
