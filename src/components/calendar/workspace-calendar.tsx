
"use client";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import listPlugin from "@fullcalendar/react/list";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import breezyThemePlugin from "@fullcalendar/react/themes/breezy";

import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/breezy/theme.css";
import "@fullcalendar/react/themes/breezy/palettes/indigo.css";

import styles from "./workspace-calendar.module.css";

export type WorkspaceCalendarEvent = {
  id: string;
  title: string;
  start: string;
  end: string;
  allDay?: boolean;
  display?: "background";
  interactive?: boolean;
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
      aria-label="Teaching schedule"
      className={styles.calendar}
      role="region"
    >
      <FullCalendar
        allDaySlot
        toolbarClass={styles.toolbar}
        toolbarTitleClass={styles.toolbarTitle}
        buttonClass={({ isSelected }) => isSelected ? `${styles.button} ${styles.selectedButton}` : styles.button}
        dayHeaderClass={styles.dayHeader}
        dayCellClass={styles.dayCell}
        dayLaneClass={styles.dayLane}
        datesSet={({ startStr, endStr }) => {
          onVisibleRangeChange({
            fromDate: startStr.slice(0, 10),
            toDateExclusive: endStr.slice(0, 10),
          });
        }}
        editable={false}
        buttons={{ today: { text: "Today" }, dayGridMonth: { text: "Month" }, timeGridWeek: { text: "Week" }, listWeek: { text: "Agenda" } }}
        eventDisplay="block"
        events={events}
        eventContent={({ event, timeText }) => {
          const { eventType, statusLabel, bookingSummary } =
            event.extendedProps;

          if (eventType !== "lesson") {
            return (
              <div className={styles.defaultEventContent}>
                {timeText && (
                  <span className={styles.eventTime}>
                    {timeText}
                  </span>
                )}
                <span>{event.title}</span>
              </div>
            );
          }

          return (
            <div className={styles.lessonEventContent}>
              {timeText && (
                <span className={styles.eventTime}>
                  {timeText}
                </span>
              )}

              <span className={styles.lessonTitle}>
                {event.title}
              </span>

              <div className={styles.lessonMetadata}>
                {typeof statusLabel === "string" && (
                  <span className={styles.lessonStatus}>
                    {statusLabel}
                  </span>
                )}

                {typeof bookingSummary === "string" && (
                  <span className={styles.lessonBookings}>
                    {bookingSummary}
                  </span>
                )}
              </div>
            </div>
          );
        }}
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
          breezyThemePlugin,
          dayGridPlugin,
          timeGridPlugin,
          listPlugin,
        ]}
        scrollTime="08:00:00"
        slotMinTime="07:00:00"
        slotMaxTime="22:00:00"
        timeZone={timeZone}
      />
    </div>
  );
}
