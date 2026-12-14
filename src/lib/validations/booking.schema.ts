
import { z } from "zod";

import {
  isValidLessonCapacity,
  isValidLessonInterval,
} from "@/lib/booking/booking-domain";

const lessonIdSchema = z.string().uuid();
const bookingIdSchema = z.string().uuid();
const studentIdSchema = z.string().uuid();

const revisionSchema = z
  .number()
  .int()
  .nonnegative()
  .max(Number.MAX_SAFE_INTEGER);

const instantSchema = z.iso
  .datetime({ offset: true })
  .transform((value) => new Date(value));

export const createLessonSchema = z
  .object({
    title: z.string().trim().min(1),
    kind: z.enum(["INDIVIDUAL", "GROUP"]),
    capacity: z.number().int().min(1).max(2_147_483_647),
    startsAt: instantSchema,
    endsAt: instantSchema,
  })
  .superRefine((lesson, context) => {
    if (
      !isValidLessonInterval({
        start: lesson.startsAt,
        end: lesson.endsAt,
      })
    ) {
      context.addIssue({
        code: "custom",
        path: ["endsAt"],
        message: "Lesson end must be after its start.",
      });
    }

    if (!isValidLessonCapacity(lesson.kind, lesson.capacity)) {
      context.addIssue({
        code: "custom",
        path: ["capacity"],
        message: "Lesson capacity is invalid for its type.",
      });
    }
  });

export const lessonRevisionSchema = z.object({
  lessonId: lessonIdSchema,
  revision: revisionSchema,
});

export const bookingIdInputSchema = z.object({
  bookingId: bookingIdSchema,
});

export const lessonIdInputSchema = z.object({
  lessonId: lessonIdSchema,
});

export const assignLessonStudentsSchema = z.object({
  lessonId: lessonIdSchema,
  revision: revisionSchema,

  studentIds: z
    .array(studentIdSchema)
    .min(1, "Select at least one student.")
    .max(100, "Too many students selected.")
    .refine(
      (studentIds) =>
        new Set(studentIds).size === studentIds.length,
      {
        message: "Duplicate students are not allowed.",
      },
    ),
});
