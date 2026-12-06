
import type { TeacherCalendarLesson } from "@/lib/booking/lesson-queries";
import type { WorkspaceCalendarEvent } from "@/components/calendar/workspace-calendar";

const lessonStyles = {
  DRAFT: {
    label: "Draft",
    backgroundColor: "#64748b",
    borderColor: "#475569",
    textColor: "#ffffff",
  },
  PUBLISHED: {
    label: "Published",
    backgroundColor: "#2563eb",
    borderColor: "#1d4ed8",
    textColor: "#ffffff",
  },
  CANCELLED: {
    label: "Cancelled",
    backgroundColor: "#991b1b",
    borderColor: "#7f1d1d",
    textColor: "#ffffff",
  },
  COMPLETED: {
    label: "Completed",
    backgroundColor: "#047857",
    borderColor: "#065f46",
    textColor: "#ffffff",
  },
};

export function mapLessonsToCalendarEvents(
  lessons: TeacherCalendarLesson[],
): WorkspaceCalendarEvent[] {
  return lessons.map((lesson) => {
    const style = lessonStyles[lesson.status];

    return {
      id: `lesson-${lesson.id}`,
      title: `${lesson.title} · ${style.label} · ${lesson.confirmedCount}/${lesson.capacity}`,
      start: lesson.startsAt,
      end: lesson.endsAt,
      allDay: false,
      backgroundColor: style.backgroundColor,
      borderColor: style.borderColor,
      textColor: style.textColor,
      extendedProps: {
        eventType: "lesson",
        lessonId: lesson.id,
        status: lesson.status,
        kind: lesson.kind,
      },
    };
  });
}
