
import { prisma } from "@/lib/prisma";
import { requireTeacher } from "@/lib/students/require-teacher";

/**
 * Return completed individual lessons with confirmed bookings
 * owned by the authenticated teacher.
 *
 * Lessons remain eligible even when they already have transcripts.
 */
export async function getEligibleTranscriptLessons() {
  const teacher = await requireTeacher();
  const now = new Date();

  return prisma.lessonBooking.findMany({
    where: {
      status: "CONFIRMED",
      lesson: {
        teacherId: teacher.id,
        kind: "INDIVIDUAL",
        endsAt: {
          lt: now,
        },
      },
    },
    select: {
      id: true,
      student: {
        select: {
          id: true,
          name: true,
        },
      },
      lesson: {
        select: {
          id: true,
          title: true,
          startsAt: true,
          endsAt: true,
        },
      },
      transcripts: {
        select: {
          id: true,
          createdAt: true,
          asset: {
            select: {
              id: true,
              originalFilename: true,
              sizeBytes: true,
              status: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      },
    },
    orderBy: {
      lesson: {
        startsAt: "desc",
      },
    },
  });
}
