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

  return prisma.$transaction(async (tx) => {
    const booking = await tx.lessonBooking.findFirst({
      where: {
        id: parsed.data.bookingId,
        status: "CONFIRMED",
        lesson: {
          teacherId: teacher.id,
          kind: "INDIVIDUAL",
          endsAt: { lt: new Date() },
        },
      },
      select: { id: true },
    });

    if (!booking) {
      return {
        success: false,
        reason: "NOT_FOUND",
        message: "Completed lesson booking not found or no longer eligible for attendance.",
      } as const;
    }

    await tx.lessonBooking.update({
      where: { id: booking.id },
      data: { attendanceStatus: parsed.data.status },
    });

    return { success: true, status: parsed.data.status } as const;
  });
}
