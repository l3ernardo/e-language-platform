"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ABSENCE_REASONS, ABSENCE_DETAILS_MAX_LENGTH } from "@/lib/booking/absence-reasons";
import { cancelStudentLessonBooking, notifyStudentLessonAbsence } from "../lesson-actions";
import { bookingConfirmCancelAction, bookingPrimaryAction, bookingSecondaryAction } from "./booking-management-ui";

export function NotifyAbsenceForm({ bookingId, backHref }: { bookingId: string; backHref: string }) {
  const router = useRouter();
  const inFlight = useRef(false);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || done || !reason) return;
    inFlight.current = true;
    setPending(true);
    setError(null);
    try {
      const result = await notifyStudentLessonAbsence({ bookingId, reason, details });
      if (!result.success) {
        setError(result.message);
        return;
      }
      setDone(true);
      router.refresh();
    } catch {
      setError("Your absence could not be reported. Please try again.");
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  if (done) return <div className="space-y-3"><p role="status" className="rounded-lg bg-[#eeebfa] p-4 text-sm text-[#5141a5] dark:bg-violet-950 dark:text-violet-200">Your absence was recorded. Opening acknowledgement…</p><Link href="/student/lessons" className={bookingPrimaryAction}>Back to My Classes</Link></div>;

  return <form onSubmit={submit} className="space-y-4" aria-busy={pending}>
    <fieldset disabled={pending} className="space-y-2">
      <legend className="mb-2 font-semibold text-brand-deep-navy dark:text-neutral-100">Reason for absence</legend>
      {ABSENCE_REASONS.map((option) => <label key={option.value} className="flex min-h-9 cursor-pointer items-center gap-3 rounded-md text-sm text-brand-deep-navy dark:text-neutral-100">
        <input type="radio" name="reason" value={option.value} checked={reason === option.value} onChange={() => setReason(option.value)} required className="size-4 shrink-0 accent-brand-violet focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"/>
        {option.label}
      </label>)}
    </fieldset>
    <div className="space-y-2">
      <label htmlFor="absence-details" className="block text-sm font-semibold text-brand-deep-navy dark:text-neutral-100">Additional information (optional)</label>
      <textarea id="absence-details" rows={3} value={details} onChange={(event) => setDetails(event.target.value)} disabled={pending} maxLength={ABSENCE_DETAILS_MAX_LENGTH} placeholder="Anything you would like your teacher to know?" className="w-full resize-y rounded-lg border border-brand-border bg-white p-3 text-sm text-brand-deep-navy focus-visible:outline-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"/>
      <p className="text-xs text-brand-muted dark:text-neutral-400">Only share information you are comfortable sharing with your teacher. {details.length}/{ABSENCE_DETAILS_MAX_LENGTH}</p>
    </div>
    {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
    <button type="submit" disabled={pending || !reason} className={bookingPrimaryAction}>{pending ? "Sending..." : "Notify my teacher"}</button>
    <div className="text-center"><Link href={backHref} className={bookingSecondaryAction}>Back to booking</Link></div>
  </form>;
}

export function ConfirmClassCancellation({ bookingId, backHref }: { bookingId: string; backHref: string }) {
  const router = useRouter();
  const inFlight = useRef(false);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (inFlight.current || done) return;
    inFlight.current = true;
    setPending(true);
    setError(null);
    try {
      const result = await cancelStudentLessonBooking({ bookingId });
      if (!result.success) {
        setError(result.message);
        return;
      }
      setDone(true);
      router.refresh();
    } catch {
      setError("Your booking could not be cancelled. Please try again.");
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  if (done) return <p role="status" className="rounded-lg bg-[#e3f4e9] p-4 text-sm text-[#215d43] dark:bg-emerald-950 dark:text-emerald-200">Your class has been cancelled. Loading your cancellation receipt…</p>;

  return <div className="space-y-3" aria-busy={pending}>
    {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
    <button type="button" disabled={pending} onClick={submit} className={bookingConfirmCancelAction}>{pending ? "Cancelling..." : "Confirm cancellation"}</button>
    <div className="text-center"><Link href={backHref} className={bookingSecondaryAction}>Keep booking</Link></div>
  </div>;
}
