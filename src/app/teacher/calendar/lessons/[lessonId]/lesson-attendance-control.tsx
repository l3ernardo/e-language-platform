"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { recordTeacherLessonAttendance } from "@/app/teacher/calendar/lesson-actions";

type AttendanceStatus = "NOT_RECORDED" | "ATTENDED" | "MISSED";

export function LessonAttendanceControl({ bookingId, initialStatus }: { bookingId: string; initialStatus: AttendanceStatus }) {
  const router = useRouter();
  const [status, setStatus] = useState<AttendanceStatus>(initialStatus);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const result = await recordTeacherLessonAttendance({ bookingId, status });
      if (!result.success) {
        setError(result.message);
        return;
      }
      setMessage("Attendance saved.");
      router.refresh();
    } catch {
      setError("Attendance could not be saved. Refresh and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-3 flex flex-wrap items-end gap-2">
      <div className="min-w-0 space-y-1">
        <label htmlFor={`attendance-${bookingId}`} className="block text-xs font-medium text-brand-muted dark:text-neutral-400">Attendance</label>
        <select id={`attendance-${bookingId}`} value={status} onChange={(event) => setStatus(event.target.value as AttendanceStatus)} disabled={saving} className="min-h-9 rounded-lg border border-brand-border bg-white px-2 text-xs text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100">
          <option value="NOT_RECORDED">Not recorded</option>
          <option value="ATTENDED">Attended</option>
          <option value="MISSED">Missed</option>
        </select>
      </div>
      <button type="submit" disabled={saving || status === initialStatus} className="min-h-9 rounded-lg border border-brand-border px-3 py-1.5 text-xs font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800">{saving ? "Saving..." : "Save attendance"}</button>
      {message ? <span role="status" className="text-xs text-green-700 dark:text-green-300">{message}</span> : null}
      {error ? <span role="alert" className="text-xs text-red-700 dark:text-red-300">{error}</span> : null}
    </form>
  );
}
