/**
 * Current enforced booking constraints and proposed student-booking defaults.
 * The 24-hour notice is a confirmed product decision. Horizon and slot cadence
 * remain configurable policy proposals pending product confirmation.
 */
export const BOOKING_POLICY = {
  current: {
    minimumBookingNoticeHours: 24,
    conflictBufferMinutes: 10,
  },
  proposed: {
    lessonDurationsMinutes: [30, 45, 60],
    slotIncrementMinutes: 15,
    bookingHorizonDays: 30,
    studentCancellationNoticeHours: 24,
  },
} as const;
