import { expirePendingBookingRequestsForTeacher } from "@/lib/booking/booking-expiry";

import { prisma } from "@/lib/prisma";
import { requireTeacher } from "@/lib/students/require-teacher";
import { z } from "zod";

const lessonRangeSchema = z
  .object({
    start: z.iso.datetime({ offset: true }),
    end: z.iso.datetime({ offset: true }),
  })
  .refine(
    ({ start, end }) => new Date(start) < new Date(end),
    {
      message: "Invalid calendar date range.",
    },
  );

const lessonIdSchema = z.string().uuid();

function isSuspended(user: {
  banned: boolean | null;
  banExpires: Date | null;
}): boolean {
  return (
    Boolean(user.banned) &&
    (!user.banExpires || user.banExpires >= new Date())
  );
}

/**
 * Return lessons owned by the authenticated teacher
 * that overlap the requested calendar range.
 */
export async function getTeacherLessons(input: unknown) {
  const teacher = await requireTeacher();
  await expirePendingBookingRequestsForTeacher(teacher.id);
  const range = lessonRangeSchema.parse(input);

  const lessons = await prisma.lesson.findMany({
    where: {
      teacherId: teacher.id,
      startsAt: {
        lt: new Date(range.end),
      },
      endsAt: {
        gt: new Date(range.start),
      },
    },
    select: {
      id: true,
      title: true,
      kind: true,
      status: true,
      capacity: true,
      startsAt: true,
      endsAt: true,
      timeZone: true,
      revision: true,
      bookings: {
        where: { status: "REQUESTED" },
        select: { id: true },
      },
      _count: {
        select: {
          bookings: {
            where: { status: "CONFIRMED" },
          },
        },
      },
    },
    orderBy: {
      startsAt: "asc",
    },
  });

  return lessons.map(({ _count, bookings, ...lesson }) => ({
    ...lesson,
    startsAt: lesson.startsAt.toISOString(),
    endsAt: lesson.endsAt.toISOString(),
    confirmedCount: _count.bookings,
    requestedCount: bookings.length,
  }));
}

/**
 * Return active students owned by the teacher
 * with eligible linked student accounts.
 *
 * Final eligibility must be checked again by
 * the transactional booking service.
 */
export async function getEligibleLessonStudents() {
  const teacher = await requireTeacher();

  const students = await prisma.student.findMany({
    where: {
      teacherId: teacher.id,
      status: "ACTIVE",
      userId: {
        not: null,
      },
      user: {
        is: {
          role: "STUDENT",
        },
      },
    },
    select: {
      id: true,
      name: true,
      email: true,
      user: {
        select: {
          banned: true,
          banExpires: true,
        },
      },
    },
    orderBy: [
      {
        name: "asc",
      },
      {
        id: "asc",
      },
    ],
  });

  return students
    .filter(
      (student) =>
        student.user && !isSuspended(student.user),
    )
    .map((student) => ({
      id: student.id,
      name: student.name,
      email: student.email,
    }));
}

/**
 * Return a lesson and its bookings only when
 * owned by the authenticated teacher.
 */
export async function getTeacherLessonDetails(
  input: unknown,
) {
  const teacher = await requireTeacher();
  await expirePendingBookingRequestsForTeacher(teacher.id);
  const parsed = lessonIdSchema.safeParse(input);

  if (!parsed.success) {
    return null;
  }

  const lesson = await prisma.lesson.findFirst({
    where: {
      id: parsed.data,
      teacherId: teacher.id,
    },
    select: {
      id: true,
      title: true,
      kind: true,
      status: true,
      capacity: true,
      startsAt: true,
      endsAt: true,
      timeZone: true,
      revision: true,
      cancelledAt: true,
      createdAt: true,
      updatedAt: true,
      bookings: {
        where: {
          student: {
            teacherId: teacher.id,
          },
        },
        select: {
          id: true,
          studentId: true,
          status: true,
          attendanceStatus: true,
          absenceReviewVersion: true,
          classAccountingStatus: true,
          absenceReviews: {
            select: {
              revision: true,
              reviewedAt: true,
              attendanceStatus: true,
              classAccountingStatus: true,
              studentMessage: true,
              reviewedBy: { select: { name: true } },
            },
            orderBy: { revision: "desc" },
          },
          requestedAt: true,
          confirmedAt: true,
          declinedAt: true,
          declineReason: true,
          cancelledAt: true,
          absenceNotifiedAt: true,
          absenceReason: true,
          absenceDetails: true,
          student: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: {
          createdAt: "asc",
        },
      },
    meeting: {
      select: {
        meetingUrl: true,
        revision: true,
      },
    },
    },
  });

  if (!lesson) {
    return null;
  }

  return {
    ...lesson,
    startsAt: lesson.startsAt.toISOString(),
    endsAt: lesson.endsAt.toISOString(),
    createdAt: lesson.createdAt.toISOString(),
    updatedAt: lesson.updatedAt.toISOString(),
    cancelledAt:
      lesson.cancelledAt?.toISOString() ?? null,
    bookings: lesson.bookings.map((booking) => ({
      ...booking,
      requestedAt:
        booking.requestedAt?.toISOString() ?? null,
      confirmedAt:
        booking.confirmedAt?.toISOString() ?? null,
      declinedAt:
        booking.declinedAt?.toISOString() ?? null,
      cancelledAt:
        booking.cancelledAt?.toISOString() ?? null,
      absenceNotifiedAt: booking.absenceNotifiedAt?.toISOString() ?? null,
      absenceReviews: booking.absenceReviews.map((review) => ({
        ...review,
        reviewedAt: review.reviewedAt.toISOString(),
      })),
    })),
  };
}

export type TeacherCalendarLesson = Awaited<
  ReturnType<typeof getTeacherLessons>
>[number];

export type EligibleLessonStudent = Awaited<
  ReturnType<typeof getEligibleLessonStudents>
>[number];

export type TeacherLessonDetails = NonNullable<
  Awaited<ReturnType<typeof getTeacherLessonDetails>>
>;
