
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  requestStudentLessonBooking,
} from "./lesson-actions";

type RequestBookingButtonProps = {
  lessonId: string;
};

export function RequestBookingButton({
  lessonId,
}: RequestBookingButtonProps) {
  const router = useRouter();

  const [pending, setPending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(
    null,
  );

  async function handleRequest() {
    if (pending || submitted) {
      return;
    }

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
