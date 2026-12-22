"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Temporal } from "temporal-polyfill";

import {
  createTeacherConfirmedLesson,
  createTeacherLesson,
} from "@/app/teacher/calendar/lesson-actions";
import type { EligibleLessonStudent } from "@/lib/booking/lesson-queries";

type LessonFormProps = {
  timeZone: string;
  students: EligibleLessonStudent[];
};
type LessonKind = "INDIVIDUAL" | "GROUP";
const inputClassName = "min-h-11 w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100";

export function LessonForm({ timeZone, students }: LessonFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<LessonKind>("INDIVIDUAL");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [duration, setDuration] = useState<15 | 30 | 45 | 60>(60);
  const [capacity, setCapacity] = useState(4);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [meetingUrl, setMeetingUrl] = useState("");
  const [pending, setPending] = useState<"draft" | "confirm" | null>(null);
  const [error, setError] = useState<string | null>(null);

  function toggleStudent(id: string) {
    setSelectedIds((current) => {
      if (current.includes(id)) return current.filter((value) => value !== id);
      const limit = kind === "INDIVIDUAL" ? 1 : capacity;
      return current.length >= limit ? current : [...current, id];
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>, mode: "draft" | "confirm") {
    event.preventDefault();
    if (pending) return;
    setError(null);
    setPending(mode);
    try {
      const localStart = Temporal.PlainDateTime.from(`${date}T${startTime}`);
      const zonedStart = localStart.toZonedDateTime(timeZone, { disambiguation: "reject" });
      const startsAt = zonedStart.toInstant().toString();
      const endsAt = zonedStart.toInstant().add({ minutes: duration }).toString();

      const result = mode === "draft"
        ? await createTeacherLesson({
            title, kind, capacity: kind === "INDIVIDUAL" ? 1 : capacity, startsAt, endsAt,
          })
        : await createTeacherConfirmedLesson({
            title, kind, capacity: kind === "INDIVIDUAL" ? 1 : capacity,
            startsAt, durationMinutes: duration, studentIds: selectedIds, meetingUrl,
          });

      if (!result.success) {
        setError(result.message);
        return;
      }
      router.push(`/teacher/calendar/lessons/${result.data.lessonId}`);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof RangeError
        ? "The selected date or time is invalid or ambiguous. Choose another time."
        : "Unable to save the lesson. Please review the information and try again.");
    } finally {
      setPending(null);
    }
  }

  const maxStudents = kind === "INDIVIDUAL" ? 1 : capacity;

  return (
    <form onSubmit={(event) => void submit(event, "confirm")} className="space-y-6 rounded-xl border border-brand-border bg-white p-4 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900">
      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">{error}</div>}
      <fieldset disabled={pending !== null} className="min-w-0 space-y-6">
        <h2 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">Class details</h2>
        <div className="space-y-2">
          <label htmlFor="lesson-title" className="block text-sm font-medium text-brand-deep-navy dark:text-neutral-100">Lesson title</label>
          <input id="lesson-title" className={inputClassName} value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} />
        </div>
        <div className="space-y-2">
          <label htmlFor="lesson-kind" className="block text-sm font-medium text-brand-deep-navy dark:text-neutral-100">Lesson type</label>
          <select id="lesson-kind" className={inputClassName} value={kind} onChange={(e) => { setKind(e.target.value as LessonKind); setSelectedIds([]); }}>
            <option value="INDIVIDUAL">Individual lesson</option>
            <option value="GROUP">Group lesson</option>
          </select>
        </div>
        <div className="grid gap-4 @min-[32rem]:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="lesson-date" className="block text-sm font-medium text-brand-deep-navy dark:text-neutral-100">Date</label>
            <input id="lesson-date" type="date" className={inputClassName} value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <label htmlFor="lesson-start-time" className="block text-sm font-medium text-brand-deep-navy dark:text-neutral-100">Start time</label>
            <input id="lesson-start-time" type="time" step={600} className={inputClassName} value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
            <p className="text-xs text-brand-muted dark:text-neutral-400">Start times use 10-minute increments. Time zone: {timeZone}.</p>
          </div>
        </div>
        <div className="space-y-2">
          <label htmlFor="lesson-duration" className="block text-sm font-medium text-brand-deep-navy dark:text-neutral-100">Class length</label>
          <select id="lesson-duration" className={inputClassName} value={duration} onChange={(e) => setDuration(Number(e.target.value) as 15 | 30 | 45 | 60)}>
            {[15, 30, 45, 60].map((minutes) => <option key={minutes} value={minutes}>{minutes} minutes</option>)}
          </select>
        </div>
        {kind === "GROUP" && <div className="space-y-2">
          <label htmlFor="lesson-capacity" className="block text-sm font-medium text-brand-deep-navy dark:text-neutral-100">Maximum participants</label>
          <input id="lesson-capacity" type="number" min={1} max={2147483647} step={1} className={inputClassName} value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} required />
        </div>}
        <section className="min-w-0 space-y-3 rounded-xl border border-brand-border bg-[#f5f4fa] p-4 dark:border-neutral-800 dark:bg-neutral-950">
          <div>
            <h3 className="text-base font-semibold text-brand-deep-navy dark:text-neutral-100">Participants</h3>
            <p className="text-xs text-brand-muted dark:text-neutral-400">Select students before confirming. {selectedIds.length}/{maxStudents} selected.</p>
          </div>
          <ul className="max-h-64 divide-y divide-brand-border overflow-y-auto rounded-xl border border-brand-border dark:divide-neutral-800 dark:border-neutral-800">
            {students.map((student) => {
              const selected = selectedIds.includes(student.id);
              const disabled = !selected && selectedIds.length >= maxStudents;
              return <li key={student.id}>
                <label className={`flex items-center gap-3 p-3 ${disabled ? "opacity-50" : "cursor-pointer hover:bg-brand-surface focus-within:bg-brand-surface dark:hover:bg-neutral-800 dark:focus-within:bg-neutral-800"}`}>
                  <input type="checkbox" checked={selected} disabled={disabled} onChange={() => toggleStudent(student.id)} className="accent-brand-violet focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet" />
                  <span className="min-w-0 break-words text-sm text-brand-deep-navy dark:text-neutral-100">{student.name}{student.email ? <span className="block text-xs text-brand-muted dark:text-neutral-400">{student.email}</span> : null}</span>
                </label>
              </li>;
            })}
          </ul>
          {students.length === 0 && <p className="text-sm text-brand-muted dark:text-neutral-400">No eligible students are available.</p>}
        </section>
        <div className="space-y-2">
          <label htmlFor="lesson-meeting-url" className="block text-sm font-medium text-brand-deep-navy dark:text-neutral-100">Google Meet URL</label>
          <input id="lesson-meeting-url" type="url" className={inputClassName} value={meetingUrl} onChange={(e) => setMeetingUrl(e.target.value)} placeholder="https://meet.google.com/xxx-yyyy-zzz" />
        </div>
        <p className="rounded-lg border border-[#eadbb9] bg-[#fbf0d8] p-3 text-sm text-[#79510e] dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">Confirm booking checks your availability and requires at least 30 minutes&apos; notice.</p>
        <div className="flex flex-wrap justify-end gap-3 border-t border-brand-border pt-5 dark:border-neutral-800">
          <button type="button" onClick={() => router.push("/teacher/calendar")} className="min-h-10 rounded-lg border border-brand-border px-4 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800">Cancel</button>
          <button type="button" disabled={pending !== null} onClick={(event) => {
            const form = event.currentTarget.form;
            if (form?.reportValidity()) void submit({ preventDefault() {} } as FormEvent<HTMLFormElement>, "draft");
          }} className="min-h-10 rounded-lg border border-brand-border px-4 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800">{pending === "draft" ? "Saving..." : "Save draft"}</button>
          <button type="submit" disabled={pending !== null || selectedIds.length === 0 || selectedIds.length > maxStudents} className="min-h-10 rounded-lg bg-brand-deep-navy px-4 py-2 text-sm font-medium text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:opacity-50">{pending === "confirm" ? "Confirming..." : "Confirm booking"}</button>
        </div>
      </fieldset>
    </form>
  );
}
