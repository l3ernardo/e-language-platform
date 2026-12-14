"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import {
  configureTeacherLessonMeeting,
  removeTeacherLessonMeeting,
} from "@/app/teacher/calendar/lesson-actions";

type MeetingControlsProps = {
  lessonId: string;
  status: "DRAFT" | "PUBLISHED" | "CANCELLED" | "COMPLETED";
  meeting: {
    meetingUrl: string;
    revision: number;
  } | null;
};

const inputClassName =
  "w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900";

export function MeetingControls({
  lessonId,
  status,
  meeting,
}: MeetingControlsProps) {
  const router = useRouter();
  const inFlight = useRef(false);

  const [meetingUrl, setMeetingUrl] = useState(
    meeting?.meetingUrl ?? "",
  );
  const [pending, setPending] = useState<
    "save" | "remove" | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const canConfigure =
    status !== "CANCELLED" && status !== "COMPLETED";

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (inFlight.current || !canConfigure) {
      return;
    }

    inFlight.current = true;
    setPending("save");
    setError(null);
    setMessage(null);

    try {
      const result = await configureTeacherLessonMeeting({
        lessonId,
        meetingUrl,
        revision: meeting?.revision ?? 0,
      });

      if (!result.success) {
        setError(
          "Unable to save the meeting. Refresh the page and check the lesson state and meeting revision.",
        );
        router.refresh();
        return;
      }

      setMessage("Meeting link saved.");
      setMeetingUrl(result.meeting.meetingUrl);
      router.refresh();
    } catch {
      setError("Unable to save the meeting. Please try again.");
    } finally {
      inFlight.current = false;
      setPending(null);
    }
  }

  async function handleRemove() {
    if (inFlight.current || !meeting) {
      return;
    }

    inFlight.current = true;
    setPending("remove");
    setError(null);
    setMessage(null);

    try {
      const result = await removeTeacherLessonMeeting({
        lessonId,
        revision: meeting.revision,
      });

      if (!result.success) {
        setError(
          "Unable to remove the meeting. Refresh the page and try again.",
        );
        router.refresh();
        return;
      }

      setMeetingUrl("");
      setMessage("Meeting link removed.");
      router.refresh();
    } catch {
      setError("Unable to remove the meeting. Please try again.");
    } finally {
      inFlight.current = false;
      setPending(null);
    }
  }

  return (
    <section className="space-y-5 rounded-lg border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="space-y-1">
        <h3 className="text-lg font-semibold">
          Online classroom
        </h3>

        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Create a Google Meet meeting externally and add its
          link here. Confirmed students will receive access
          through their lesson page during the allowed window.
        </p>
      </div>

      {meeting && (
        <div className="space-y-2">
          <p className="text-sm font-medium">Current meeting</p>

          <a
            href={meeting.meetingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all text-sm text-blue-700 underline dark:text-blue-300"
          >
            {meeting.meetingUrl}
          </a>
        </div>
      )}

      {canConfigure ? (
        <form onSubmit={handleSave} className="space-y-3">
          <div className="space-y-2">
            <label
              htmlFor="google-meet-url"
              className="block text-sm font-medium"
            >
              Google Meet URL
            </label>

            <input
              id="google-meet-url"
              type="url"
              value={meetingUrl}
              onChange={(event) => setMeetingUrl(event.target.value)}
              placeholder="https://meet.google.com/abc-defg-hij"
              className={inputClassName}
              required
              maxLength={2048}
              disabled={pending !== null}
            />
          </div>

          <button
            type="submit"
            disabled={pending !== null || !meetingUrl.trim()}
            className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
          >
            {pending === "save"
              ? "Saving..."
              : meeting
                ? "Replace meeting link"
                : "Save meeting link"}
          </button>
        </form>
      ) : (
        <p className="text-sm text-neutral-500">
          Meeting configuration is unavailable for cancelled
          or completed lessons.
        </p>
      )}

      {meeting && (
        <div className="border-t border-neutral-200 pt-4 dark:border-neutral-800">
          <button
            type="button"
            onClick={handleRemove}
            disabled={pending !== null}
            className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium text-red-700 disabled:opacity-50 dark:border-neutral-700 dark:text-red-300"
          >
            {pending === "remove" ? "Removing..." : "Remove meeting"}
          </button>
        </div>
      )}

      {message && (
        <p role="status" className="text-sm text-green-700 dark:text-green-300">
          {message}
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
    </section>
  );
}