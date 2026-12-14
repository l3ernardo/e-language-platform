import { Temporal } from "temporal-polyfill";

export const AVAILABILITY_WEEKDAYS = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
] as const;

export type AvailabilityWeekday =
  (typeof AVAILABILITY_WEEKDAYS)[number];

export type AvailabilityInterval = {
  startMinute: number;
  endMinute: number;
};

export type WeeklyAvailabilityInterval = AvailabilityInterval & {
  dayOfWeek: AvailabilityWeekday;
};

export type AvailabilityDateOverride = {
  date: string;
  intervals: AvailabilityInterval[];
};

export type AvailabilityWindow = {
  date: string;
  start: string;
  end: string;
  source: "weekly" | "override";
};

const supportedTimeZones = new Set(
  Intl.supportedValuesOf("timeZone"),
);

export function canonicalizeIanaTimeZone(
  value: string,
): string | null {
  try {
    const timeZone = new Intl.DateTimeFormat("en-US", {
      timeZone: value,
    }).resolvedOptions().timeZone;

    return timeZone === "UTC" || supportedTimeZones.has(timeZone)
      ? timeZone
      : null;
  } catch {
    return null;
  }
}

export function validateAvailabilityIntervals(
  intervals: AvailabilityInterval[],
): boolean {
  const sorted = [...intervals].sort(
    (left, right) => left.startMinute - right.startMinute,
  );

  return sorted.every(
    (interval, index) =>
      Number.isInteger(interval.startMinute) &&
      Number.isInteger(interval.endMinute) &&
      interval.startMinute >= 0 &&
      interval.startMinute < interval.endMinute &&
      interval.endMinute <= 1440 &&
      (index === 0 ||
        sorted[index - 1].endMinute <= interval.startMinute),
  );
}

function getPossibleInstants(
  localDateTime: Temporal.PlainDateTime,
  timeZone: string,
): Temporal.Instant[] {
  const candidates = [
    localDateTime.toZonedDateTime(timeZone, {
      disambiguation: "earlier",
    }),
    localDateTime.toZonedDateTime(timeZone, {
      disambiguation: "later",
    }),
  ];

  const instants = candidates
    .filter((candidate) =>
      candidate.toPlainDateTime().equals(localDateTime),
    )
    .map((candidate) => candidate.toInstant());

  return instants.filter(
    (instant, index) =>
      instants.findIndex((other) => other.equals(instant)) === index,
  );
}

function getInstantWindowsForInterval(
  date: Temporal.PlainDate,
  interval: AvailabilityInterval,
  timeZone: string,
): Array<{ start: Temporal.Instant; end: Temporal.Instant }> {
  const windows: Array<{
    start: Temporal.Instant;
    end: Temporal.Instant;
  }> = [];

  for (
    let minute = interval.startMinute;
    minute < interval.endMinute;
    minute += 1
  ) {
    const localDateTime = date
      .toPlainDateTime()
      .add({ minutes: minute });

    for (const start of getPossibleInstants(localDateTime, timeZone)) {
      windows.push({
        start,
        end: start.add({ minutes: 1 }),
      });
    }
  }

  return windows.sort((left, right) =>
    Temporal.Instant.compare(left.start, right.start),
  );
}

function mergeInstantWindows(
  windows: Array<{ start: Temporal.Instant; end: Temporal.Instant }>,
): Array<{ start: Temporal.Instant; end: Temporal.Instant }> {
  const merged: Array<{
    start: Temporal.Instant;
    end: Temporal.Instant;
  }> = [];

  for (const window of windows) {
    const previous = merged.at(-1);

    if (
      previous &&
      Temporal.Instant.compare(previous.end, window.start) >= 0
    ) {
      if (Temporal.Instant.compare(window.end, previous.end) > 0) {
        previous.end = window.end;
      }
      continue;
    }

    merged.push({ ...window });
  }

  return merged;
}

export function calculateAvailabilityForRange({
  fromDate,
  toDateExclusive,
  timeZone,
  weeklyIntervals,
  dateOverrides,
}: {
  fromDate: string;
  toDateExclusive: string;
  timeZone: string;
  weeklyIntervals: WeeklyAvailabilityInterval[];
  dateOverrides: AvailabilityDateOverride[];
}): {
  windows: AvailabilityWindow[];
  unavailableDates: string[];
} {
  const canonicalTimeZone = canonicalizeIanaTimeZone(timeZone);

  if (!canonicalTimeZone) {
    throw new RangeError("A valid IANA time zone is required.");
  }

  if (
    !weeklyIntervals.every((interval) =>
      validateAvailabilityIntervals([
        {
          startMinute: interval.startMinute,
          endMinute: interval.endMinute,
        },
      ]),
    )
  ) {
    throw new RangeError("Availability intervals are invalid.");
  }

  const from = Temporal.PlainDate.from(fromDate);
  const to = Temporal.PlainDate.from(toDateExclusive);

  if (Temporal.PlainDate.compare(from, to) >= 0) {
    throw new RangeError("The availability range must be non-empty.");
  }

  const weeklyByDay = new Map<AvailabilityWeekday, AvailabilityInterval[]>();

  for (const interval of weeklyIntervals) {
    const intervals = weeklyByDay.get(interval.dayOfWeek) ?? [];
    intervals.push({
      startMinute: interval.startMinute,
      endMinute: interval.endMinute,
    });
    weeklyByDay.set(interval.dayOfWeek, intervals);
  }

  for (const intervals of weeklyByDay.values()) {
    if (!validateAvailabilityIntervals(intervals)) {
      throw new RangeError("Availability intervals overlap.");
    }
  }

  const overridesByDate = new Map(
    dateOverrides.map((override) => [override.date, override]),
  );
  const windows: AvailabilityWindow[] = [];
  const unavailableDates: string[] = [];

  for (
    let date = from;
    Temporal.PlainDate.compare(date, to) < 0;
    date = date.add({ days: 1 })
  ) {
    const dateString = date.toString();
    const override = overridesByDate.get(dateString);
    const intervals = override
      ? override.intervals
      : weeklyByDay.get(AVAILABILITY_WEEKDAYS[date.dayOfWeek - 1]) ?? [];

    if (override && intervals.length === 0) {
      unavailableDates.push(dateString);
      continue;
    }

    if (!validateAvailabilityIntervals(intervals)) {
      throw new RangeError("Availability intervals overlap.");
    }

    const instantWindows = mergeInstantWindows(
      intervals.flatMap((interval) =>
        getInstantWindowsForInterval(date, interval, canonicalTimeZone),
      ),
    );

    for (const window of instantWindows) {
      windows.push({
        date: dateString,
        start: window.start.toString({ smallestUnit: "minute" }),
        end: window.end.toString({ smallestUnit: "minute" }),
        source: override ? "override" : "weekly",
      });
    }
  }

  return { windows, unavailableDates };
}
