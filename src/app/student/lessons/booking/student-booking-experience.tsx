"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { StudentBookableAvailability, StudentBookableSlot } from "@/lib/booking/student-booking-availability";
import { submitStudentBookingSlot } from "@/app/student/lessons/lesson-actions";

const cardClass = "rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900";
const buttonClass = "min-h-10 rounded-lg border border-brand-border px-3 py-2 text-sm font-medium text-brand-deep-navy hover:border-brand-violet hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800";

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
}

export function StudentBookingExperience({ availability }: { availability: StudentBookableAvailability }) {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState<string | null>(availability.status === "READY" ? availability.dates[0]?.date ?? null : null);
  const [selectedSlot, setSelectedSlot] = useState<StudentBookableSlot | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (availability.status !== "READY") {
    return <section className={cardClass}>
      <h2 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">Booking is not available yet</h2>
      <p className="mt-2 text-sm leading-6 text-brand-muted dark:text-neutral-400">{availability.message}</p>
    </section>;
  }

  const selectedDay = availability.dates.find((item) => item.date === selectedDate);

  async function submitRequest() {
    if (!selectedSlot || submitting || submitted) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await submitStudentBookingSlot({ startsAt: selectedSlot.startsAt });
      if (!result.success) {
        setError(result.message);
        return;
      }
      setSubmitted(true);
      router.refresh();
    } catch {
      setError("Your booking request could not be submitted. Refresh and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className={cardClass}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">Choose an available time</h2>
            <p className="mt-1 text-sm text-brand-muted dark:text-neutral-400">Your teacher: {availability.teacherName}</p>
          </div>
          <span className="rounded-full bg-[#eeebfa] px-3 py-1.5 text-xs font-semibold text-[#5141a5] dark:bg-violet-950 dark:text-violet-200">{availability.durationMinutes}-minute individual class</span>
        </div>
        {availability.dates.length === 0 ? (
          <p className="mt-5 text-sm text-brand-muted dark:text-neutral-400">There are no available times in the current booking window. Please check again later.</p>
        ) : (
          <>
            <h3 className="mt-5 text-sm font-semibold text-brand-deep-navy dark:text-neutral-100">Available dates</h3>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {availability.dates.map((day) => (
                <button key={day.date} type="button" aria-pressed={selectedDate === day.date} onClick={() => { setSelectedDate(day.date); setSelectedSlot(null); }} className={selectedDate === day.date ? "min-h-14 rounded-lg border-2 border-brand-violet bg-[#eeebfa] px-3 py-2 text-left text-sm font-semibold text-[#5141a5] dark:bg-violet-950 dark:text-violet-200" : buttonClass + " min-h-14 text-left"}>
                  <span className="block">{formatDate(day.date)}</span>
                  <span className="mt-1 block text-xs font-normal text-brand-muted dark:text-neutral-400">{day.slots.length} {day.slots.length === 1 ? "time" : "times"}</span>
                </button>
              ))}
            </div>
            {selectedDay ? (
              <>
                <h3 className="mt-6 text-sm font-semibold text-brand-deep-navy dark:text-neutral-100">Available times · {formatDate(selectedDay.date)}</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {selectedDay.slots.map((slot) => (
                    <button key={slot.startsAt} type="button" aria-pressed={selectedSlot?.startsAt === slot.startsAt} onClick={() => setSelectedSlot(slot)} className={selectedSlot?.startsAt === slot.startsAt ? "min-h-10 rounded-lg border-2 border-brand-violet bg-[#eeebfa] px-4 py-2 text-sm font-semibold text-[#5141a5] dark:bg-violet-950 dark:text-violet-200" : buttonClass}>{slot.startTime}</button>
                  ))}
                </div>
              </>
            ) : null}
          </>
        )}
        <p className="mt-5 text-xs leading-5 text-brand-muted dark:text-neutral-400">Times are shown in {availability.timeZone}. Requests must be submitted at least 24 hours in advance and require teacher approval.</p>
      </section>

      {selectedSlot ? (
        <section className={cardClass} aria-labelledby="booking-review-heading">
          <h2 id="booking-review-heading" className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">Review your request</h2>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <div><dt className="text-xs text-brand-muted dark:text-neutral-400">Teacher</dt><dd className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">{availability.teacherName}</dd></div>
            <div><dt className="text-xs text-brand-muted dark:text-neutral-400">Class type</dt><dd className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">Individual lesson</dd></div>
            <div><dt className="text-xs text-brand-muted dark:text-neutral-400">Date</dt><dd className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">{formatDate(selectedDate!)}</dd></div>
            <div><dt className="text-xs text-brand-muted dark:text-neutral-400">Time</dt><dd className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">{selectedSlot.startTime}–{selectedSlot.endTime} · {availability.timeZone}</dd></div>
            <div><dt className="text-xs text-brand-muted dark:text-neutral-400">Duration</dt><dd className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">{availability.durationMinutes} minutes</dd></div>
            <div><dt className="text-xs text-brand-muted dark:text-neutral-400">Booking status</dt><dd className="text-sm font-medium text-amber-700 dark:text-amber-300">Pending teacher approval</dd></div>
          </dl>
          <p className="mt-4 rounded-lg bg-[#fbf0d8] p-3 text-sm text-[#79510e] dark:bg-amber-950/40 dark:text-amber-200">Your class is not confirmed until your teacher approves this request.</p>
          {error ? <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-300">{error}</p> : null}
          {submitted ? <div role="status" className="mt-4 space-y-3"><p className="text-sm font-medium text-green-700 dark:text-green-300">Request submitted. It is now pending teacher approval.</p><button type="button" onClick={() => router.push("/student/lessons")} className="min-h-10 rounded-lg bg-brand-deep-navy px-4 py-2 text-sm font-medium text-white">Back to My Classes</button></div> : (
            <button type="button" onClick={() => void submitRequest()} disabled={submitting} className="mt-4 min-h-11 rounded-lg bg-brand-deep-navy px-5 py-2 text-sm font-semibold text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:opacity-50">{submitting ? "Submitting request..." : "Request this class"}</button>
          )}
        </section>
      ) : null}
    </div>
  );
}
