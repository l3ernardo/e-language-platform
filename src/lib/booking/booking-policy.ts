/**
 * Current enforced booking constraints and proposed student-booking defaults.
 * The 24-hour notice is a confirmed product decision. Horizon and slot cadence
 * remain configurable policy proposals pending product confirmation.
 */
export const BOOKING_POLICY = {
  current: {
    minimumBookingNoticeHours: 24,
    studentCancellationNoticeHours: 24,
    teacherConfirmationNoticeHours: 3,
    conflictBufferMinutes: 10,
  },
  proposed: {
    lessonDurationsMinutes: [30, 45, 60],
    slotIncrementMinutes: 15,
    bookingHorizonDays: 30,
  },
} as const;

export const STUDENT_CANCELLATION_NOTICE_MS = BOOKING_POLICY.current.studentCancellationNoticeHours * 60 * 60_000;

// At the exact cutoff, an unconfirmed request expires.
export function getBookingConfirmationDeadline(startsAt: Date): Date {
  return new Date(startsAt.getTime() - BOOKING_POLICY.current.teacherConfirmationNoticeHours * 60 * 60_000);
}
export function isBookingConfirmationExpired(startsAt: Date, now: Date): boolean {
  return now >= getBookingConfirmationDeadline(startsAt);
}
