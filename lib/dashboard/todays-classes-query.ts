import { prisma } from "@/lib/prisma";
import { requireTeacher } from "@/lib/students/require-teacher";

import { getLocalDayRange } from "./dashboard-date-utils";

import { googleMeetUrlSchema } from "@/lib/validations/meeting.schema";

export async function getTodaysClasses(
  timeZone: string,
  now: Date = new Date(),
) {
  const teacher = await requireTeacher();

  const { start, end } = getLocalDayRange(
    timeZone,
    now,
  );

  const lessons = await prisma.lesson.findMany({
    where: {
      teacherId: teacher.id,

      status: {
        in: ["PUBLISHED", "COMPLETED"],
      },

      startsAt: {
        lt: end,
      },

      endsAt: {
        gt: start,
      },
    },

    select: {
      id: true,
      title: true,
      kind: true,
      status: true,
      startsAt: true,
      endsAt: true,

      meeting: {
        select: {
          meetingUrl: true,
        },
      },

      bookings: {
        where: {
          status: "CONFIRMED",
          student: {
            teacherId: teacher.id,
          },
        },

        select: {
          student: {
            select: {
              name: true,
            },
          },
        },

        orderBy: {
          createdAt: "asc",
        },
      },
    },

    orderBy: [
      { startsAt: "asc" },
      { id: "asc" },
    ],
  });

  return lessons.map((lesson) => {
    const meeting = googleMeetUrlSchema.safeParse(
      lesson.meeting?.meetingUrl,
    );

    const duration =
      (lesson.endsAt.getTime() -
        lesson.startsAt.getTime()) /
      60_000;

    const studentNames = lesson.bookings.map(
      (booking) => booking.student.name,
    );

    return {
      id: lesson.id,
      title: lesson.title,
      kind: lesson.kind,
      status: lesson.status,

      startsAt: lesson.startsAt.toISOString(),
      endsAt: lesson.endsAt.toISOString(),

      duration,

      studentNames,

      meetingUrl:
        lesson.status === "PUBLISHED" &&
        lesson.endsAt > now &&
        meeting.success
          ? meeting.data
          : null,

      href:
        `/teacher/calendar/lessons/${lesson.id}`,
    };
  });
}

export type DashboardClass = Awaited<
  ReturnType<typeof getTodaysClasses>
>[number];