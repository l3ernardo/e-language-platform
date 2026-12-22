import { describe, expect, it } from "vitest";

import { mapAvailabilityToCalendarEvents } from "@/lib/scheduling/calendar-events";

describe("calendar event mapping", () => {
  it("labels configured intervals without implying a confirmed booking", () => {
    expect(
      mapAvailabilityToCalendarEvents(
        [
          {
            date: "2026-06-15",
            start: "2026-06-15T13:00Z",
            end: "2026-06-15T14:00Z",
            source: "weekly",
          },
        ],
        [],
      ),
    ).toMatchObject([
      {
        title: "",
        start: "2026-06-15T13:00Z",
        end: "2026-06-15T14:00Z",
        display: "background",
        interactive: false,
        extendedProps: { availabilitySource: "weekly" },
      },
    ]);
  });

  it("marks all-day unavailable overrides distinctly", () => {
    expect(mapAvailabilityToCalendarEvents([], ["2026-03-08"])).toMatchObject([
      {
        title: "Unavailable all day",
        start: "2026-03-08",
        end: "2026-03-09",
        allDay: true,
        display: "background",
        interactive: false,
        extendedProps: { availabilitySource: "unavailable" },
      },
    ]);
  });
});
