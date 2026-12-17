import type { PrismaClient } from "@/generated/prisma/client";

import type { ParentStudentFeedback } from "../../application/dto/parent-student-feedback";
import type { ParentStudentFeedbackReader } from "../../application/ports/parent-student-feedback-reader";

export class PrismaParentStudentFeedbackReader
  implements ParentStudentFeedbackReader
{
  constructor(private readonly prisma: PrismaClient) {}

  async findByGuardianId(
    guardianUserId: string,
  ): Promise<ParentStudentFeedback[]> {
    const links = await this.prisma.guardianStudent.findMany({
      where: {
        guardianUserId,
        status: "ACTIVE",
      },
      select: {
        student: {
          select: {
            id: true,
            name: true,
            preferredName: true,
            learningLanguage: true,
            proficiencyLevel: true,
            learningGoals: true,
            status: true,
            lessonBookings: {
              where: {
                status: "CONFIRMED",
                lesson: {
                  endsAt: {
                    lt: new Date(),
                  },
                },
                assessment: {
                  is: {
                    publishedAt: {
                      not: null,
                    },
                  },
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
      learningLanguage: student.learningLanguage,
      proficiencyLevel: student.proficiencyLevel,
      learningGoals: student.learningGoals,
      status: student.status,
      feedback: student.lessonBookings.flatMap((booking) =>
        booking.assessment
          ? [
              {
                id: booking.id,
                lessonTitle: booking.lesson.title,
                lessonDate: booking.lesson.startsAt,
                updatedAt: booking.assessment.updatedAt,
                observations: booking.assessment.observations,
                strengths: booking.assessment.strengths,
                areasForImprovement:
                  booking.assessment.areasForImprovement,
                pronunciationNotes:
                  booking.assessment.pronunciationNotes,
                nextSteps: booking.assessment.nextSteps,
              },
            ]
          : [],
      ),
    }));
  }
}
