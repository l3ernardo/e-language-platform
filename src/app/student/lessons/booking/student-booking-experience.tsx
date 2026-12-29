"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { StudentBookableAvailability, StudentBookableSlot } from "@/lib/booking/student-booking-availability";
import { submitStudentBookingSlot } from "@/app/student/lessons/lesson-actions";
import { BookingConfirmationNotice, BookingRequestSummary, BookingStep, BookingTeacher, bookingPrimary, bookingSecondary, type BookingSummary } from "./booking-review-ui";

const cardClass = "rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900";
const buttonClass = "min-h-10 rounded-lg border border-brand-border px-3 py-2 text-sm font-medium text-brand-deep-navy hover:border-brand-violet hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800";

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
}

export function StudentBookingExperience({ availability }: { availability: StudentBookableAvailability }) {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState<string | null>(availability.status === "READY" ? availability.dates[0]?.date ?? null : null);
  const [selectedSlot, setSelectedSlot] = useState<StudentBookableSlot | null>(null);
  const [review, setReview] = useState<(BookingSummary & { teacherId: string }) | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receiptHref, setReceiptHref] = useState<string | null>(null);
  const inFlight = useRef(false);

  async function submitRequest() {
    if (!review || inFlight.current || receiptHref) return;
    inFlight.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const result = await submitStudentBookingSlot({
        startsAt: review.startsAt,
        expectedTeacherId: review.teacherId,
        expectedEndsAt: review.endsAt,
      });
      if (!result.success) {
        setError(result.message);
        return;
      }
      const href = `/student/lessons/booking/receipt/${encodeURIComponent(result.data.lessonId)}`;
      setReceiptHref(href);
      router.replace(href);
    } catch {
      setError("Your request could not be verified. Check My Classes before trying again.");
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  if (receiptHref) {
    return <BookingStep title="Request sent!">
      <p role="status" className="text-sm text-brand-muted dark:text-neutral-400">Your request was recorded. Opening your booking receipt…</p>
      <Link href={receiptHref} className={bookingPrimary}>View request receipt</Link>
      <Link href="/student/lessons" className={bookingSecondary}>Back to My Classes</Link>
    </BookingStep>;
  }

  if (review) {
    return <BookingStep title="Review your request">
      <BookingTeacher teacherName={review.teacherName}/>
      <BookingRequestSummary summary={review}/>
      <BookingConfirmationNotice summary={review}/>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">{error}</p>}
      <button type="button" onClick={() => void submitRequest()} disabled={submitting} aria-busy={submitting} className={bookingPrimary}>
        {submitting ? "Submitting request..." : "Request booking"}
      </button>
      <div className="text-center">
        <button type="button" disabled={submitting} onClick={() => {
          setReview(null);
          setSelectedSlot(null);
          setError(null);
          router.refresh();
        }} className={bookingSecondary + " disabled:opacity-50"}>Change selection</button>
      </div>
    </BookingStep>;
  }

  if (availability.status !== "READY") {
    return <BookingStep title="Book a class"><section className={cardClass}>
      <h2 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">Booking is not available yet</h2>
      <p className="mt-2 text-sm leading-6 text-brand-muted dark:text-neutral-400">{availability.message}</p>
    </section></BookingStep>;
  }

  const selectedDay = availability.dates.find((item) => item.date === selectedDate) ?? availability.dates[0];
  const validSlot = selectedDay?.slots.find((slot) => slot.startsAt === selectedSlot?.startsAt && slot.endsAt === selectedSlot?.endsAt);
  function confirmSelection() {
    if (availability.status !== "READY" || !validSlot) return;
    setError(null);
    setReview({
      teacherId: availability.teacherId,
      teacherName: availability.teacherName,
      startsAt: validSlot.startsAt,
      endsAt: validSlot.endsAt,
      timeZone: availability.timeZone,
      studentTimeZone: availability.studentTimeZone,
    });
  }

  return (
    <div className="mx-auto min-w-0 max-w-5xl space-y-5">
      <Link href="/student/lessons" className={bookingSecondary + " -ml-4"}>‹ My Classes</Link>
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-brand-deep-navy dark:text-neutral-100">Book a class</h1>
        <p className="text-sm leading-6 text-brand-muted dark:text-neutral-400">Choose a date and available time with your assigned teacher. Your request will remain pending until your teacher approves it.</p>
      </header>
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
                <button key={day.date} type="button" aria-pressed={selectedDay?.date === day.date} onClick={() => { setSelectedDate(day.date); setSelectedSlot(null); }} className={selectedDay?.date === day.date ? "min-h-14 rounded-lg border-2 border-brand-violet bg-[#eeebfa] px-3 py-2 text-left text-sm font-semibold text-[#5141a5] dark:bg-violet-950 dark:text-violet-200" : buttonClass + " min-h-14 text-left"}>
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
                    <button key={slot.startsAt} type="button" aria-pressed={validSlot?.startsAt === slot.startsAt} onClick={() => setSelectedSlot(slot)} className={validSlot?.startsAt === slot.startsAt ? "min-h-10 rounded-lg border-2 border-brand-violet bg-[#eeebfa] px-4 py-2 text-sm font-semibold text-[#5141a5] dark:bg-violet-950 dark:text-violet-200" : buttonClass}>{slot.startTime}</button>
                  ))}
                </div>
              </>
            ) : null}
          </>
        )}
        <p className="mt-5 text-xs leading-5 text-brand-muted dark:text-neutral-400">Times are shown in {availability.timeZone}. Requests must be submitted at least 24 hours in advance and require teacher approval.</p>
      </section>

      {availability.dates.length > 0 && (
        <button type="button" disabled={!validSlot} onClick={confirmSelection} className={bookingPrimary}>Confirm selection</button>
      )}
    </div>
  );
}
