"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import {
  removeDateOverride,
  saveAvailabilityTimeZone,
  saveDateOverride,
  saveWeeklyAvailabilitySchedule,
} from "@/app/teacher/calendar/actions";
import {
  AVAILABILITY_WEEKDAYS,
  type AvailabilityInterval,
  type AvailabilityWeekday,
} from "@/lib/scheduling/availability-domain";

type EditableInterval = {
  startTime: string;
  endTime: string;
  endAtMidnight: boolean;
};

type EditorSettings = {
  timeZone: string | null;
  revision: number;
  weeklySchedule: Array<{
    dayOfWeek: AvailabilityWeekday;
    intervals: Array<{
      id: string;
      startMinute: number;
      endMinute: number;
    }>;
  }>;
  dateOverrides: Array<{
    date: string;
    intervals: Array<{
      id: string;
      startMinute: number;
      endMinute: number;
    }>;
  }>;
};

const DAY_LABELS: Record<AvailabilityWeekday, string> = {
  MONDAY: "Monday",
  TUESDAY: "Tuesday",
  WEDNESDAY: "Wednesday",
  THURSDAY: "Thursday",
  FRIDAY: "Friday",
  SATURDAY: "Saturday",
  SUNDAY: "Sunday",
};

function minuteToInput(minute: number): string {
  if (minute === 1440) {
    return "00:00";
  }

  const hour = Math.floor(minute / 60);
  const remainingMinutes = minute % 60;
  return `${String(hour).padStart(2, "0")}:${String(remainingMinutes).padStart(2, "0")}`;
}

function minuteToLabel(minute: number): string {
  return minute === 1440 ? "24:00" : minuteToInput(minute);
}

function minuteFromInput(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);

  if (!match) {
    return null;
  }

  return Number(match[1]) * 60 + Number(match[2]);
}

function toEditableIntervals(
  intervals: Array<{ startMinute: number; endMinute: number }>,
): EditableInterval[] {
  return intervals.map((interval) => ({
    startTime: minuteToInput(interval.startMinute),
    endTime: minuteToInput(interval.endMinute),
    endAtMidnight: interval.endMinute === 1440,
  }));
}

function toEditableWeek(settings: EditorSettings) {
  const intervalsForDay = (day: AvailabilityWeekday) =>
    toEditableIntervals(
      settings.weeklySchedule.find((item) => item.dayOfWeek === day)
        ?.intervals ?? [],
    );

  return {
    MONDAY: intervalsForDay("MONDAY"),
    TUESDAY: intervalsForDay("TUESDAY"),
    WEDNESDAY: intervalsForDay("WEDNESDAY"),
    THURSDAY: intervalsForDay("THURSDAY"),
    FRIDAY: intervalsForDay("FRIDAY"),
    SATURDAY: intervalsForDay("SATURDAY"),
    SUNDAY: intervalsForDay("SUNDAY"),
  };
}

function toIntervals(
  intervals: EditableInterval[],
): AvailabilityInterval[] | null {
  const parsed = intervals.map((interval) => {
    const startMinute = minuteFromInput(interval.startTime);
    const endMinute = interval.endAtMidnight
      ? 1440
      : minuteFromInput(interval.endTime);

    if (startMinute === null || endMinute === null) {
      return null;
    }

    return { startMinute, endMinute };
  });

  if (parsed.some((interval) => interval === null)) {
    return null;
  }

  const values = parsed.filter(
    (interval): interval is AvailabilityInterval => interval !== null,
  );

  if (values.length !== parsed.length) {
    return null;
  }
  const sorted = [...values].sort(
    (left, right) => left.startMinute - right.startMinute,
  );

  if (
    sorted.some(
      (interval, index) =>
        interval.startMinute >= interval.endMinute ||
        (index > 0 &&
          sorted[index - 1].endMinute > interval.startMinute),
    )
  ) {
    return null;
  }

  return values;
}

function formatTimeZoneLabel(timeZone: string): string {
  return timeZone.replaceAll("_", " ");
}

