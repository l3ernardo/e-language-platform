import { Temporal } from "temporal-polyfill";

import type { AvailabilityWindow } from "@/lib/scheduling/availability-domain";

export type CalendarEvent = {
  id: string;
  title: string;
  start: string;
  end: string;
  allDay?: boolean;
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
    title: "Configured availability",
    start: window.start,
    end: window.end,
    backgroundColor: "#0f766e",
    borderColor: "#0f766e",
    textColor: "#ffffff",
    classNames: ["configured-availability"],
    extendedProps: {
      availabilitySource: window.source,
    },
  }));

  const unavailableEvents = unavailableDates.map((date) => ({
    id: `${date}:unavailable`,
    title: "Unavailable all day",
    start: date,
    end: Temporal.PlainDate.from(date).add({ days: 1 }).toString(),
    allDay: true,
    backgroundColor: "#737373",
    borderColor: "#737373",
    textColor: "#ffffff",
    classNames: ["all-day-unavailable"],
    extendedProps: {
      availabilitySource: "unavailable" as const,
    },
  }));

  return [...availabilityEvents, ...unavailableEvents];
}
