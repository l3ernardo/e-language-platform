import { Temporal } from "temporal-polyfill";

export type DashboardGreeting = {
  greeting: string;
  localDate: string | null;
};

export function getFirstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? "";
}

export function getDashboardGreeting(
  name: string,
  timeZone: string | null,
  now: Date = new Date(),
): DashboardGreeting {
  const firstName = getFirstName(name);
  const suffix = firstName ? `, ${firstName}` : "";

  const fallback: DashboardGreeting = {
    greeting: `Welcome${suffix}!`,
    localDate: null,
  };

  if (!timeZone) {
    return fallback;
  }

  let hour: number;
  let localDate: string;

  try {
    const hourFormatter = new Intl.DateTimeFormat(
      "en-US",
      {
        timeZone,
        hour: "numeric",
        hourCycle: "h23",
      },
    );

    const hourPart = hourFormatter
      .formatToParts(now)
      .find((part) => part.type === "hour");

    if (!hourPart) {
      return fallback;
    }

    hour = Number(hourPart.value);

    if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
      return fallback;
    }

    localDate = new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    }).format(now);
  } catch (error) {
    if (error instanceof RangeError) {
      return fallback;
    }

    throw error;
  }

  let greeting: string;

  if (hour < 5) {
    greeting = `Up late${suffix}?`;
  } else if (hour < 12) {
    greeting = `Good morning${suffix}`;
  } else if (hour < 18) {
    greeting = `Good afternoon${suffix}`;
  } else {
    greeting = `Good evening${suffix}`;
  }

  return {
    greeting,
    localDate,
  };
}

export function getLocalDayRange(
  timeZone: string,
  now: Date = new Date(),
): {
  start: Date;
  end: Date;
} {
  const localDate = Temporal.Instant
    .fromEpochMilliseconds(now.getTime())
    .toZonedDateTimeISO(timeZone)
    .toPlainDate();

  const start = localDate
    .toZonedDateTime(timeZone)
    .toInstant();

  const end = localDate
    .add({ days: 1 })
    .toZonedDateTime(timeZone)
    .toInstant();

  return {
    start: new Date(start.epochMilliseconds),
    end: new Date(end.epochMilliseconds),
  };
}