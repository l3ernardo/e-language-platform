export const BOOKING_POLICY = {
  approved: false,
  proposed: {
    lessonDurationsMinutes: [30, 45, 60],
    slotIncrementMinutes: 15,
    minimumBookingNoticeHours: 24,
    bookingHorizonDays: 30,
    studentCancellationNoticeHours: 24,
    bufferMinutes: 0,
  },
} as const;
