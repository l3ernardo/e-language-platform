import type { LessonAttendanceStatus, LessonClassAccountingStatus, LessonBookingStatus, LessonKind, LessonStatus } from "@/generated/prisma/enums";

export const ABSENCE_REVIEW_ATTENDANCE = ["MISSED", "EXCUSED_ABSENCE"] as const;
export const ABSENCE_REVIEW_ACCOUNTING = ["USED", "NOT_USED"] as const;
export const ABSENCE_REVIEW_MESSAGE_MAX_LENGTH = 1000;

export type AbsenceReviewStatus = "NOT_REPORTED" | "UNDER_REVIEW" | "REVIEW_COMPLETED" | "REVIEW_UNAVAILABLE";

type ReportedBooking = {
  absenceNotifiedAt: Date | string | null;
  status: LessonBookingStatus;
  lesson: { kind: LessonKind; status: LessonStatus };
};

function canReviewReportedAbsence(booking: ReportedBooking): boolean {
  return Boolean(booking.absenceNotifiedAt)
    && booking.status === "CONFIRMED"
    && booking.lesson.kind === "INDIVIDUAL"
    && (booking.lesson.status === "PUBLISHED" || booking.lesson.status === "COMPLETED");
}

export function getAbsenceReviewStatus(booking: ReportedBooking & {
  absenceReviewVersion: number;
  assignedToLessonTeacher?: boolean;
}): AbsenceReviewStatus {
  if (!booking.absenceNotifiedAt) return "NOT_REPORTED";
  // Keep a finalized historical outcome even if the booking later becomes ineligible.
  if (booking.absenceReviewVersion > 0) return "REVIEW_COMPLETED";
  return canReviewReportedAbsence(booking) && booking.assignedToLessonTeacher !== false
    ? "UNDER_REVIEW" : "REVIEW_UNAVAILABLE";
}

/** Final decisions are available only for reported, confirmed individual classes that have ended. */
export function isAbsenceReviewEligible(booking: ReportedBooking & {
  lesson: ReportedBooking["lesson"] & { endsAt: Date };
}, now: Date): boolean {
  return canReviewReportedAbsence(booking) && booking.lesson.endsAt <= now;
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
