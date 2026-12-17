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
          className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 dark:bg-white dark:text-neutral-900"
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
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 dark:border-neutral-700 dark:text-red-300"
        >
          Decline
        </button>
      </div>

      {showDeclineForm && !finished && (
        <div className="space-y-2">
          <label htmlFor={`decline-reason-${bookingId}`} className="block text-sm font-medium">
            Reason for declining
          </label>
          <textarea
            id={`decline-reason-${bookingId}`}
            value={declineReason}
            onChange={(event) => setDeclineReason(event.target.value)}
            maxLength={1000}
            rows={3}
            required
            className="w-full rounded-md border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-700"
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pending !== null || !declineReason.trim()}
              onClick={() => void decide("decline")}
              className="rounded-md bg-red-700 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {pending === "decline" ? "Declining..." : "Confirm decline"}
            </button>
            <button
              type="button"
              disabled={pending !== null}
              onClick={() => setShowDeclineForm(false)}
              className="rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700"
            >
              Keep booking
            </button>
          </div>
        </div>
      )}

      {!canConfirm && (
        <p className="text-xs text-neutral-500">
          Confirmation is unavailable: the lesson is full or has started.
        </p>
      )}
      {finished && <p role="status" className="text-xs">Booking updated.</p>}
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
    </div>
  );
}
