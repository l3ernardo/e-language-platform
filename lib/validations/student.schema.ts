import { z } from "zod";

const requiredEmailSchema = z
  .string({
    error: "Email address is required.",
  })
  .trim()
  .min(1, "Email address is required.")
  .max(254, "Email address is too long.")
  .email("Please enter a valid email address.")
  .toLowerCase();

const optionalEmailSchema = z.union([
  z.string().trim().length(0),
  requiredEmailSchema,
]).optional();

const studentBaseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter the student's full name.")
    .max(120),

  phone: z
    .string()
    .trim()
    .max(40)
    .optional(),
});

export const createStudentSchema =
  studentBaseSchema.extend({
    email: requiredEmailSchema,
  });

export const updateStudentSchema =
  studentBaseSchema.extend({
    email: optionalEmailSchema,

    status: z.enum([
      "ACTIVE",
      "INACTIVE",
      "ARCHIVED",
    ]),
  });

export type CreateStudentInput =
  z.infer<typeof createStudentSchema>;

export type UpdateStudentInput =
  z.infer<typeof updateStudentSchema>;