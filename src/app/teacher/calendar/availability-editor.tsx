"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import {
  removeDateOverride,
  saveAvailabilityTimeZone,
  saveTeacherIndividualLessonDuration,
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
};

type EditorSettings = {
  timeZone: string | null;
  individualLessonDurationMinutes: 30 | 45 | 60 | null;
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

const sectionClass =
  "min-w-0 space-y-5 rounded-xl border border-brand-border bg-white p-4 sm:p-5 dark:border-neutral-800 dark:bg-neutral-900";

const inputClassName =
  "min-h-11 w-full rounded-lg border border-brand-border bg-white px-3 text-sm text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:opacity-60 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100";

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
    const endMinute =
      interval.endTime === "00:00"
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
  const [individualDuration, setIndividualDuration] = useState(
    settings.individualLessonDurationMinutes ? String(settings.individualLessonDurationMinutes) : "",
  );
  const [weeklySchedule, setWeeklySchedule] = useState(toEditableWeek(settings));
  const [overrideDate, setOverrideDate] = useState("");
  const [overrideIntervals, setOverrideIntervals] = useState<
    EditableInterval[]
  >([
    { startTime: "09:00", endTime: "10:00" },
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
    successMessage = "Availability settings saved.",
  ): boolean {
    setStatusMessage(null);
    setErrorMessage(null);

    if (!result.success) {
      setErrorMessage(result.message);

      return false;
    }

    setRevision(result.revision);
    setStatusMessage(successMessage);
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

      showResult(saved, "Time zone saved successfully.");
    } catch {
      setErrorMessage("The time zone could not be saved. Try again.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDurationSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!individualDuration) return;
    setIsSaving(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const saved = await saveTeacherIndividualLessonDuration({
        durationMinutes: Number(individualDuration),
        revision,
      });
      showResult(saved, "Individual lesson duration saved successfully.");
    } catch {
      setErrorMessage("The individual lesson duration could not be saved. Try again.");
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
        "Check each time slot. End times must follow start times, and time slots cannot overlap.",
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

      showResult(saved, "Weekly time slots saved successfully.");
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
        "Choose a valid date, add a time slot, or select unavailable all day.",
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

      if (showResult(saved, "Date override saved successfully.")) {
        setOverrideDate("");
        setOverrideIntervals([
          { startTime: "09:00", endTime: "10:00" },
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
      showResult(
        await removeDateOverride({ date, revision }),
        "Date override removed successfully.",
      );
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
    value: string,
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
    value: string,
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
    <div className="min-w-0 space-y-5">
      {settings.timeZone && (
        <nav aria-label="Availability sections" className="flex flex-wrap gap-2">
          <a href="#time-zone" className="rounded-lg bg-[#eeebfa] px-3 py-2 text-sm font-semibold text-[#5141a5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:bg-violet-950 dark:text-violet-200">Time zone</a>
          <a href="#weekly-availability" className="rounded-lg bg-[#eeebfa] px-3 py-2 text-sm font-semibold text-[#5141a5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:bg-violet-950 dark:text-violet-200">Weekly hours</a>
          <a href="#date-overrides" className="rounded-lg bg-[#eeebfa] px-3 py-2 text-sm font-semibold text-[#5141a5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:bg-violet-950 dark:text-violet-200">Date overrides</a>
        </nav>
      )}
      <section
        aria-labelledby="time-zone-heading"
        className={sectionClass}
        id="time-zone"
      >
        <div>
          <h3
            className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100"
            id="time-zone-heading"
          >
            Time zone
          </h3>
          <p className="mt-1 text-sm leading-6 text-brand-muted dark:text-neutral-400">
            Recurring hours and date overrides use local wall-clock time in
            this zone.
          </p>
        </div>

        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={handleTimeZoneSubmit}
        >
          <div className="min-w-0 w-full flex-1 basis-64 space-y-1">
            <label
              className="block text-sm font-medium text-brand-deep-navy dark:text-neutral-100"
              htmlFor="scheduling-time-zone"
            >
              IANA time zone
            </label>
            <select
              className={inputClassName}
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
            className="min-h-11 rounded-lg bg-brand-deep-navy px-4 py-2 text-sm font-medium text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isSaving || !selectedTimeZone}
            type="submit"
          >
            {isSaving ? "Saving..." : "Save time zone"}
          </button>
          {!settings.timeZone ? (
            <button
              className="min-h-11 rounded-lg border border-brand-border px-4 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
              onClick={suggestBrowserTimeZone}
              type="button"
            >
              Suggest browser time zone
            </button>
          ) : null}
        </form>

        {timeZoneChanged ? (
          <p
            className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100"
            role="note"
          >
            Changing the time zone keeps your weekday, wall-clock hours, and
            override dates unchanged, but changes their corresponding UTC
            times. Review your availability after saving.
          </p>
        ) : null}
      </section>

      <section aria-labelledby="individual-duration-heading" className={sectionClass}>
        <div>
          <h3 id="individual-duration-heading" className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">Individual lesson duration</h3>
          <p className="mt-1 text-sm leading-6 text-brand-muted dark:text-neutral-400">Choose the fixed duration used when students request an individual lesson. Students cannot change this value when booking.</p>
        </div>
        <form onSubmit={handleDurationSubmit} className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 w-full max-w-xs space-y-1">
            <label htmlFor="individual-lesson-duration" className="block text-sm font-medium text-brand-deep-navy dark:text-neutral-100">Default duration</label>
            <select id="individual-lesson-duration" className={inputClassName} value={individualDuration} onChange={(event) => setIndividualDuration(event.target.value)} required disabled={isSaving}>
              <option value="">Choose a duration</option>
              <option value="30">30 minutes</option>
              <option value="45">45 minutes</option>
              <option value="60">60 minutes</option>
            </select>
          </div>
          <button type="submit" disabled={isSaving || !individualDuration} className="min-h-11 rounded-lg bg-brand-deep-navy px-4 py-2 text-sm font-medium text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:cursor-not-allowed disabled:opacity-60">{isSaving ? "Saving..." : "Save duration"}</button>
        </form>
      </section>

      {settings.timeZone ? (
        <>
          <section
            aria-labelledby="weekly-availability-heading"
            id="weekly-availability"
            className={sectionClass}
          >
            <div>
              <h3
                className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100"
                id="weekly-availability-heading"
              >
                Recurring weekly availability
              </h3>
              <p className="mt-1 text-sm leading-6 text-brand-muted dark:text-neutral-400">
                Use separate time slots for breaks. Adjacent time slots are
                allowed; overlapping and cross-midnight time slots are not.
              </p>
            </div>

            <form className="space-y-5" onSubmit={handleWeeklySubmit}>
              <div className="grid gap-4 @min-[62rem]:grid-cols-2">
                {AVAILABILITY_WEEKDAYS.map((dayOfWeek) => (
                  <fieldset
                    className="min-w-0 space-y-3 rounded-xl border border-brand-border bg-[#f5f4fa] p-4 dark:border-neutral-700 dark:bg-neutral-950"
                    key={dayOfWeek}
                  >
                    <legend className="px-1.5 text-sm font-semibold text-brand-deep-navy dark:text-neutral-100">
                      {DAY_LABELS[dayOfWeek]}
                    </legend>
                    {weeklySchedule[dayOfWeek].length === 0 ? (
                      <p className="text-sm text-brand-muted dark:text-neutral-400">
                        No teaching hours set.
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
                                id={`${dayOfWeek}-end-${intervalIndex}`}
                                label="End time (00:00 = midnight)"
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
                              <button
                                aria-label={`Remove ${DAY_LABELS[dayOfWeek]} time slot ${intervalIndex + 1}`}
                                className="min-h-11 rounded-lg border border-brand-border px-3 text-sm font-medium text-brand-deep-navy hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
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
                      className="min-h-11 rounded-lg border border-brand-border px-3 text-sm font-medium text-brand-deep-navy hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
                      onClick={() =>
                        setWeeklySchedule((current) => ({
                          ...current,
                          [dayOfWeek]: [
                            ...current[dayOfWeek],
                            {
                              startTime: "09:00",
                              endTime: "10:00",
                            },
                          ],
                        }))
                      }
                      type="button"
                    >
                      Add time slot
                    </button>
                  </fieldset>
                ))}
              </div>
              <button
                className="min-h-11 rounded-lg bg-brand-deep-navy px-4 py-2 text-sm font-medium text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isSaving}
                type="submit"
              >
                {isSaving ? "Saving..." : "Save weekly hours"}
              </button>
            </form>
          </section>

          <section
            aria-labelledby="date-overrides-heading"
            id="date-overrides"
            className={sectionClass}
          >
            <div>
              <h3
                className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100"
                id="date-overrides-heading"
              >
                Date-specific availability
              </h3>
              <p className="mt-1 text-sm leading-6 text-brand-muted dark:text-neutral-400">
                An override replaces the entire weekly schedule for its date.
                It remains independent when weekly hours change.
              </p>
            </div>

            <form className="space-y-4 rounded-xl border border-brand-border bg-[#f5f4fa] p-4 dark:border-neutral-800 dark:bg-neutral-950" onSubmit={handleOverrideSubmit}>
              <div className="max-w-xs space-y-1">
                <label
                  className="block text-sm font-medium text-brand-deep-navy dark:text-neutral-100"
                  htmlFor="override-date"
                >
                  Date
                </label>
                <input
                  className={inputClassName}
                  id="override-date"
                  onChange={(event) => setOverrideDate(event.target.value)}
                  required
                  type="date"
                  value={overrideDate}
                />
              </div>

              <label className="flex min-h-11 items-center gap-2 text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
                <input
                  checked={allDayUnavailable}
                  className="size-4 accent-brand-violet focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                  onChange={(event) => {
                    setAllDayUnavailable(event.target.checked);
                    if (!event.target.checked && overrideIntervals.length === 0) {
                      setOverrideIntervals([
                        {
                          startTime: "09:00",
                          endTime: "10:00",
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
                        id={`override-end-${intervalIndex}`}
                        label="End time (00:00 = midnight)"
                        onChange={(value) =>
                          updateOverrideInterval(
                            intervalIndex,
                            "endTime",
                            value,
                          )
                        }
                        value={interval.endTime}
                      />
                      <button
                        aria-label={`Remove date override time slot ${intervalIndex + 1}`}
                        className="min-h-11 rounded-lg border border-brand-border px-3 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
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
                    className="min-h-11 rounded-lg border border-brand-border px-3 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
                    onClick={() =>
                      setOverrideIntervals((current) => [
                        ...current,
                        {
                          startTime: "09:00",
                          endTime: "10:00",
                          },
                      ])
                    }
                    type="button"
                  >
                    Add time slot
                  </button>
                </div>
              ) : null}

              <button
                className="min-h-11 rounded-lg bg-brand-deep-navy px-4 py-2 text-sm font-medium text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isSaving}
                type="submit"
              >
                {isSaving ? "Saving..." : "Save override"}
              </button>
            </form>

            <div className="space-y-3 border-t border-brand-border pt-5 dark:border-neutral-800">
              <h4 className="text-sm font-semibold text-brand-deep-navy dark:text-neutral-100">Saved date overrides</h4>
              {settings.dateOverrides.length === 0 ? (
                <p className="text-sm text-brand-muted dark:text-neutral-400">
                  No date overrides have been configured.
                </p>
              ) : (
                <ul className="space-y-3">
                  {settings.dateOverrides.map((override) => (
                    <li
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-border bg-brand-surface p-3 dark:border-neutral-700 dark:bg-neutral-950"
                      key={override.date}
                    >
                      <div>
                        <time
                          className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100"
                          dateTime={override.date}
                        >
                          {override.date}
                        </time>
                        <p className="mt-1 text-sm text-brand-muted dark:text-neutral-400">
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
                        className="min-h-11 rounded-lg border border-brand-border px-3 text-sm font-medium text-brand-deep-navy hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:cursor-not-allowed disabled:opacity-60 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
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
                        className="min-h-11 rounded-lg border border-brand-border px-3 text-sm font-medium text-brand-deep-navy hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:cursor-not-allowed disabled:opacity-60 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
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
          className="rounded-xl border border-dashed border-brand-border bg-brand-surface p-6 dark:border-neutral-700 dark:bg-neutral-900"
        >
          <h3
            className="font-semibold text-brand-deep-navy dark:text-neutral-100"
            id="configure-time-zone-heading"
          >
            Confirm a time zone before editing availability
          </h3>
          <p className="mt-2 text-sm leading-6 text-brand-muted dark:text-neutral-400">
            Once saved, this time zone will define the local dates and
            wall-clock hours for your schedule.
          </p>
        </section>
      )}

      {statusMessage ? (
        <p className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-900 dark:bg-green-950 dark:text-green-300" role="status">
          {statusMessage}
        </p>
      ) : null}
      {errorMessage ? (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300" role="alert">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}

function TimeInput({
  id,
  label,
  onChange,
  value,
}: {
  id: string;
  label: string;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <div className="min-w-0 flex-1 basis-36 max-w-48 space-y-1">
      <label className="block text-sm font-medium text-brand-deep-navy dark:text-neutral-100" htmlFor={id}>
        {label}
      </label>
      <input
        className={inputClassName}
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
