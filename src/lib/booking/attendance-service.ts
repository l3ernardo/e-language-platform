import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { requireTeacher } from "@/lib/students/require-teacher";

const attendanceInputSchema = z.object({
  bookingId: z.string().uuid(),
  status: z.enum(["NOT_RECORDED", "ATTENDED", "MISSED"]),
});

export type AttendanceUpdateResult =
  | { success: true; status: "NOT_RECORDED" | "ATTENDED" | "MISSED" }
  | { success: false; reason: "VALIDATION" | "NOT_FOUND" | "FORBIDDEN"; message: string };

/** Records attendance only for a completed individual lesson owned by the current teacher. */
export async function updateLessonAttendance(input: unknown): Promise<AttendanceUpdateResult> {
  const teacher = await requireTeacher();
  const parsed = attendanceInputSchema.safeParse(input);

  if (!parsed.success) {
    return { success: false, reason: "VALIDATION", message: "Choose a valid attendance status." };
  }

  // A single conditional write shares the booking-row lock with absence review.
  // It cannot overwrite a completed review, even if requests arrive concurrently.
  const updated = await prisma.lessonBooking.updateMany({
    where: {
      id: parsed.data.bookingId,
      status: "CONFIRMED",
      absenceReviewVersion: 0,
      attendanceStatus: { not: "EXCUSED_ABSENCE" },
      lesson: {
        teacherId: teacher.id,
        kind: "INDIVIDUAL",
        status: { in: ["PUBLISHED", "COMPLETED"] },
        endsAt: { lte: new Date() },
      },
      student: { teacherId: teacher.id },
    },
    data: { attendanceStatus: parsed.data.status },
  });

  if (updated.count !== 1) return {
    success: false,
    reason: "NOT_FOUND",
    message: "Completed lesson booking not found or attendance is managed by an absence review.",
  };

  return { success: true, status: parsed.data.status };
}
