import { expirePendingBookingRequestsForTeacher } from "@/lib/booking/booking-expiry";
import { prisma } from "@/lib/prisma";
import { requireTeacher } from "@/lib/students/require-teacher";

export async function getTeacherDashboardData() {
  const teacher = await requireTeacher();
  await expirePendingBookingRequestsForTeacher(teacher.id);

  const [activeStudents, pendingBookings] =
    await Promise.all([
      prisma.student.count({
        where: {
          teacherId: teacher.id,
          status: "ACTIVE",
        },
      }),

      prisma.lessonBooking.findMany({
        where: {
          status: "REQUESTED",

          lesson: {
            teacherId: teacher.id,
            status: "PUBLISHED",
          },

          student: {
            teacherId: teacher.id,
          },
        },

        select: {
          id: true,
          requestedAt: true,

          lesson: {
            select: {
              id: true,
              title: true,
              startsAt: true,
              endsAt: true,
            },
          },

          student: {
            select: {
              name: true,
            },
          },
        },

        orderBy: [
          {
            lesson: {
              startsAt: "asc",
            },
          },
          { createdAt: "asc" },
          { id: "asc" },
        ],
      }),
    ]);

  const pendingActions = pendingBookings.map(
    (booking) => ({
      id: booking.id,

      type: "BOOKING_REQUEST" as const,

      title: "Booking request",

      description:
        `${booking.student.name} requested to join ${booking.lesson.title}.`,

      requestedAt:
        booking.requestedAt?.toISOString() ?? null,

      scheduledAt:
        booking.lesson.startsAt.toISOString(),

      scheduledEnd:
        booking.lesson.endsAt.toISOString(),

      actionLabel: "Review request",

      href:
        `/teacher/calendar/lessons/${booking.lesson.id}`,
    }),
  );

  return {
    activeStudents,
    pendingActionsCount: pendingActions.length,
    pendingActions,
  };
}

export type TeacherDashboardData = Awaited<
  ReturnType<typeof getTeacherDashboardData>
>;

export type DashboardPendingAction =
  TeacherDashboardData["pendingActions"][number];