import { z } from "zod";

export const createStudentSchema = z.object({
  name: z.string().trim().min(2, "Name must have at least 2 characters"),

  email: z.email("Please provide a valid email address"),

  age: z.number().int().positive().optional(),
});

export type CreateStudentInput = z.infer<
  typeof createStudentSchema
>;