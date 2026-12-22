
import { Temporal } from "temporal-polyfill";
import { availabilityCalendarPalette } from "@/components/calendar/calendar-presentation";

import type { AvailabilityWindow } from "@/lib/scheduling/availability-domain";

export type CalendarEvent = {
  id: string;
  title: string;
  start: string;
  end: string;
  allDay?: boolean;
  interactive: false;
  display?: "background";
  backgroundColor: string;
  borderColor: string;
  textColor: string;
  classNames: string[];
  extendedProps: {
    availabilitySource: "weekly" | "override" | "unavailable";
  };
};

export function mapAvailabilityToCalendarEvents(
  windows: AvailabilityWindow[],
  unavailableDates: string[],
): CalendarEvent[] {
  const availabilityEvents = windows.map((window) => ({
    id: `${window.date}:${window.source}:${window.start}:${window.end}`,
    title: "",
    start: window.start,
    end: window.end,
    display: "background" as const,
    interactive: false as const,
    ...availabilityCalendarPalette.configured,
    classNames: ["configured-availability"],
    extendedProps: {
      availabilitySource: window.source,
    },
  }));

  const unavailableEvents = unavailableDates.map((date) => ({
    id: `${date}:unavailable`,
    title: "Unavailable all day",
    start: date,
    end: Temporal.PlainDate.from(date)
      .add({ days: 1 })
      .toString(),
    allDay: true,
    display: "background" as const,
    interactive: false as const,
    ...availabilityCalendarPalette.unavailable,
    classNames: ["all-day-unavailable"],
    extendedProps: {
      availabilitySource: "unavailable" as const,
    },
  }));

  return [...availabilityEvents, ...unavailableEvents];
}
