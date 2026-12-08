
import type { TeacherCalendarLesson } from "@/lib/booking/lesson-queries";
import type { WorkspaceCalendarEvent } from "@/components/calendar/workspace-calendar";

const lessonStyle = {
  backgroundColor: "#2563EB",
  borderColor: "#1D4ED8",
  textColor: "#FFFFFF",
};

const lessonStatusLabels = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
};

export function mapLessonsToCalendarEvents(
  lessons: TeacherCalendarLesson[],
): WorkspaceCalendarEvent[] {
  return lessons.map((lesson) => {
    const statusLabel = lessonStatusLabels[lesson.status];

    return {
      id: `lesson-${lesson.id}`,
      title: `${lesson.title} · ${statusLabel} · ${lesson.confirmedCount}/${lesson.capacity}`,
      start: lesson.startsAt,
      end: lesson.endsAt,
      allDay: false,
      ...lessonStyle,
      extendedProps: {
        eventType: "lesson",
        lessonId: lesson.id,
        status: lesson.status,
        kind: lesson.kind,
      },
    };
  });
}
