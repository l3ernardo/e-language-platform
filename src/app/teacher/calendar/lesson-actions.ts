
"use server";

import { revalidatePath } from "next/cache";
import { Temporal } from "temporal-polyfill";

import {
  assignLessonStudents,
  createLesson,
  createConfirmedLesson,
  publishLesson,
  confirmLessonBooking,
  declineLessonBooking,
  reviewLessonAbsence,
} from "@/lib/booking/booking-service";

import {
  getTeacherLessons,
} from "@/lib/booking/lesson-queries";
import { updateLessonAttendance } from "@/lib/booking/attendance-service";

import {
  mapLessonsToCalendarEvents,
} from "@/lib/booking/lesson-calendar-events";

import {
  getAvailabilityCalendarData,
} from "@/lib/scheduling/availability-service";

import type {
  VisibleCalendarRange,
} from "@/components/calendar/workspace-calendar";

import {
  configureLessonMeeting,
  removeLessonMeeting,
} from "@/lib/meetings/meeting-service";

export async function loadTeacherCalendarLessons(
  input: unknown,
) {
  return getTeacherLessons(input);
}

export async function loadTeachingCalendarRange(
  input: VisibleCalendarRange,
) {
  const availability =
    await getAvailabilityCalendarData(input);

  if (!availability.timeZone) {
    return {
      timeZone: null,
      events: [],
    };
  }

  const timeZone = availability.timeZone;

  const startsAt = Temporal.PlainDate.from(
    input.fromDate,
  )
    .toZonedDateTime(timeZone)
    .toInstant()
    .toString();

  const endsAt = Temporal.PlainDate.from(
    input.toDateExclusive,
  )
    .toZonedDateTime(timeZone)
    .toInstant()
    .toString();

  const lessons = await getTeacherLessons({
    start: startsAt,
    end: endsAt,
  });

  return {
    timeZone,
    events: [
      ...availability.events,
      ...mapLessonsToCalendarEvents(lessons),
    ],
  };
}

export async function createTeacherConfirmedLesson(input: unknown) {
  const result = await createConfirmedLesson(input);
  if (result.success) {
    revalidatePath("/student/lessons", "layout");
    revalidatePath("/teacher/calendar", "layout");
    revalidatePath(`/teacher/calendar/lessons/${result.data.lessonId}`);
  }
  return result;
}

export async function createTeacherLesson(
  input: unknown,
) {
  const result = await createLesson(input);

  if (result.success) {
    revalidatePath("/teacher/calendar");
  }

  return result;
}

export async function publishTeacherLesson(
  input: unknown,
) {
  const result = await publishLesson(input);

  if (result.success) {
    revalidatePath("/student/lessons", "layout");
    revalidatePath("/teacher/calendar");

    revalidatePath(
      `/teacher/calendar/lessons/${result.data.lessonId}`,
    );
  }

  return result;
}

export async function confirmTeacherBooking(
  input: unknown,
) {
  const result = await confirmLessonBooking(input);

  if (result.success) {
    revalidatePath("/student/lessons", "layout");
    revalidatePath("/teacher/calendar", "layout");
  }

  return result;
}

export async function declineTeacherBooking(
  input: unknown,
) {
  const result = await declineLessonBooking(input);

  if (result.success) {
    revalidatePath("/student/lessons", "layout");
    revalidatePath("/teacher/calendar", "layout");
  }

  return result;
}

export async function recordTeacherLessonAttendance(input: unknown) {
  const result = await updateLessonAttendance(input);

  if (result.success) {
    revalidatePath("/student/lessons", "layout");
    revalidatePath("/teacher/calendar", "layout");
  }

  return result;
}

export async function submitTeacherAbsenceReview(input: unknown) {
  const result = await reviewLessonAbsence(input);

  if (result.success) {
    const studentClass = `/student/lessons/${result.data.lessonId}`;
    revalidatePath("/student/lessons", "layout");
    revalidatePath("/student/lessons");
    revalidatePath(studentClass);
    revalidatePath(studentClass + "/manage");
    revalidatePath(studentClass + "/manage/absence");
    revalidatePath("/teacher/calendar", "layout");
    revalidatePath("/teacher/calendar/lessons/" + result.data.lessonId);
    revalidatePath("/teacher");
  }

  return result;
}

export async function assignTeacherLessonStudents(
  input: unknown,
) {
  const result = await assignLessonStudents(input);

  if (result.success) {
    revalidatePath("/student/lessons", "layout");
    revalidatePath("/teacher/calendar");

    revalidatePath(
      `/teacher/calendar/lessons/${result.data.lessonId}`,
    );
  }

  return result;
}

export async function configureTeacherLessonMeeting(
  input: unknown,
) {
  const result = await configureLessonMeeting(input);

  if (result.success) {
    revalidatePath("/student/lessons", "layout");
    revalidatePath("/teacher/calendar", "layout");
  }

  return result;
}

export async function removeTeacherLessonMeeting(
  input: unknown,
) {
  const result = await removeLessonMeeting(input);

  if (result.success) {
    revalidatePath("/student/lessons", "layout");
    revalidatePath("/teacher/calendar", "layout");
  }

  return result;
}