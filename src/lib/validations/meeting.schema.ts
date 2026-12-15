
import { z } from "zod";

const GOOGLE_MEET_HOSTNAME = "meet.google.com";
const GOOGLE_MEET_PATH_PATTERN = /^\/[a-z]{3}-[a-z]{4}-[a-z]{3}\/?$/i;

export const googleMeetUrlSchema = z
  .string()
  .trim()
  .min(1, "Enter a Google Meet URL.")
  .max(2048, "The meeting URL is too long.")
  .transform((value, context) => {
    let url: URL;

    try {
      url = new URL(value);
    } catch {
      context.addIssue({
        code: "custom",
        message: "Enter a valid Google Meet URL.",
      });
      return z.NEVER;
    }

    if (
      url.protocol !== "https:" ||
      url.hostname !== GOOGLE_MEET_HOSTNAME ||
      url.port !== "" ||
      url.username !== "" ||
      url.password !== "" ||
      url.hash !== "" ||
      !GOOGLE_MEET_PATH_PATTERN.test(url.pathname)
    ) {
      context.addIssue({
        code: "custom",
        message: "Enter a valid HTTPS Google Meet meeting URL.",
      });
      return z.NEVER;
    }

    return url.toString();
  });

  const lessonIdSchema = z.string().uuid();

const revisionSchema = z
  .number()
  .int()
  .nonnegative()
  .max(Number.MAX_SAFE_INTEGER);

export const configureLessonMeetingSchema = z.object({
  lessonId: lessonIdSchema,
  meetingUrl: googleMeetUrlSchema,
  revision: revisionSchema,
});

export const removeLessonMeetingSchema = z.object({
  lessonId: lessonIdSchema,
  revision: revisionSchema,
});