"use client";

import { useCallback, useRef, useState } from "react";

import { loadAvailabilityCalendarRange } from "@/app/teacher/calendar/actions";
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
  const [timeZone, setTimeZone] = useState(initialTimeZone);
  const [events, setEvents] = useState<WorkspaceCalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const requestSequence = useRef(0);

  const loadRange = useCallback(
    async (range: VisibleCalendarRange) => {
      const requestId = requestSequence.current + 1;
      requestSequence.current = requestId;
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const result = await loadAvailabilityCalendarRange(range);

        if (requestSequence.current !== requestId) {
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
        if (requestSequence.current === requestId) {
          setErrorMessage(
            "Calendar availability could not be loaded. Refresh and try again.",
          );
        }
      } finally {
        if (requestSequence.current === requestId) {
          setIsLoading(false);
        }
      }
    },
    [],
  );

  return (
    <div className="space-y-4">
      {isLoading ? (
        <p className="text-sm text-neutral-600 dark:text-neutral-400" role="status">
          Loading availability...
        </p>
      ) : null}
      {errorMessage ? (
        <p className="text-sm text-red-700 dark:text-red-300" role="alert">
          {errorMessage}
        </p>
      ) : null}
      {!isLoading && !errorMessage && events.length === 0 ? (
        <p
          className="text-sm text-neutral-600 dark:text-neutral-400"
          role="status"
        >
          No configured availability for the displayed dates.
        </p>
      ) : null}
      <WorkspaceCalendar
        events={events}
        onVisibleRangeChange={loadRange}
        timeZone={timeZone}
      />
    </div>
  );
}
