import { prisma } from "@/lib/prisma";
import { requireParentWorkspaceAccess } from "./parent-workspace";

/**
 * Returns only teacher-reviewed feedback for students linked to the
 * authenticated parent through an active GuardianStudent relationship.
 * The guardian identity is derived from the server session.
 */
export async function getParentStudentFeedback() {
  const parent = await requireParentWorkspaceAccess();

  const links = await prisma.guardianStudent.findMany({
    where: {
      guardianUserId: parent.id,
      status: "ACTIVE",
    },
    select: {
      student: {
        select: {
          id: true,
          name: true,
          preferredName: true,
          lessonBookings: {
            where: {
              status: "CONFIRMED",
              lesson: {
                endsAt: {
                  lt: new Date(),
                },
              },
              assessment: {
                isNot: null,
              },
            },
            select: {
              id: true,
              lesson: {
                select: {
                  title: true,
                  startsAt: true,
                },
              },
              assessment: {
                select: {
                  observations: true,
                  strengths: true,
                  areasForImprovement: true,
                  pronunciationNotes: true,
                  nextSteps: true,
                  updatedAt: true,
                },
              },
            },
            orderBy: {
              lesson: {
                startsAt: "desc",
              },
            },
          },
        },
      },
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  return links.map(({ student }) => ({
    id: student.id,
    name: student.preferredName?.trim() || student.name,
    feedback: student.lessonBookings.flatMap((booking) =>
      booking.assessment
        ? [{
            id: booking.id,
            lessonTitle: booking.lesson.title,
            lessonDate: booking.lesson.startsAt,
            updatedAt: booking.assessment.updatedAt,
            observations: booking.assessment.observations,
            strengths: booking.assessment.strengths,
            areasForImprovement: booking.assessment.areasForImprovement,
            pronunciationNotes: booking.assessment.pronunciationNotes,
            nextSteps: booking.assessment.nextSteps,
          }]
        : [],
    ),
  }));
}
