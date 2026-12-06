import { z } from "zod";
import { Temporal } from "temporal-polyfill";

import {
  AVAILABILITY_WEEKDAYS,
  canonicalizeIanaTimeZone,
  validateAvailabilityIntervals,
} from "@/lib/scheduling/availability-domain";

export const availabilityIntervalSchema = z
  .object({
    startMinute: z.number().int().min(0).max(1439),
    endMinute: z.number().int().min(1).max(1440),
  })
  .refine((interval) => interval.startMinute < interval.endMinute, {
    message: "End time must be after start time.",
  });

const availabilityIntervalsSchema = z
  .array(availabilityIntervalSchema)
  .superRefine((intervals, context) => {
    if (!validateAvailabilityIntervals(intervals)) {
      context.addIssue({
        code: "custom",
        message: "Availability intervals cannot overlap.",
      });
    }
  });

export const weeklyAvailabilitySchema = z
  .array(
    z.object({
      dayOfWeek: z.enum(AVAILABILITY_WEEKDAYS),
      intervals: availabilityIntervalsSchema,
    }),
  )
  .length(AVAILABILITY_WEEKDAYS.length)
  .superRefine((days, context) => {
    const seenDays = new Set<string>();

    days.forEach((day, index) => {
      if (seenDays.has(day.dayOfWeek)) {
        context.addIssue({
          code: "custom",
          message: "Each weekday must appear exactly once.",
          path: [index, "dayOfWeek"],
        });
      }
      seenDays.add(day.dayOfWeek);
    });
  });

export const availabilityDateOverrideSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine(isValidPlainDate, "Enter a valid calendar date."),
  intervals: availabilityIntervalsSchema,
});

export const timeZoneSchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .transform((value, context) => {
    const timeZone = canonicalizeIanaTimeZone(value);

    if (!timeZone) {
      context.addIssue({
        code: "custom",
        message: "Select a supported IANA time zone.",
      });
      return z.NEVER;
    }

    return timeZone;
  });

export const schedulingRevisionSchema = z
  .number()
  .int()
  .nonnegative()
  .max(Number.MAX_SAFE_INTEGER);

export const schedulingTimeZoneMutationSchema = z.object({
  timeZone: timeZoneSchema,
  revision: schedulingRevisionSchema,
});

export const availabilityRangeSchema = z
  .object({
    fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    toDateExclusive: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  })
  .refine(isValidAvailabilityRange, "The calendar range must be within 62 days.");

function isValidPlainDate(value: string): boolean {
  try {
    return Temporal.PlainDate.from(value).toString() === value;
  } catch {
    return false;
  }
}

function isValidAvailabilityRange({
  fromDate,
  toDateExclusive,
}: {
  fromDate: string;
  toDateExclusive: string;
}): boolean {
  try {
    const from = Temporal.PlainDate.from(fromDate);
    const to = Temporal.PlainDate.from(toDateExclusive);
    const rangeDays = from.until(to, { largestUnit: "day" }).days;

    return rangeDays > 0 && rangeDays <= 62;
  } catch {
    return false;
  }
}
