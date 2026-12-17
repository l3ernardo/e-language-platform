import type { TeacherCalendarLesson } from "@/lib/booking/lesson-queries";
import type { WorkspaceCalendarEvent } from "@/components/calendar/workspace-calendar";

const statusStyles = {
  RESERVED: { backgroundColor: "#2563EB", borderColor: "#1D4ED8", textColor: "#FFFFFF" },
  CONFIRMED: { backgroundColor: "#16A34A", borderColor: "#15803D", textColor: "#FFFFFF" },
  CANCELLED: { backgroundColor: "#DC2626", borderColor: "#B91C1C", textColor: "#FFFFFF" },
  COMPLETED: { backgroundColor: "#6B7280", borderColor: "#4B5563", textColor: "#FFFFFF" },
} as const;

export function mapLessonsToCalendarEvents(
  lessons: TeacherCalendarLesson[],
): WorkspaceCalendarEvent[] {
  return lessons.map((lesson) => {
    const statusLabel =
      lesson.status === "CANCELLED"
        ? "Cancelled"
        : lesson.status === "COMPLETED"
          ? "Completed"
          : lesson.status === "DRAFT"
            ? "Draft"
            : lesson.requestedCount > 0
              ? "Reserved"
              : "Confirmed";

    const statusStyle =
      statusLabel === "Cancelled"
        ? statusStyles.CANCELLED
        : statusLabel === "Completed"
          ? statusStyles.COMPLETED
          : statusLabel === "Confirmed"
            ? statusStyles.CONFIRMED
            : statusStyles.RESERVED;

    return {
      id: `lesson-${lesson.id}`,
      title: lesson.title,
      start: lesson.startsAt,
      end: lesson.endsAt,
      allDay: false,
      ...statusStyle,
      extendedProps: {
        eventType: "lesson",
        lessonId: lesson.id,
        status: lesson.status,
        statusLabel,
        bookingSummary: `${lesson.confirmedCount}/${lesson.capacity}`,
        kind: lesson.kind,
      },
    };
  });
}
