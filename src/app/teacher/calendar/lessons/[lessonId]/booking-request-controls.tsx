"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import {
  confirmTeacherBooking,
  declineTeacherBooking,
} from "@/app/teacher/calendar/lesson-actions";

type BookingRequestControlsProps = {
  bookingId: string;
  studentName: string;
  canConfirm: boolean;
};

export function BookingRequestControls({
  bookingId,
  studentName,
  canConfirm,
}: BookingRequestControlsProps) {
  const router = useRouter();
  const inFlight = useRef(false);
  const [pending, setPending] = useState<"confirm" | "decline" | null>(null);
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [declineReason, setDeclineReason] = useState("");
  const [showDeclineForm, setShowDeclineForm] = useState(false);

  async function decide(action: "confirm" | "decline") {
    if (
      inFlight.current ||
      finished ||
      (action === "confirm" && !canConfirm) ||
      (action === "decline" && !declineReason.trim())
    ) {
      return;
    }

    inFlight.current = true;
    setPending(action);
    setError(null);

    try {
      const result = action === "confirm"
        ? await confirmTeacherBooking({ bookingId })
        : await declineTeacherBooking({ bookingId, reason: declineReason });

      if (!result.success) {
        setError(result.message);
        router.refresh();
        return;
      }

      setFinished(true);
      router.refresh();
    } catch {
      setError("Unable to update this booking. Refresh and try again.");
    } finally {
      inFlight.current = false;
      setPending(null);
    }
  }

  return (
    <div className="space-y-2" aria-busy={pending !== null}>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-label={`Confirm booking for ${studentName}`}
          disabled={pending !== null || finished || !canConfirm}
          onClick={() => void decide("confirm")}
          className="min-h-10 rounded-lg bg-brand-deep-navy px-3 py-2 text-sm font-medium text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:opacity-50"
        >
          {pending === "confirm" ? "Confirming..." : "Confirm"}
        </button>
        <button
          type="button"
          aria-label={`Decline booking for ${studentName}`}
          disabled={pending !== null || finished}
          onClick={() => {
            setError(null);
            setShowDeclineForm(true);
          }}
          className="min-h-10 rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:opacity-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950 dark:focus-visible:outline-red-400"
        >
          Decline
        </button>
      </div>

      {showDeclineForm && !finished && (
        <div className="space-y-2 rounded-xl border border-brand-border bg-brand-surface p-4 dark:border-neutral-800 dark:bg-neutral-900">
          <label htmlFor={`decline-reason-${bookingId}`} className="block text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
            Reason for declining
          </label>
          <textarea
            id={`decline-reason-${bookingId}`}
            value={declineReason}
            onChange={(event) => setDeclineReason(event.target.value)}
            maxLength={1000}
            rows={3}
            required
            className="w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pending !== null || !declineReason.trim()}
              onClick={() => void decide("decline")}
              className="min-h-10 rounded-md bg-red-700 px-3 py-2 text-sm font-medium text-white hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:opacity-50 dark:focus-visible:outline-red-400"
            >
              {pending === "decline" ? "Declining..." : "Confirm decline"}
            </button>
            <button
              type="button"
              disabled={pending !== null}
              onClick={() => setShowDeclineForm(false)}
              className="min-h-10 rounded-lg border border-brand-border px-3 py-2 text-sm font-medium text-brand-deep-navy hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
            >
              Keep booking
            </button>
          </div>
        </div>
      )}

      {!canConfirm && (
        <p className="text-xs text-brand-muted dark:text-neutral-400">
          Confirmation is unavailable: the lesson is full or has started.
        </p>
      )}
      {finished && <p role="status" className="text-xs text-green-700 dark:text-green-300">Booking updated.</p>}
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">{error}</p>}
    </div>
  );
}
