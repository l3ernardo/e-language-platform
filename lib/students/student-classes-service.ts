import { prisma } from "@/lib/prisma";
import { requireTeacher } from "./require-teacher";

export async function getStudentClasses(
  studentId: string,
) {
  const teacher = await requireTeacher();

  const now = new Date();

  const student = await prisma.student.findFirst({
    where: {
      id: studentId,
      teacherId: teacher.id,
    },
    select: {
      id: true,
    },
  });

  if (!student) {
    return null;
  }

  const lessons = await prisma.lesson.findMany({
    where: {
      teacherId: teacher.id,

      bookings: {
        some: {
          studentId: student.id,

          student: {
            teacherId: teacher.id,
          },
        },
      },
    },

    select: {
      id: true,
      title: true,
      kind: true,
      status: true,
      startsAt: true,
      endsAt: true,
      timeZone: true,

      bookings: {
        where: {
          studentId: student.id,

          student: {
            teacherId: teacher.id,
          },
        },

        select: {
          id: true,
          status: true,
        },
      },
    },

    orderBy: [
      { startsAt: "asc" },
      { id: "asc" },
    ],
  });

  const classes = lessons.flatMap((lesson) => {
    if (lesson.bookings.length === 0) {
      return [];
    }

    const { bookings, ...details } = lesson;

    const booking =
      bookings.find(
        (item) => item.status === "CONFIRMED",
      ) ?? bookings[0];

    return [
      {
        ...details,

        bookingId: booking.id,
        bookingStatus: booking.status,

        durationMinutes: Math.max(
          0,
          Math.round(
            (
              lesson.endsAt.getTime() -
              lesson.startsAt.getTime()
            ) / 60000,
          ),
        ),
      },
    ];
  });

  const upcoming = classes.filter(
    (item) =>
      item.status === "PUBLISHED" &&
      item.bookingStatus === "CONFIRMED" &&
      item.startsAt > now,
  );

  const completed = classes.filter(
    (item) =>
      item.status === "COMPLETED" &&
      item.bookingStatus === "CONFIRMED" &&
      item.endsAt <= now,
  );

  const past = classes
    .filter(
      (item) => item.endsAt <= now,
    )
    .sort(
      (left, right) =>
        right.startsAt.getTime() -
        left.startsAt.getTime(),
    );

  const upcomingIds = new Set(
    upcoming.map((item) => item.id),
  );

  const pastIds = new Set(
    past.map((item) => item.id),
  );

  const other = classes.filter(
    (item) =>
      !upcomingIds.has(item.id) &&
      !pastIds.has(item.id),
  );

  return {
    classes,
    upcoming,
    completed,
    past,
    other,

    counts: {
      total: classes.length,
      upcoming: upcoming.length,
      completed: completed.length,

      cancelled: classes.filter(
        (item) =>
          item.status === "CANCELLED" ||
          item.bookingStatus === "CANCELLED",
      ).length,

      pending: classes.filter(
        (item) =>
          item.status === "PUBLISHED" &&
          item.bookingStatus === "REQUESTED" &&
          item.startsAt > now,
      ).length,
    },
  };
}

export type StudentClassesResult =
  NonNullable<
    Awaited<ReturnType<typeof getStudentClasses>>
  >;

export type StudentClassEntry =
  StudentClassesResult["classes"][number];