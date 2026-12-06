
"use client";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import listPlugin from "@fullcalendar/react/list";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import "@fullcalendar/react/skeleton.css";

import styles from "./workspace-calendar.module.css";

export type WorkspaceCalendarEvent = {
  id: string;
  title: string;
  start: string;
  end: string;
  allDay?: boolean;
  backgroundColor?: string;
  borderColor?: string;
  textColor?: string;
  classNames?: string[];
  extendedProps?: Record<string, string>;
};

export type VisibleCalendarRange = {
  fromDate: string;
  toDateExclusive: string;
};

type WorkspaceCalendarProps = {
  events: WorkspaceCalendarEvent[];
  timeZone: string;
  onVisibleRangeChange: (
    range: VisibleCalendarRange,
  ) => void;
  onLessonClick?: (lessonId: string) => void;
};

export function WorkspaceCalendar({
  events,
  timeZone,
  onVisibleRangeChange,
  onLessonClick,
}: WorkspaceCalendarProps) {
  return (
    <div
      aria-label="Teaching calendar"
      className={styles.calendar}
      role="region"
    >
      <FullCalendar
        allDaySlot
        datesSet={({ startStr, endStr }) => {
          onVisibleRangeChange({
            fromDate: startStr.slice(0, 10),
            toDateExclusive: endStr.slice(0, 10),
          });
        }}
        editable={false}
        eventDisplay="block"
        events={events}
        eventClick={({ event }) => {
          const { eventType, lessonId } =
            event.extendedProps;

          if (
            eventType === "lesson" &&
            typeof lessonId === "string"
          ) {
            onLessonClick?.(lessonId);
          }
        }}
        headerToolbar={{
          left: "prev,next today",
          center: "title",
          right: "dayGridMonth,timeGridWeek,listWeek",
        }}
        height="auto"
        initialView="timeGridWeek"
        plugins={[
          dayGridPlugin,
          timeGridPlugin,
          listPlugin,
        ]}
        slotMaxTime="24:00:00"
        slotMinTime="00:00:00"
        timeZone={timeZone}
      />
    </div>
  );
}