export function AvailabilityEditor({
  settings,
  timeZoneOptions,
}: {
  settings: EditorSettings;
  timeZoneOptions: string[];
}) {
  const router = useRouter();
  const [revision, setRevision] = useState(settings.revision);
  const [selectedTimeZone, setSelectedTimeZone] = useState(
    settings.timeZone ?? "",
  );
  const [weeklySchedule, setWeeklySchedule] = useState(toEditableWeek(settings));
  const [overrideDate, setOverrideDate] = useState("");
  const [overrideIntervals, setOverrideIntervals] = useState<
    EditableInterval[]
  >([
    { startTime: "09:00", endTime: "10:00", endAtMidnight: false },
  ]);
  const [allDayUnavailable, setAllDayUnavailable] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function showResult(
    result: { success: true; revision: number } | {
      success: false;
      message: string;
    },
  ): boolean {
    setStatusMessage(null);
    setErrorMessage(null);

    if (!result.success) {
      setErrorMessage(result.message);

      if ("reason" in result && result.reason === "STALE_REVISION") {
        router.refresh();
      }

      return false;
    }

    setRevision(result.revision);
    setStatusMessage("Availability settings saved.");
    router.refresh();
    return true;
  }

  async function handleTimeZoneSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setIsSaving(true);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const saved = await saveAvailabilityTimeZone({
        timeZone: selectedTimeZone,
        revision,
      });

      showResult(saved);
    } catch {
      setErrorMessage("The time zone could not be saved. Try again.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleWeeklySubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setIsSaving(true);
    setStatusMessage(null);
    setErrorMessage(null);

    const parsedSchedule = AVAILABILITY_WEEKDAYS.map((dayOfWeek) => ({
      dayOfWeek,
      intervals: toIntervals(weeklySchedule[dayOfWeek]),
    }));

    if (parsedSchedule.some((day) => day.intervals === null)) {
      setErrorMessage(
        "Check each time range. End times must follow start times, and intervals cannot overlap.",
      );
      setIsSaving(false);
      return;
    }

    try {
      const saved = await saveWeeklyAvailabilitySchedule({
        revision,
        weeklySchedule: parsedSchedule.map((day) => ({
          dayOfWeek: day.dayOfWeek,
          intervals: day.intervals ?? [],
        })),
      });

      showResult(saved);
    } catch {
      setErrorMessage("Weekly availability could not be saved. Try again.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleOverrideSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setIsSaving(true);
    setStatusMessage(null);
    setErrorMessage(null);

    const intervals = allDayUnavailable
      ? []
      : toIntervals(overrideIntervals);

    if (
      !overrideDate ||
      intervals === null ||
      (!allDayUnavailable && intervals.length === 0)
    ) {
      setErrorMessage(
        "Choose a valid date, add an interval, or select unavailable all day.",
      );
      setIsSaving(false);
      return;
    }

    try {
      const saved = await saveDateOverride({
        date: overrideDate,
        intervals,
        revision,
      });

      if (showResult(saved)) {
        setOverrideDate("");
        setOverrideIntervals([
          { startTime: "09:00", endTime: "10:00", endAtMidnight: false },
        ]);
        setAllDayUnavailable(false);
      }
    } catch {
      setErrorMessage("The date override could not be saved. Try again.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleOverrideDelete(date: string) {
    setIsSaving(true);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      showResult(await removeDateOverride({ date, revision }));
    } catch {
      setErrorMessage("The date override could not be removed. Try again.");
    } finally {
      setIsSaving(false);
    }
  }

  function suggestBrowserTimeZone() {
    const suggestion = Intl.DateTimeFormat().resolvedOptions().timeZone;

    if (!timeZoneOptions.includes(suggestion)) {
      setErrorMessage(
        "The browser time zone is not available in the supported IANA time-zone list.",
      );
      return;
    }

    setSelectedTimeZone(suggestion);
    setStatusMessage(
      `Browser suggestion selected: ${formatTimeZoneLabel(suggestion)}. Save to confirm.`,
    );
    setErrorMessage(null);
  }

  function updateInterval(
    dayOfWeek: AvailabilityWeekday,
    intervalIndex: number,
    field: keyof EditableInterval,
    value: string | boolean,
  ) {
    setWeeklySchedule((current) => ({
      ...current,
      [dayOfWeek]: current[dayOfWeek].map((interval, index) =>
        index === intervalIndex
          ? { ...interval, [field]: value }
          : interval,
      ),
    }));
  }

  function updateOverrideInterval(
    intervalIndex: number,
    field: keyof EditableInterval,
    value: string | boolean,
  ) {
    setOverrideIntervals((current) =>
      current.map((interval, index) =>
        index === intervalIndex
          ? { ...interval, [field]: value }
          : interval,
      ),
    );
  }

  const timeZoneChanged =
    Boolean(settings.timeZone) &&
    selectedTimeZone !== settings.timeZone;

  return (
    <div className="space-y-8">
      <section
        aria-labelledby="time-zone-heading"
        className="space-y-4 rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
      >
        <div>
          <h3
            className="text-lg font-semibold"
            id="time-zone-heading"
          >
            Time zone
          </h3>
          <p className="mt-1 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
            Recurring hours and date overrides use local wall-clock time in
            this zone.
          </p>
        </div>

        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={handleTimeZoneSubmit}
        >
          <div className="min-w-64 flex-1 space-y-1">
            <label
              className="block text-sm font-medium"
              htmlFor="scheduling-time-zone"
            >
              IANA time zone
            </label>
            <select
              className="min-h-11 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:border-neutral-700 dark:bg-neutral-950 dark:focus-visible:outline-neutral-100"
              id="scheduling-time-zone"
              onChange={(event) => setSelectedTimeZone(event.target.value)}
              required
              value={selectedTimeZone}
            >
              <option value="">Choose a time zone</option>
              {timeZoneOptions.map((timeZone) => (
                <option key={timeZone} value={timeZone}>
                  {formatTimeZoneLabel(timeZone)}
                </option>
              ))}
            </select>
          </div>
          <button
            className="min-h-11 rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-neutral-900 dark:focus-visible:outline-neutral-100"
            disabled={isSaving || !selectedTimeZone}
            type="submit"
          >
            {isSaving ? "Saving..." : "Save time zone"}
          </button>
          {!settings.timeZone ? (
            <button
              className="min-h-11 rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:border-neutral-700 dark:hover:bg-neutral-800 dark:focus-visible:outline-neutral-100"
              onClick={suggestBrowserTimeZone}
              type="button"
            >
              Suggest browser time zone
            </button>
          ) : null}
        </form>

        {timeZoneChanged ? (
          <p
            className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm leading-6 text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100"
            role="note"
          >
            Changing the time zone keeps your weekday, wall-clock hours, and
            override dates unchanged, but changes their corresponding UTC
            times. Review your availability after saving.
          </p>
        ) : null}
      </section>

      {settings.timeZone ? (
        <>
          <section
            aria-labelledby="weekly-availability-heading"
            className="space-y-5 rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
          >
            <div>
              <h3
                className="text-lg font-semibold"
                id="weekly-availability-heading"
              >
                Recurring weekly availability
              </h3>
              <p className="mt-1 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                Use separate intervals for breaks. Adjacent intervals are
                allowed; overlapping and cross-midnight intervals are not.
              </p>
            </div>

            <form className="space-y-5" onSubmit={handleWeeklySubmit}>
              <div className="space-y-4">
                {AVAILABILITY_WEEKDAYS.map((dayOfWeek) => (
                  <fieldset
                    className="space-y-3 rounded-md border border-neutral-200 p-4 dark:border-neutral-700"
                    key={dayOfWeek}
                  >
                    <legend className="px-1 text-sm font-semibold">
                      {DAY_LABELS[dayOfWeek]}
                    </legend>
                    {weeklySchedule[dayOfWeek].length === 0 ? (
                      <p className="text-sm text-neutral-600 dark:text-neutral-400">
                        No availability set for this day.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {weeklySchedule[dayOfWeek].map(
                          (interval, intervalIndex) => (
                            <div
                              className="flex flex-wrap items-end gap-3"
                              key={`${dayOfWeek}-${intervalIndex}`}
                            >
                              <TimeInput
                                id={`${dayOfWeek}-start-${intervalIndex}`}
                                label="Start time"
                                onChange={(value) =>
                                  updateInterval(
                                    dayOfWeek,
                                    intervalIndex,
                                    "startTime",
                                    value,
                                  )
                                }
                                value={interval.startTime}
                              />
                              <TimeInput
                                disabled={interval.endAtMidnight}
                                id={`${dayOfWeek}-end-${intervalIndex}`}
                                label={
                                  interval.endAtMidnight
                                    ? "End time (24:00)"
                                    : "End time"
                                }
                                onChange={(value) =>
                                  updateInterval(
                                    dayOfWeek,
                                    intervalIndex,
                                    "endTime",
                                    value,
                                  )
                                }
                                value={interval.endTime}
                              />
                              <label className="flex min-h-11 items-center gap-2 text-sm">
                                <input
                                  checked={interval.endAtMidnight}
                                  className="size-4 accent-neutral-900"
                                  onChange={(event) =>
                                    updateInterval(
                                      dayOfWeek,
                                      intervalIndex,
                                      "endAtMidnight",
                                      event.target.checked,
                                    )
                                  }
                                  type="checkbox"
                                />
                                Ends at midnight (24:00)
                              </label>
                              <button
                                aria-label={`Remove ${DAY_LABELS[dayOfWeek]} interval ${intervalIndex + 1}`}
                                className="min-h-11 rounded-md border border-neutral-300 px-3 text-sm hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:border-neutral-700 dark:hover:bg-neutral-800 dark:focus-visible:outline-neutral-100"
                                onClick={() =>
                                  setWeeklySchedule((current) => ({
                                    ...current,
                                    [dayOfWeek]: current[dayOfWeek].filter(
                                      (_, index) => index !== intervalIndex,
                                    ),
                                  }))
                                }
                                type="button"
                              >
                                Remove
                              </button>
                            </div>
                          ),
                        )}
                      </div>
                    )}
                    <button
                      className="min-h-11 rounded-md border border-neutral-300 px-3 text-sm hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:border-neutral-700 dark:hover:bg-neutral-800 dark:focus-visible:outline-neutral-100"
                      onClick={() =>
                        setWeeklySchedule((current) => ({
                          ...current,
                          [dayOfWeek]: [
                            ...current[dayOfWeek],
                            {
                              startTime: "09:00",
                              endTime: "10:00",
                              endAtMidnight: false,
                            },
                          ],
                        }))
                      }
                      type="button"
                    >
                      Add interval
                    </button>
                  </fieldset>
                ))}
              </div>
              <button
                className="min-h-11 rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-neutral-900 dark:focus-visible:outline-neutral-100"
                disabled={isSaving}
                type="submit"
              >
                {isSaving ? "Saving..." : "Save weekly schedule"}
              </button>
            </form>
          </section>

          <section
            aria-labelledby="date-overrides-heading"
            className="space-y-5 rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
          >
            <div>
              <h3
                className="text-lg font-semibold"
                id="date-overrides-heading"
              >
                Date-specific availability
              </h3>
              <p className="mt-1 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                An override replaces the entire weekly schedule for its date.
                It remains independent when weekly hours change.
              </p>
            </div>

            <form className="space-y-4" onSubmit={handleOverrideSubmit}>
              <div className="max-w-xs space-y-1">
                <label
                  className="block text-sm font-medium"
                  htmlFor="override-date"
                >
                  Date
                </label>
                <input
                  className="min-h-11 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:border-neutral-700 dark:bg-neutral-950 dark:focus-visible:outline-neutral-100"
                  id="override-date"
                  onChange={(event) => setOverrideDate(event.target.value)}
                  required
                  type="date"
                  value={overrideDate}
                />
              </div>

              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input
                  checked={allDayUnavailable}
                  className="size-4 accent-neutral-900"
                  onChange={(event) => {
                    setAllDayUnavailable(event.target.checked);
                    if (!event.target.checked && overrideIntervals.length === 0) {
                      setOverrideIntervals([
                        {
                          startTime: "09:00",
                          endTime: "10:00",
                          endAtMidnight: false,
                        },
                      ]);
                    }
                  }}
                  type="checkbox"
                />
                Unavailable all day
              </label>

              {!allDayUnavailable ? (
                <div className="space-y-3">
                  {overrideIntervals.map((interval, intervalIndex) => (
                    <div
                      className="flex flex-wrap items-end gap-3"
                      key={`override-${intervalIndex}`}
                    >
                      <TimeInput
                        id={`override-start-${intervalIndex}`}
                        label="Start time"
                        onChange={(value) =>
                          updateOverrideInterval(
                            intervalIndex,
                            "startTime",
                            value,
                          )
                        }
                        value={interval.startTime}
                      />
                      <TimeInput
                        disabled={interval.endAtMidnight}
                        id={`override-end-${intervalIndex}`}
                        label={
                          interval.endAtMidnight
                            ? "End time (24:00)"
                            : "End time"
                        }
                        onChange={(value) =>
                          updateOverrideInterval(
                            intervalIndex,
                            "endTime",
                            value,
                          )
                        }
                        value={interval.endTime}
                      />
                      <label className="flex min-h-11 items-center gap-2 text-sm">
                        <input
                          checked={interval.endAtMidnight}
                          className="size-4 accent-neutral-900"
                          onChange={(event) =>
                            updateOverrideInterval(
                              intervalIndex,
                              "endAtMidnight",
                              event.target.checked,
                            )
                          }
                          type="checkbox"
                        />
                        Ends at midnight (24:00)
                      </label>
                      <button
                        aria-label={`Remove date override interval ${intervalIndex + 1}`}
                        className="min-h-11 rounded-md border border-neutral-300 px-3 text-sm hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:border-neutral-700 dark:hover:bg-neutral-800 dark:focus-visible:outline-neutral-100"
                        onClick={() =>
                          setOverrideIntervals((current) =>
                            current.filter(
                              (_, index) => index !== intervalIndex,
                            ),
                          )
                        }
                        type="button"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  <button
                    className="min-h-11 rounded-md border border-neutral-300 px-3 text-sm hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:border-neutral-700 dark:hover:bg-neutral-800 dark:focus-visible:outline-neutral-100"
                    onClick={() =>
                      setOverrideIntervals((current) => [
                        ...current,
                        {
                          startTime: "09:00",
                          endTime: "10:00",
                          endAtMidnight: false,
                        },
                      ])
                    }
                    type="button"
                  >
                    Add interval
                  </button>
                </div>
              ) : null}

              <button
                className="min-h-11 rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-neutral-900 dark:focus-visible:outline-neutral-100"
                disabled={isSaving}
                type="submit"
              >
                {isSaving ? "Saving..." : "Save date override"}
              </button>
            </form>

            <div className="space-y-3 border-t border-neutral-200 pt-5 dark:border-neutral-800">
              <h4 className="text-sm font-semibold">Saved date overrides</h4>
              {settings.dateOverrides.length === 0 ? (
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  No date overrides have been configured.
                </p>
              ) : (
                <ul className="space-y-3">
                  {settings.dateOverrides.map((override) => (
                    <li
                      className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-neutral-200 p-3 dark:border-neutral-700"
                      key={override.date}
                    >
                      <div>
                        <time
                          className="text-sm font-medium"
                          dateTime={override.date}
                        >
                          {override.date}
                        </time>
                        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
                          {override.intervals.length === 0
                            ? "Unavailable all day"
                            : override.intervals
                                .map(
                                  (interval) =>
                                    `${minuteToLabel(interval.startMinute)}-${minuteToLabel(interval.endMinute)}`,
                                )
                                .join(", ")}
                        </p>
                      </div>
                      <button
                        aria-label={`Edit override for ${override.date}`}
                        className="min-h-11 rounded-md border border-neutral-300 px-3 text-sm hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 disabled:cursor-not-allowed disabled:opacity-60 dark:border-neutral-700 dark:hover:bg-neutral-800 dark:focus-visible:outline-neutral-100"
                        disabled={isSaving}
                        onClick={() => {
                          setOverrideDate(override.date);
                          setAllDayUnavailable(
                            override.intervals.length === 0,
                          );
                          setOverrideIntervals(
                            toEditableIntervals(override.intervals),
                          );
                        }}
                        type="button"
                      >
                        Edit
                      </button>
                      <button
                        className="min-h-11 rounded-md border border-neutral-300 px-3 text-sm hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 disabled:cursor-not-allowed disabled:opacity-60 dark:border-neutral-700 dark:hover:bg-neutral-800 dark:focus-visible:outline-neutral-100"
                        disabled={isSaving}
                        onClick={() => void handleOverrideDelete(override.date)}
                        type="button"
                      >
                        Remove override
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </>
      ) : (
        <section
          aria-labelledby="configure-time-zone-heading"
          className="rounded-lg border border-dashed border-neutral-300 p-6 dark:border-neutral-700"
        >
          <h3
            className="font-semibold"
            id="configure-time-zone-heading"
          >
            Confirm a time zone before editing availability
          </h3>
          <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
            Once saved, this time zone will define the local dates and
            wall-clock hours for your schedule.
          </p>
        </section>
      )}

      {statusMessage ? (
        <p className="text-sm text-emerald-800 dark:text-emerald-300" role="status">
          {statusMessage}
        </p>
      ) : null}
      {errorMessage ? (
        <p className="text-sm text-red-700 dark:text-red-300" role="alert">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}

function TimeInput({
  disabled = false,
  id,
  label,
  onChange,
  value,
}: {
  disabled?: boolean;
  id: string;
  label: string;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <div className="w-full max-w-48 space-y-1">
      <label className="block text-sm font-medium" htmlFor={id}>
        {label}
      </label>
      <input
        className="min-h-11 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 disabled:opacity-60 dark:border-neutral-700 dark:bg-neutral-950 dark:focus-visible:outline-neutral-100"
        disabled={disabled}
        id={id}
        onChange={(event) => onChange(event.target.value)}
        required
        step={60}
        type="time"
        value={value}
      />
    </div>
  );
}
