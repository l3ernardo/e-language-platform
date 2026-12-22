import type { PrismaClient } from "@/generated/prisma/client";

import type { ParentStudentFeedback } from "../../application/dto/parent-student-feedback";
import { getPermittedProfileValue } from "@/lib/profile-field-permissions";
import type { ParentStudentFeedbackReader } from "../../application/ports/parent-student-feedback-reader";

export class PrismaParentStudentFeedbackReader implements ParentStudentFeedbackReader {
  constructor(private readonly prisma: PrismaClient) {}

  async findByGuardianId(guardianUserId: string): Promise<ParentStudentFeedback[]> {
    const now = new Date();
    const links = await this.prisma.guardianStudent.findMany({
      where: { guardianUserId, status: "ACTIVE" },
      select: {
        student: {
          select: {
            id: true,
            name: true,
            preferredName: true,
            learningLanguage: true,
            proficiencyLevel: true,
            learningGoals: true,
            currentFocus: true,
            status: true,
            teacher: { select: { name: true } },
            lessonBookings: {
              where: {
                status: "CONFIRMED",
                OR: [
                  {
                    lesson: { endsAt: { lt: now } },
                    assessment: { is: { publishedAt: { not: null } } },
                  },
                  {
                    lesson: { status: "PUBLISHED", startsAt: { gte: now } },
                  },
                ],
              },
              select: {
                id: true,
                lesson: {
                  select: {
                    title: true,
                    startsAt: true,
                    endsAt: true,
                    status: true,
                  },
                },
                assessment: {
                  select: {
                    publishedAt: true,
                    observations: true,
                    strengths: true,
                    areasForImprovement: true,
                    pronunciationNotes: true,
                    nextSteps: true,
                    updatedAt: true,
                  },
                },
              },
              orderBy: { lesson: { startsAt: "desc" } },
            },
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    return links.map(({ student }) => {
      const upcoming = student.lessonBookings
        .filter((booking) => booking.lesson.status === "PUBLISHED" && booking.lesson.startsAt >= now)
        .sort((a, b) => a.lesson.startsAt.getTime() - b.lesson.startsAt.getTime())[0];

      const publishedFeedback = student.lessonBookings
        .filter((booking) =>
          booking.lesson.endsAt < now &&
          booking.assessment?.publishedAt !== null &&
          booking.assessment?.publishedAt !== undefined
        )
        .map((booking) => ({
          id: booking.id,
          lessonTitle: booking.lesson.title,
          lessonDate: booking.lesson.startsAt,
          updatedAt: booking.assessment!.updatedAt,
          observations: booking.assessment!.observations,
          strengths: booking.assessment!.strengths,
          areasForImprovement: booking.assessment!.areasForImprovement,
          pronunciationNotes: booking.assessment!.pronunciationNotes,
          nextSteps: booking.assessment!.nextSteps,
        }))
        .sort((a, b) => b.lessonDate.getTime() - a.lessonDate.getTime());

      return {
        id: student.id,
        name:
          getPermittedProfileValue("PARENT", "personal.preferredName", student.preferredName)?.trim() ||
          getPermittedProfileValue("PARENT", "personal.name", student.name) ||
          student.name,
        learningLanguage: getPermittedProfileValue("PARENT", "learning.language", student.learningLanguage),
        proficiencyLevel: getPermittedProfileValue("PARENT", "learning.proficiencyLevel", student.proficiencyLevel),
        learningGoals: getPermittedProfileValue("PARENT", "learning.goals", student.learningGoals),
        currentFocus: getPermittedProfileValue("PARENT", "learning.currentFocus", student.currentFocus),
        teacherName: student.teacher?.name ?? null,
        upcomingClass: upcoming ? {
          id: upcoming.id,
          title: upcoming.lesson.title,
          startsAt: upcoming.lesson.startsAt,
          endsAt: upcoming.lesson.endsAt,
        } : null,
        status: getPermittedProfileValue("PARENT", "enrollment.status", student.status) ?? student.status,
        feedback: getPermittedProfileValue("PARENT", "academic.publishedFeedback", publishedFeedback) ?? [],
      };
    });
  }
}
