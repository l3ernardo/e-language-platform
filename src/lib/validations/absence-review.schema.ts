import { z } from "zod";
import {
  ABSENCE_REVIEW_ACCOUNTING, ABSENCE_REVIEW_ATTENDANCE, ABSENCE_REVIEW_MESSAGE_MAX_LENGTH,
} from "@/lib/booking/absence-review-policy";

/** The server derives reviewer identity; both outcomes must be explicitly chosen. */
export const absenceReviewInputSchema = z.strictObject({
  bookingId: z.string().uuid(),
  expectedVersion: z.number().int().min(0).max(2_147_483_646),
  attendanceStatus: z.enum(ABSENCE_REVIEW_ATTENDANCE),
  classAccountingStatus: z.enum(ABSENCE_REVIEW_ACCOUNTING),
  studentMessage: z.string().trim().max(ABSENCE_REVIEW_MESSAGE_MAX_LENGTH).optional()
    .transform(value => value || null),
});

export type AbsenceReviewInput = z.infer<typeof absenceReviewInputSchema>;
