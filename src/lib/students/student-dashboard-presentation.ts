import type { StudentAssignmentListItemDto } from "@/modules/assignments/application/dto/assignment-dto";

type DashboardAssignment = Pick<StudentAssignmentListItemDto, "id" | "capsuleTitle" | "status" | "assignedAt"> & {
  progress: Pick<StudentAssignmentListItemDto["progress"], "state">;
};

export function selectContinueLearning(assignments: readonly DashboardAssignment[]) {
  const selected = assignments
    .filter(item => item.status === "ACTIVE" && item.progress.state !== "COMPLETED")
    .sort((a, b) =>
      Number(b.progress.state === "IN_PROGRESS") - Number(a.progress.state === "IN_PROGRESS") ||
      b.assignedAt.getTime() - a.assignedAt.getTime() ||
      a.id.localeCompare(b.id),
    )[0];
  return selected ? { title: selected.capsuleTitle, id: selected.id } : null;
}

function isValidTimeZone(value: string | null): value is string {
  if (!value) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export function resolveStudentClassTimeZone(lessonTimeZone: string, studentTimeZone: string | null) {
  const local = isValidTimeZone(studentTimeZone);
  const timeZone = local ? studentTimeZone : isValidTimeZone(lessonTimeZone) ? lessonTimeZone : "UTC";
  return { timeZone, local };
}

export function formatStudentClassSchedule(
  lesson: { startsAt: string; endsAt: string; timeZone: string },
  studentTimeZone: string | null,
) {
  const { timeZone, local } = resolveStudentClassTimeZone(lesson.timeZone, studentTimeZone);
  const start = new Date(lesson.startsAt);
  const end = new Date(lesson.endsAt);
  const day = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "long", month: "long", day: "numeric" });
  const clock = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" });
  const endDay = day.format(end);
  const startDay = day.format(start);
  const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  // Include zone abbreviations if a DST transition makes wall-clock times ambiguous.
  const zonedClock = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit", timeZoneName: "short" });
  const zonePart = (date: Date) => zonedClock.formatToParts(date).find(part => part.type === "timeZoneName")?.value;
  const rangeClock = zonePart(start) === zonePart(end) ? clock : zonedClock;
  return {
    date: startDay,
    startTime: rangeClock.format(start),
    endTime: dayKey.format(start) === dayKey.format(end) ? rangeClock.format(end) : endDay + ", " + rangeClock.format(end),
    zoneLabel: local ? "Local time" : timeZone,
  };
}
