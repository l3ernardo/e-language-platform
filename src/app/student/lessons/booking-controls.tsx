
"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import {
  requestStudentLessonBooking,
  cancelStudentLessonBooking,
} from "./lesson-actions";

type RequestBookingButtonProps = {
  lessonId: string;
};

type CancelBookingButtonProps = {
  bookingId: string;
};

export function RequestBookingButton({
  lessonId,
}: RequestBookingButtonProps) {
  const router = useRouter();
  const inFlight = useRef(false);

  const [pending, setPending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(
    null,
  );

  async function handleRequest() {
    if (inFlight.current || submitted) {
      return;
    }

    inFlight.current = true;
    setPending(true);
    setError(null);

    try {
      const result =
        await requestStudentLessonBooking({
          lessonId,
        });

      if (!result.success) {
        setError(result.message);
        return;
      }

      setSubmitted(true);
      router.refresh();
    } catch {
      setError(
        "Unable to request this lesson. Please try again.",
      );
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  return (
    <div className="space-y-3">
      {submitted ? (
        <p
          role="status"
          className="rounded-md bg-green-50 p-3 text-sm text-green-700 dark:bg-green-950 dark:text-green-300"
        >
          Booking requested. Awaiting teacher confirmation.
        </p>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={handleRequest}
          aria-busy={pending}
          className="w-full rounded-md bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 dark:focus-visible:outline-white"
        >
          {pending
            ? "Requesting booking..."
            : "Request booking"}
        </button>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export function CancelBookingButton({
  bookingId,
}: CancelBookingButtonProps) {
  const router = useRouter();
  const inFlight = useRef(false);

  const [showConfirmation, setShowConfirmation] =
    useState(false);

  const [pending, setPending] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [error, setError] = useState<string | null>(
    null,
  );

  async function handleCancellation() {
    if (inFlight.current || cancelled) {
      return;
    }

    inFlight.current = true;
    setPending(true);
    setError(null);

    try {
      const result =
        await cancelStudentLessonBooking({
          bookingId,
        });

      if (!result.success) {
        setError(result.message);
        return;
      }

      setCancelled(true);
      setShowConfirmation(false);
      router.refresh();
    } catch {
      setError(
        "Unable to cancel this booking. Please try again.",
      );
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  if (cancelled) {
    return (
      <p
        role="status"
        className="rounded-md bg-green-50 p-3 text-sm text-green-700 dark:bg-green-950 dark:text-green-300"
      >
        Your booking has been cancelled.
      </p>
    );
  }

  return (
    <div
      className="space-y-3"
      aria-busy={pending}
    >
      {!showConfirmation ? (
        <button
          type="button"
          onClick={() => {
            setError(null);
            setShowConfirmation(true);
          }}
          className="w-full rounded-md border border-red-300 px-4 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950"
        >
          Cancel booking
        </button>
      ) : (
        <div className="space-y-4 rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-red-800 dark:text-red-200">
              Cancel this booking?
            </p>

            <p className="text-sm text-red-700 dark:text-red-300">
              Your participation will be cancelled
              and the booking will remain in your
              lesson history. This action cannot
              be undone.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setShowConfirmation(false);
                setError(null);
              }}
              className="rounded-md border border-neutral-300 bg-white px-4 py-2.5 text-sm font-medium text-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
            >
              Keep booking
            </button>

            <button
              type="button"
              disabled={pending}
              onClick={handleCancellation}
              className="rounded-md bg-red-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pending
                ? "Cancelling..."
                : "Confirm cancellation"}
            </button>
          </div>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
        >
          {error}
        </p>
      )}
    </div>
  );
}
