import { z } from "zod";

const MAX_INTEGER = 2_147_483_647;

const identifierSchema = z.string().uuid();

const revisionSchema = z
  .number()
  .int()
  .nonnegative()
  .max(MAX_INTEGER);

const instructionsSchema = z
  .string()
  .trim()
  .max(
    5000,
    "Instructions must contain at most 5000 characters.",
  )
  .nullable()
  .optional();

export const assignmentCalendarDateSchema = z
  .string()
  .regex(
    /^\d{4}-\d{2}-\d{2}$/,
    "Enter a valid calendar date.",
  )
  .transform((value, context) => {
    const [year, month, day] =
      value.split("-").map(Number);
    const date = new Date(
      Date.UTC(year, month - 1, day),
    );

    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      context.addIssue({
        code: "custom",
        message: "Enter a valid calendar date.",
      });
      return z.NEVER;
    }

    return date;
  });

const dueDateSchema = assignmentCalendarDateSchema
  .nullable()
  .optional();

export const createAssignmentSchema = z
  .object({
    studentId: identifierSchema,
    capsuleId: identifierSchema,
    confirmedVersionId: identifierSchema,
    expectedCapsuleRevision: revisionSchema,
    instructions: instructionsSchema,
    dueDate: dueDateSchema,
  })
  .strict();

export const updateAssignmentMetadataSchema = z
  .object({
    assignmentId: identifierSchema,
    revision: revisionSchema,
    instructions: instructionsSchema,
    dueDate: dueDateSchema,
  })
  .strict();

export const revokeAssignmentSchema = z
  .object({
    assignmentId: identifierSchema,
    revision: revisionSchema,
  })
  .strict();

export const assignmentLookupSchema = z
  .object({
    assignmentId: identifierSchema,
  })
  .strict();

export const studentAssignmentListingSchema = z
  .object({
    studentId: identifierSchema,
  })
  .strict();

export const startAssignmentSchema = z
  .object({
    assignmentId: identifierSchema,
  })
  .strict();

export const completeResourceSchema = z
  .object({
    assignmentId: identifierSchema,
    resourceId: identifierSchema,
  })
  .strict();

export type CreateAssignmentInput =
  z.infer<typeof createAssignmentSchema>;

export type UpdateAssignmentMetadataInput =
  z.infer<
    typeof updateAssignmentMetadataSchema
  >;

export type RevokeAssignmentInput =
  z.infer<typeof revokeAssignmentSchema>;

export type AssignmentLookupInput =
  z.infer<typeof assignmentLookupSchema>;

export type StudentAssignmentListingInput =
  z.infer<
    typeof studentAssignmentListingSchema
  >;

export type StartAssignmentInput =
  z.infer<typeof startAssignmentSchema>;

export type CompleteResourceInput =
  z.infer<typeof completeResourceSchema>;
