"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { submitTeacherAbsenceReview } from "@/app/teacher/calendar/lesson-actions";
import { ABSENCE_REVIEW_ATTENDANCE, ABSENCE_REVIEW_ACCOUNTING, ABSENCE_REVIEW_MESSAGE_MAX_LENGTH, getAttendanceLabel, getClassAccountingLabel } from "@/lib/booking/absence-review-policy";

type Attendance = typeof ABSENCE_REVIEW_ATTENDANCE[number];
type Accounting = typeof ABSENCE_REVIEW_ACCOUNTING[number];

export type InitialAbsenceDecision = {
  attendanceStatus: Attendance;
  classAccountingStatus: Accounting;
  studentMessage: string | null;
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet";

export function AbsenceReviewForm({ bookingId, expectedVersion, initial }: {
  bookingId: string;
  expectedVersion: number;
  initial: InitialAbsenceDecision | null;
}) {
  const router = useRouter();
  const inFlight = useRef(false);
  const [attendance, setAttendance] = useState<Attendance | "">(initial?.attendanceStatus ?? "");
  const [accounting, setAccounting] = useState<Accounting | "">(initial?.classAccountingStatus ?? "");
  const [message, setMessage] = useState(initial?.studentMessage ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [stale, setStale] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const changed = !initial || attendance !== initial.attendanceStatus || accounting !== initial.classAccountingStatus
    || (message.trim() || null) !== initial.studentMessage;
  const canSubmit = Boolean(attendance && accounting && changed && !saving && !saved && !stale);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || !canSubmit || !attendance || !accounting) return;
    inFlight.current = true;
    setSaving(true);
    setError(null);
    try {
      const result = await submitTeacherAbsenceReview({
        bookingId, expectedVersion, attendanceStatus: attendance,
        classAccountingStatus: accounting, studentMessage: message,
      });
      if (!result.success) {
        setError(result.message);
        if (result.reason === "STALE_REVISION" || result.reason === "CONFLICT") setStale(true);
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError("The review could not be saved. Please try again.");
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  if (saved) return <div className="space-y-2"><p role="status" className="text-sm text-green-700 dark:text-green-300">Review saved. Updating class details…</p><button type="button" onClick={() => router.refresh()} className={"text-sm font-semibold underline " + focus}>Refresh class details</button></div>;

  return <form onSubmit={submit} className="space-y-4 pt-2" aria-busy={saving}>
    <p className="text-sm text-brand-muted dark:text-neutral-400">Choose attendance and class accounting independently. Neither decision determines the other.</p>
    <div className="grid gap-3 sm:grid-cols-2">
      <fieldset disabled={saving || stale} className="min-w-0 space-y-2 rounded-lg border border-brand-border p-3 dark:border-neutral-700">
        <legend className="px-1 text-sm font-semibold">Attendance</legend>
        {ABSENCE_REVIEW_ATTENDANCE.map(value => <label key={value} className="flex min-h-9 cursor-pointer items-center gap-2 text-sm">
          <input type="radio" name={`absence-attendance-${bookingId}`} value={value} required checked={attendance === value} onChange={() => setAttendance(value)} className="size-4 accent-brand-violet"/>
          {getAttendanceLabel(value)}
        </label>)}
      </fieldset>
      <fieldset disabled={saving || stale} className="min-w-0 space-y-2 rounded-lg border border-brand-border p-3 dark:border-neutral-700">
        <legend className="px-1 text-sm font-semibold">Class accounting</legend>
        {ABSENCE_REVIEW_ACCOUNTING.map(value => <label key={value} className="flex min-h-9 cursor-pointer items-center gap-2 text-sm">
          <input type="radio" name={`absence-accounting-${bookingId}`} value={value} required checked={accounting === value} onChange={() => setAccounting(value)} className="size-4 accent-brand-violet"/>
          {getClassAccountingLabel(value)}
        </label>)}
      </fieldset>
    </div>
    <div className="space-y-1">
      <label htmlFor={`absence-message-${bookingId}`} className="block text-sm font-semibold">Message to student (optional)</label>
      <textarea id={`absence-message-${bookingId}`} rows={3} value={message} onChange={e => setMessage(e.target.value)} maxLength={ABSENCE_REVIEW_MESSAGE_MAX_LENGTH} disabled={saving || stale} placeholder="Explain the review outcome to your student." className={"w-full rounded-lg border border-brand-border bg-white p-3 text-sm dark:border-neutral-700 dark:bg-neutral-950 " + focus}/>
      <p className="text-xs text-brand-muted dark:text-neutral-400">This message is intended for the student-facing review, not private notes.</p>
    </div>
    {initial && <p className="text-xs text-brand-muted dark:text-neutral-400">A correction keeps earlier decisions in the review history.</p>}
    {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
    {stale && <button type="button" onClick={() => router.refresh()} className={"text-sm font-semibold underline " + focus}>Refresh to load the latest decision</button>}
    <button type="submit" disabled={!canSubmit} className={"min-h-11 w-full rounded-lg bg-brand-deep-navy px-4 py-2 text-sm font-semibold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto dark:bg-violet-700 " + focus}>{saving ? "Saving…" : initial ? "Save correction" : "Complete review"}</button>
  </form>;
}
