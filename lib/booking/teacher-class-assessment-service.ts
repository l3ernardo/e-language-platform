
import { prisma } from "@/lib/prisma";
import { requireTeacher } from "@/lib/students/require-teacher";
import { ContentServiceError } from "@/lib/content/content-service-errors";

export interface TeacherClassAssessmentInput {
  lessonBookingId: string;
  sourceTranscriptId?: string | null;
  observations: string | null;
  strengths: string | null;
  areasForImprovement: string | null;
  pronunciationNotes: string | null;
  nextSteps: string | null;
}

function normalizeText(value: string | null): string | null {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

/**
 * Return the assessment context for a completed individual lesson.
 * Only the authenticated teacher who owns the lesson can access it.
 */
export async function getTeacherClassAssessmentContext(
  lessonBookingId: string,
) {
  const teacher = await requireTeacher();
  const now = new Date();

  return prisma.lessonBooking.findFirst({
    where: {
      id: lessonBookingId,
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
              status: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      },
      assessment: true,
    },
  });
}

/**
 * Create or update the teacher's assessment for a completed lesson.
 *
 * The teacher identity is always derived from the authenticated session.
 * The original transcript and managed asset are never modified.
 */
export async function saveTeacherClassAssessment(
  input: TeacherClassAssessmentInput,
) {
  const teacher = await requireTeacher();
  const now = new Date();

  const observations = normalizeText(input.observations);
  const strengths = normalizeText(input.strengths);
  const areasForImprovement = normalizeText(input.areasForImprovement);
  const pronunciationNotes = normalizeText(input.pronunciationNotes);
  const nextSteps = normalizeText(input.nextSteps);

  return prisma.$transaction(async (tx) => {
    const booking = await tx.lessonBooking.findFirst({
      where: {
        id: input.lessonBookingId,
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
      },
    });

    if (!booking) {
      throw new ContentServiceError(
        "NOT_FOUND",
        "Lesson booking not found or not eligible for assessment.",
      );
    }

    if (input.sourceTranscriptId) {
      const selectedTranscript = await tx.lessonTranscript.findFirst({
        where: {
          id: input.sourceTranscriptId,
          lessonBookingId: booking.id,
          asset: {
            status: "READY",
          },
        },
        select: {
          id: true,
        },
      });

      if (!selectedTranscript) {
        throw new ContentServiceError(
          "INVALID_INPUT",
          "The selected transcript is not available for this assessment.",
        );
      }
    }

    const assessmentData = {
      observations,
      strengths,
      areasForImprovement,
      pronunciationNotes,
      nextSteps,
    };

    return tx.teacherClassAssessment.upsert({
      where: {
        lessonBookingId: booking.id,
      },
      create: {
        lessonBookingId: booking.id,
        teacherId: teacher.id,
        sourceTranscriptId: input.sourceTranscriptId ?? null,
        ...assessmentData,
      },
      update: {
        ...assessmentData,
        ...(input.sourceTranscriptId !== undefined
          ? { sourceTranscriptId: input.sourceTranscriptId }
          : {}),
      },
    });
  });
}
