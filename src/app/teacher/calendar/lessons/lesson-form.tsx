
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Temporal } from "temporal-polyfill";

import { createTeacherLesson } from "@/app/teacher/calendar/lesson-actions";

type LessonFormProps = {
  timeZone: string;
};

type LessonKind = "INDIVIDUAL" | "GROUP";

const inputClassName =
  "w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900";

export function LessonForm({ timeZone }: LessonFormProps) {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<LessonKind>("INDIVIDUAL");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [duration, setDuration] = useState(60);
  const [capacity, setCapacity] = useState(4);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (pending) {
      return;
    }

    setError(null);
    setPending(true);

    try {
      const localStart = Temporal.PlainDateTime.from(
        `${date}T${startTime}`,
      );

      const zonedStart = localStart.toZonedDateTime(
        timeZone,
        { disambiguation: "reject" },
      );

      const startsAt = zonedStart
        .toInstant()
        .toString();

      const endsAt = zonedStart
        .toInstant()
        .add({ minutes: duration })
        .toString();

      const result = await createTeacherLesson({
        title,
        kind,
        capacity: kind === "INDIVIDUAL" ? 1 : capacity,
        startsAt,
        endsAt,
      });

      if (!result.success) {
        setError(result.message);
        return;
      }

      router.push(
        `/teacher/calendar/lessons/${result.data.lessonId}`,
      );

      router.refresh();
    } catch (error) {
      if (error instanceof RangeError) {
        setError(
          "The selected date or time is invalid or ambiguous. Please choose another time.",
        );
      } else {
        setError(
          "Unable to create the lesson. Please try again.",
        );
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-lg border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900"
    >
      {error && (
        <div
          role="alert"
          className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
        >
          {error}
        </div>
      )}

      <fieldset
        disabled={pending}
        className="space-y-6"
      >
        <div className="space-y-2">
          <label
            htmlFor="lesson-title"
            className="block text-sm font-medium"
          >
            Lesson title
          </label>

          <input
            id="lesson-title"
            className={inputClassName}
            value={title}
            onChange={(event) =>
              setTitle(event.target.value)
            }
            required
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="lesson-kind"
            className="block text-sm font-medium"
          >
            Lesson type
          </label>

          <select
            id="lesson-kind"
            className={inputClassName}
            value={kind}
            onChange={(event) =>
              setKind(event.target.value as LessonKind)
            }
          >
            <option value="INDIVIDUAL">
              Individual lesson
            </option>

            <option value="GROUP">
              Group lesson
            </option>
          </select>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label
              htmlFor="lesson-date"
              className="block text-sm font-medium"
            >
              Date
            </label>

            <input
              id="lesson-date"
              type="date"
              className={inputClassName}
              value={date}
              onChange={(event) =>
                setDate(event.target.value)
              }
              required
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="lesson-start-time"
              className="block text-sm font-medium"
            >
              Start time
            </label>

            <input
              id="lesson-start-time"
              type="time"
              className={inputClassName}
              value={startTime}
              onChange={(event) =>
                setStartTime(event.target.value)
              }
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="lesson-duration"
            className="block text-sm font-medium"
          >
            Duration in minutes
          </label>

          <input
            id="lesson-duration"
            type="number"
            min={1}
            step={1}
            className={inputClassName}
            value={duration}
            onChange={(event) =>
              setDuration(Number(event.target.value))
            }
            required
          />
        </div>

        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Time zone: {timeZone}
        </p>

        {kind === "GROUP" && (
          <div className="space-y-2">
            <label
              htmlFor="lesson-capacity"
              className="block text-sm font-medium"
            >
              Maximum participants
            </label>

            <input
              id="lesson-capacity"
              type="number"
              min={1}
              max={2147483647}
              step={1}
              className={inputClassName}
              value={capacity}
              onChange={(event) =>
                setCapacity(Number(event.target.value))
              }
              required
            />
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-3 border-t border-neutral-200 pt-5 dark:border-neutral-800">
          <button
            type="button"
            onClick={() =>
              router.push("/teacher/calendar")
            }
            className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium dark:border-neutral-700"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={pending}
            className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
          >
            {pending ? "Saving..." : "Save draft"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
