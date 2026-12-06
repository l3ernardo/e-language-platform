
import { z } from "zod";

export const createStudentSchema = z.object({
  name: z.string().trim().min(2).max(120),

  email: z.union([
    z.string().trim().toLowerCase().email().max(254),
    z.literal(""),
  ]).optional(),

  phone: z.string().trim().max(40).optional(),
});

export const updateStudentSchema =
  createStudentSchema.extend({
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
