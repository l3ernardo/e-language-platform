
"use server";

import { revalidatePath } from "next/cache";

import {
  requestLessonBooking,
  requestStudentBookingSlot,
  cancelBookingAsStudent,
  notifyAbsenceAsStudent,
} from "@/lib/booking/booking-service";
import { getStudentBookableAvailability } from "@/lib/booking/student-booking-availability";

function revalidateBookingViews() {
  revalidatePath("/student");
  revalidatePath("/student/lessons");
  revalidatePath("/student/lessons/[lessonId]", "page");
  revalidatePath("/student/lessons/[lessonId]/manage", "page");
  revalidatePath("/student/lessons/[lessonId]/manage/cancel", "page");
  revalidatePath("/student/lessons/[lessonId]/manage/absence", "page");

  revalidatePath("/teacher");
  revalidatePath("/teacher/calendar");
  revalidatePath(
    "/teacher/calendar/lessons/[lessonId]",
    "page",
  );
}

export async function loadStudentBookingAvailability() {
  return getStudentBookableAvailability();
}

export async function submitStudentBookingSlot(input: unknown) {
  const result = await requestStudentBookingSlot(input);
  if (result.success) revalidateBookingViews();
  return result;
}

export async function requestStudentLessonBooking(
  input: unknown,
) {
  const result = await requestLessonBooking(input);

  if (result.success) {
    revalidateBookingViews();
  }

  return result;
}

export async function cancelStudentLessonBooking(
  input: unknown,
) {
  const result = await cancelBookingAsStudent(input);

  if (result.success) {
    revalidateBookingViews();
  }

  return result;
}


export async function notifyStudentLessonAbsence(input: unknown) {
  const result = await notifyAbsenceAsStudent(input);
  if (result.success) revalidateBookingViews();
  return result;
}
