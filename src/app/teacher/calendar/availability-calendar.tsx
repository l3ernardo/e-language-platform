
"use client";

import {
  useCallback,
  useRef,
  useState,
} from "react";

import { CalendarLegend } from "./calendar-legend";

import { useRouter } from "next/navigation";

import {
  loadTeachingCalendarRange,
} from "@/app/teacher/calendar/lesson-actions";

import {
  WorkspaceCalendar,
  type VisibleCalendarRange,
  type WorkspaceCalendarEvent,
} from "@/components/calendar/workspace-calendar";

export function AvailabilityCalendar({
  timeZone: initialTimeZone,
}: {
  timeZone: string;
}) {
  const router = useRouter();

  const [timeZone, setTimeZone] =
    useState(initialTimeZone);

  const [events, setEvents] =
    useState<WorkspaceCalendarEvent[]>([]);

  const [isLoading, setIsLoading] =
    useState(true);

  const [errorMessage, setErrorMessage] =
    useState<string | null>(null);

  const requestSequence = useRef(0);

  const loadRange = useCallback(
    async (range: VisibleCalendarRange) => {
      const requestId =
        requestSequence.current + 1;

      requestSequence.current = requestId;

      setIsLoading(true);
      setErrorMessage(null);

      try {
        const result =
          await loadTeachingCalendarRange(range);

        if (
          requestSequence.current !== requestId
        ) {
          return;
        }

        if (!result.timeZone) {
          setEvents([]);

          setErrorMessage(
            "A time zone is no longer configured. Refresh and configure availability.",
          );

          return;
        }

        setTimeZone(result.timeZone);
        setEvents(result.events);
      } catch {
        if (
          requestSequence.current === requestId
        ) {
          setEvents([]);

          setErrorMessage(
            "Calendar data could not be loaded. Refresh and try again.",
          );
        }
      } finally {
        if (
          requestSequence.current === requestId
        ) {
          setIsLoading(false);
        }
      }
    },
    [],
  );

  const handleLessonClick = useCallback(
    (lessonId: string) => {
      router.push(
        `/teacher/calendar/lessons/${encodeURIComponent(lessonId)}`,
      );
    },
    [router],
  );

  return (
    <div className="min-w-0 space-y-4">
      {isLoading && (
        <p
          className="text-sm text-brand-muted dark:text-neutral-400"
          role="status"
        >
          Loading calendar...
        </p>
      )}

      {errorMessage && (
        <p
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
          role="alert"
        >
          {errorMessage}
        </p>
      )}

      {!isLoading &&
        !errorMessage &&
        events.length === 0 && (
          <p
            className="text-sm text-brand-muted dark:text-neutral-400"
            role="status"
          >
            No availability or lessons for the
            displayed dates.
          </p>
        )}

      <CalendarLegend />

      <WorkspaceCalendar
        events={events}
        onVisibleRangeChange={loadRange}
        onLessonClick={handleLessonClick}
        timeZone={timeZone}
      />
    </div>
  );
}
