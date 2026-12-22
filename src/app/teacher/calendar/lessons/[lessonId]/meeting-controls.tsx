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
  "w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100";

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
    <section className="space-y-5 rounded-xl border border-brand-border bg-white p-4 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="space-y-1">
        <h3 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
          Online classroom
        </h3>

        <p className="text-sm text-brand-muted dark:text-neutral-400">
          Create a Google Meet meeting externally and add its
          link here. Confirmed students will receive access
          through their lesson page during the allowed window.
        </p>
      </div>

      {meeting && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">Current meeting</p>

          <a
            href={meeting.meetingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all text-sm text-brand-violet underline underline-offset-2 hover:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-violet-300"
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
              className="block text-sm font-medium text-brand-deep-navy dark:text-neutral-100"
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
            className="min-h-10 rounded-lg bg-brand-deep-navy px-4 py-2 text-sm font-medium text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:opacity-50"
          >
            {pending === "save"
              ? "Saving..."
              : meeting
                ? "Replace meeting link"
                : "Save meeting link"}
          </button>
        </form>
      ) : (
        <p className="text-sm text-brand-muted dark:text-neutral-400">
          Meeting configuration is unavailable for cancelled
          or completed lessons.
        </p>
      )}

      {meeting && (
        <div className="border-t border-brand-border pt-4 dark:border-neutral-800">
          <button
            type="button"
            onClick={handleRemove}
            disabled={pending !== null}
            className="min-h-10 rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:opacity-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950 dark:focus-visible:outline-red-400"
          >
            {pending === "remove" ? "Removing..." : "Remove meeting"}
          </button>
        </div>
      )}

      {message && (
        <p role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-900 dark:bg-green-950 dark:text-green-300">
          {message}
        </p>
      )}

      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
          {error}
        </p>
      )}
    </section>
  );
}