import { z } from "zod";

import {
  STUDENT_STATUSES,
  STUDENT_STATUS_REASONS,
  isStatusReasonAllowed,
  supportsExpectedReturnDate,
} from "@/lib/students/student-status-domain";

export const studentStatusTransitionSchema = z
  .object({
    status: z.enum(STUDENT_STATUSES),

    reason: z.preprocess(value => value === "" || value === null ? undefined : value, z.enum(STUDENT_STATUS_REASONS).optional()),

    observation: z
      .string()
      .trim()
      .max(
        2000,
        "Observation cannot exceed 2000 characters.",
      )
      .optional(),

    expectedReturnDate: z
      .iso.date()
      .nullable()
      .optional(),

    expectedStatus: z.enum(
      STUDENT_STATUSES,
    ),

    expectedUpdatedAt: z.iso.datetime({
  offset: true,
}),

    activationConfirmed: z
      .boolean()
      .optional(),
  })
  .superRefine((data, context) => {
    if (
      (data.reason === undefined
        ? data.status !== "ACTIVE"
        : !isStatusReasonAllowed(data.status, data.reason))
    ) {
      context.addIssue({
        code: "custom",
        path: ["reason"],
        message:
          "The selected reason is not valid for this academic status.",
      });
    }

    if (
      data.expectedStatus === data.status
    ) {
      context.addIssue({
        code: "custom",
        path: ["status"],
        message:
          "The student already has this academic status.",
      });
    }

    if (
      data.expectedReturnDate &&
      (!data.reason || !supportsExpectedReturnDate(data.status, data.reason))
    ) {
      context.addIssue({
        code: "custom",
        path: ["expectedReturnDate"],
        message:
          "An expected return date is only available for temporary absences.",
      });
    }

    if (
      data.status === "ACTIVE" &&
      data.activationConfirmed !== true
    ) {
      context.addIssue({
        code: "custom",
        path: ["activationConfirmed"],
        message:
          "Confirm that registration is complete, payment is confirmed and the academic relationship is active.",
      });
    }
  });

export type StudentStatusTransitionInput =
  z.infer<typeof studentStatusTransitionSchema>;