
"use server";

import { revalidatePath } from "next/cache";

import {
  requestLessonBooking,
  cancelBookingAsStudent,
} from "@/lib/booking/booking-service";

function revalidateBookingViews() {
  revalidatePath("/student");
  revalidatePath("/student/lessons");
  revalidatePath("/student/lessons/[lessonId]", "page");

  revalidatePath("/teacher");
  revalidatePath("/teacher/calendar");
  revalidatePath(
    "/teacher/calendar/lessons/[lessonId]",
    "page",
  );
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
