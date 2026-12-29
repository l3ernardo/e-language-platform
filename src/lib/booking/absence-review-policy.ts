import type { LessonAttendanceStatus, LessonClassAccountingStatus, LessonBookingStatus, LessonKind, LessonStatus } from "@/generated/prisma/enums";

export const ABSENCE_REVIEW_ATTENDANCE = ["MISSED", "EXCUSED_ABSENCE"] as const;
export const ABSENCE_REVIEW_ACCOUNTING = ["USED", "NOT_USED"] as const;
export const ABSENCE_REVIEW_MESSAGE_MAX_LENGTH = 1000;

export type AbsenceReviewStatus = "NOT_REPORTED" | "UNDER_REVIEW" | "REVIEW_COMPLETED";

export function getAbsenceReviewStatus(booking: {
  absenceNotifiedAt: Date | string | null;
  absenceReviewVersion: number;
}): AbsenceReviewStatus {
  if (!booking.absenceNotifiedAt) return "NOT_REPORTED";
  return booking.absenceReviewVersion > 0 ? "REVIEW_COMPLETED" : "UNDER_REVIEW";
}

/** Final decisions are available only for reported, confirmed individual classes that have ended. */
export function isAbsenceReviewEligible(booking: {
  absenceNotifiedAt: Date | string | null;
  status: LessonBookingStatus;
  lesson: { kind: LessonKind; status: LessonStatus; endsAt: Date };
}, now: Date): boolean {
  return Boolean(booking.absenceNotifiedAt)
    && booking.status === "CONFIRMED"
    && booking.lesson.kind === "INDIVIDUAL"
    && (booking.lesson.status === "PUBLISHED" || booking.lesson.status === "COMPLETED")
    && booking.lesson.endsAt <= now;
}

export function getAttendanceLabel(status: LessonAttendanceStatus): string {
  switch (status) {
    case "ATTENDED": return "Attended";
    case "MISSED": return "Absent";
    case "EXCUSED_ABSENCE": return "Excused absence";
    case "NOT_RECORDED": return "Not recorded";
  }
}


export function getClassAccountingLabel(status: LessonClassAccountingStatus): string {
  switch (status) {
    case "USED": return "Used";
    case "NOT_USED": return "Not used";
    case "NOT_DECIDED": return "Not decided";
  }
}
