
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

const optionalEmailSchema = z
  .union([
    z.string().trim().length(0),
    requiredEmailSchema,
  ])
  .optional();

function optionalText(maxLength: number) {
  return z.string().trim().max(maxLength).optional();
}

function isValidTimeZone(value: string) {
  if (!value) {
    return true;
  }

  try {
    new Intl.DateTimeFormat("en", {
      timeZone: value,
    });

    return !/^[+-]/.test(value);
  } catch {
    return false;
  }
}

const optionalDateOfBirthSchema = z
  .union([
    z.literal(""),
    z.iso.date().refine(
      (value) =>
        value <=
        new Date().toISOString().slice(0, 10),
      {
        message:
          "Date of birth cannot be in the future.",
      },
    ),
  ])
  .optional();

const studentBaseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter the student's full name.")
    .max(120),

  phone: optionalText(40),
});

export const createStudentSchema =
  studentBaseSchema.extend({
    email: requiredEmailSchema,
  });

export const updateStudentSchema =
  studentBaseSchema.extend({
    email: optionalEmailSchema,

    preferredName: optionalText(120),

    dateOfBirth: optionalDateOfBirthSchema,

    timeZone: z
      .string()
      .trim()
      .max(100)
      .refine(isValidTimeZone, {
        message:
          "Please enter a valid IANA time zone.",
      })
      .optional(),

    learningLanguage: optionalText(100),

    proficiencyLevel: optionalText(50),

    learningGoals: optionalText(5000),

    guardianName: optionalText(120),

    guardianEmail: optionalEmailSchema,

    guardianPhone: optionalText(40),
  });

export type CreateStudentInput =
  z.infer<typeof createStudentSchema>;

export type UpdateStudentInput =
  z.infer<typeof updateStudentSchema>;
