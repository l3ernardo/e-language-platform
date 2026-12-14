import { prisma } from "@/lib/prisma";
import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";
import { lessonIdInputSchema } from "@/lib/validations/booking.schema";

const ACCESS_LEAD_TIME_MS = 15 * 60 * 1000;

type StudentMeetingAccessResult =
  | {
      success: true;
      data: {
        meetingUrl: string;
        provider: "GOOGLE_MEET";
      };
    }
  | {
      success: false;
      reason: "VALIDATION" | "NOT_AVAILABLE";
      message: string;
    };

function notAvailable(): StudentMeetingAccessResult {
  return {
    success: false,
    reason: "NOT_AVAILABLE",
    message: "The meeting is not available to you at this time.",
  };
}

export async function getStudentMeetingAccess(
  input: unknown,
): Promise<StudentMeetingAccessResult> {
  const { student } = await requireStudentWorkspaceAccess();

  const parsed = lessonIdInputSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      reason: "VALIDATION",
      message: "Invalid lesson reference.",
    };
  }

  // A student without an assigned teacher cannot access a lesson.
  if (!student.teacherId) {
    return notAvailable();
  }

  const now = new Date();
  const latestAllowedStart = new Date(
    now.getTime() + ACCESS_LEAD_TIME_MS,
  );

  const meeting = await prisma.lessonMeeting.findFirst({
    where: {
      lesson: {
        is: {
          id: parsed.data.lessonId,
          teacherId: student.teacherId,
          status: "PUBLISHED",

          // Access opens 15 minutes before the lesson.
          startsAt: {
            lte: latestAllowedStart,
          },

          // Access expires at the scheduled end.
          endsAt: {
            gt: now,
          },

          // The authenticated student must have a confirmed booking.
          bookings: {
            some: {
              studentId: student.id,
              status: "CONFIRMED",
            },
          },

          // Do not expose meetings for suspended teachers.
          teacher: {
            is: {
              role: "TEACHER",
              OR: [
                { banned: false },
                { banned: null },
                {
                  banned: true,
                  banExpires: {
                    lt: now,
                  },
                },
              ],
            },
          },
        },
      },
    },
    select: {
      meetingUrl: true,
      provider: true,
    },
  });

  if (!meeting) {
    return notAvailable();
  }

  return {
    success: true,
    data: {
      meetingUrl: meeting.meetingUrl,
      provider: meeting.provider,
    },
  };
}