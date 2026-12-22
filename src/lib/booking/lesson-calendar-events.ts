import type { TeacherCalendarLesson } from "@/lib/booking/lesson-queries";
import type { WorkspaceCalendarEvent } from "@/components/calendar/workspace-calendar";

import { lessonCalendarPalette } from "@/components/calendar/calendar-presentation";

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

    return {
      id: `lesson-${lesson.id}`,
      title: lesson.title,
      start: lesson.startsAt,
      end: lesson.endsAt,
      allDay: false,
      interactive: true,
      ...lessonCalendarPalette[statusLabel],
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
