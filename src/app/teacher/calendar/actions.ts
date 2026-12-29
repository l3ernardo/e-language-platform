"use server";

import { revalidatePath } from "next/cache";

import {
  deleteAvailabilityDateOverride,
  getAvailabilityCalendarData,
  saveAvailabilityDateOverride,
  saveSchedulingTimeZone,
  saveIndividualLessonDuration,
  saveWeeklyAvailability,
} from "@/lib/scheduling/availability-service";

function revalidateCalendarRoutes() {
  revalidatePath("/teacher/calendar");
  revalidatePath("/teacher/calendar/availability");
}

export async function loadAvailabilityCalendarRange(input: unknown) {
  return getAvailabilityCalendarData(input);
}

export async function saveAvailabilityTimeZone(input: unknown) {
  const result = await saveSchedulingTimeZone(input);

  if (result.success) {
    revalidateCalendarRoutes();
  }

  return result;
}

export async function saveTeacherIndividualLessonDuration(input: unknown) {
  const result = await saveIndividualLessonDuration(input);

  if (result.success) {
    revalidateCalendarRoutes();
  }

  return result;
}

export async function saveWeeklyAvailabilitySchedule(input: unknown) {
  const result = await saveWeeklyAvailability(input);

  if (result.success) {
    revalidateCalendarRoutes();
  }

  return result;
}

export async function saveDateOverride(input: unknown) {
  const result = await saveAvailabilityDateOverride(input);

  if (result.success) {
    revalidateCalendarRoutes();
  }

  return result;
}

export async function removeDateOverride(input: unknown) {
  const result = await deleteAvailabilityDateOverride(input);

  if (result.success) {
    revalidateCalendarRoutes();
  }

  return result;
}
