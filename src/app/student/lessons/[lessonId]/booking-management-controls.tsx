"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cancelStudentLessonBooking, notifyStudentLessonAbsence } from "../lesson-actions";

export function NotifyAbsenceButton({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (pending || done) return;
    setPending(true);
    setError(null);
    try {
      const result = await notifyStudentLessonAbsence({ bookingId });
      if (!result.success) {
        setError(result.message);
        return;
      }
      setDone(true);
      router.refresh();
    } catch {
      setError("Your absence could not be reported. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return <div className="space-y-2">
    {done ? <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800 dark:bg-green-950 dark:text-green-200">Your teacher has been notified of your absence.</p> :
      <button type="button" onClick={submit} disabled={pending} className="w-full rounded-lg bg-brand-deep-navy px-4 py-3 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50">{pending ? "Sending..." : "Notify absence"}</button>}
    {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
  </div>;
}

export function ManageBookingCancellation({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [pending, setPending] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (pending || cancelled) return;
    setPending(true);
    setError(null);
    try {
      const result = await cancelStudentLessonBooking({ bookingId });
      if (!result.success) {
        setError(result.message);
        return;
      }
      setCancelled(true);
      setConfirm(false);
      router.refresh();
    } catch {
      setError("Your booking could not be cancelled. Please try again.");
    } finally {
      setPending(false);
    }
  }

  if (cancelled) return <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800 dark:bg-green-950 dark:text-green-200">Your booking has been cancelled.</p>;

  return <div className="space-y-3">
    {!confirm ? <button type="button" onClick={() => setConfirm(true)} className="w-full rounded-lg border border-red-400 px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950">Cancel class</button> :
      <div className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950">
        <p className="text-sm text-red-800 dark:text-red-200">Are you sure you want to cancel this class? This action cannot be undone.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={pending} onClick={() => setConfirm(false)} className="rounded-lg border px-4 py-2 text-sm">Keep booking</button>
          <button type="button" disabled={pending} onClick={submit} className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{pending ? "Cancelling..." : "Confirm cancellation"}</button>
        </div>
      </div>}
    {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
  </div>;
}
