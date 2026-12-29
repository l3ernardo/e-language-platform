
import { z } from "zod";
import { ABSENCE_REASON_VALUES, ABSENCE_DETAILS_MAX_LENGTH } from "@/lib/booking/absence-reasons";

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
    const hasValidInterval = isValidLessonInterval({
      start: lesson.startsAt,
      end: lesson.endsAt,
    });

    if (!hasValidInterval) {
      context.addIssue({
        code: "custom",
        path: ["endsAt"],
        message: "Lesson end must be after its start.",
      });
    } else {
      const durationMinutes =
        (lesson.endsAt.getTime() - lesson.startsAt.getTime()) / 60_000;

      if (![15, 30, 45, 60].includes(durationMinutes)) {
        context.addIssue({
          code: "custom",
          path: ["endsAt"],
          message: "Lesson duration must be 15, 30, 45, or 60 minutes.",
        });
      }
    }

    if (!isValidLessonCapacity(lesson.kind, lesson.capacity)) {
      context.addIssue({
        code: "custom",
        path: ["capacity"],
        message: "Lesson capacity is invalid for its type.",
      });
    }
  });

export const createConfirmedLessonSchema = z.object({
  title: z.string().trim().min(1).max(200),
  kind: z.enum(["INDIVIDUAL", "GROUP"]),
  capacity: z.number().int().min(1).max(2_147_483_647),
  startsAt: instantSchema,
  durationMinutes: z.union([z.literal(15), z.literal(30), z.literal(45), z.literal(60)]),
  studentIds: z.array(studentIdSchema).min(1).max(100).refine(
    (ids) => new Set(ids).size === ids.length,
    { message: "Duplicate students are not allowed." },
  ),
  meetingUrl: z.string().url().max(2048).refine(
    (value) => {
      try {
        const url = new URL(value);
        return url.protocol === "https:" &&
          url.hostname === "meet.google.com" &&
          url.port === "" && url.username === "" &&
          url.password === "" && url.hash === "" &&
          /^\/[a-z]{3}-[a-z]{4}-[a-z]{3}\/?$/i.test(url.pathname);
      } catch {
        return false;
      }
    },
    { message: "Enter a valid HTTPS Google Meet URL." },
  ),
}).superRefine((lesson, context) => {
  if (!isValidLessonCapacity(lesson.kind, lesson.capacity)) {
    context.addIssue({
      code: "custom",
      path: ["capacity"],
      message: "Lesson capacity is invalid for its type.",
    });
  }
  if (lesson.kind === "INDIVIDUAL" && lesson.studentIds.length !== 1) {
    context.addIssue({
      code: "custom",
      path: ["studentIds"],
      message: "An individual lesson requires exactly one student.",
    });
  }
  if (lesson.kind === "GROUP" && lesson.studentIds.length > lesson.capacity) {
    context.addIssue({
      code: "custom",
      path: ["studentIds"],
      message: "Selected students exceed lesson capacity.",
    });
  }
});

export const lessonRevisionSchema = z.object({
  lessonId: lessonIdSchema,
  revision: revisionSchema,
});

export const declineLessonBookingSchema = z.object({
  bookingId: bookingIdSchema,
  reason: z.string().trim().min(1, "A decline reason is required.").max(1000),
});

export const bookingIdInputSchema = z.object({
  bookingId: bookingIdSchema,
});

export const notifyStudentAbsenceSchema = z.object({
  bookingId: bookingIdSchema,
  reason: z.enum(ABSENCE_REASON_VALUES),
  details: z.string().trim().max(ABSENCE_DETAILS_MAX_LENGTH).optional(),
});

export const lessonIdInputSchema = z.object({
  lessonId: lessonIdSchema,
});

export const studentBookingSlotSchema = z.object({
  startsAt: instantSchema,
  // Optional for existing callers; the review flow sends both to reject stale selections.
  expectedTeacherId: z.string().min(1).max(200).optional(),
  expectedEndsAt: instantSchema.optional(),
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
