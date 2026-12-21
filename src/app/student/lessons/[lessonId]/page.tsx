
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  getStudentLessonDetails,
} from "@/lib/booking/student-lesson-queries";

import {
  RequestBookingButton,
  CancelBookingButton,
} from "../booking-controls";

import { StudentMeetingAccess } from "./meeting-access";

type LessonDetailsPageProps = {
  params: Promise<{
    lessonId: string;
  }>;
};

const bookingStatusLabels = {
  REQUESTED: "Awaiting teacher confirmation",
  CONFIRMED: "Confirmed",
  DECLINED: "Declined",
  CANCELLED: "Cancelled",
};

function formatDateTime(
  value: string,
  timeZone: string,
) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone,
  }).format(new Date(value));
}

async function StudentLessonDetailsContent({
  params,
}: LessonDetailsPageProps) {
  const { lessonId } = await params;

  const lesson =
    await getStudentLessonDetails(lessonId);

  if (!lesson) {
    notFound();
  }

  const duration =
    (new Date(lesson.endsAt).getTime() -
      new Date(lesson.startsAt).getTime()) /
    60_000;

  const bookingStatus = lesson.booking
    ? bookingStatusLabels[lesson.booking.status]
    : "Not booked";

  const displayStatus =
    lesson.status === "CANCELLED"
      ? "Lesson cancelled"
      : lesson.status === "COMPLETED" &&
          lesson.booking?.status === "CONFIRMED"
        ? "Completed"
        : bookingStatus;

  return (
    <div className="max-w-4xl space-y-8">
      <Link
        href="/student/lessons"
        className="inline-flex text-sm font-medium text-brand-deep-navy hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100"
      >
        &larr; Back to My Classes
      </Link>

      <header className="space-y-2">
        <p className="text-sm text-brand-muted dark:text-neutral-400">
          {lesson.kind === "INDIVIDUAL"
            ? "Individual lesson"
            : "Group lesson"}
        </p>

        <h2 className="text-3xl font-semibold tracking-tight text-brand-deep-navy dark:text-neutral-100">
          {lesson.title}
        </h2>

        <p className="text-sm text-brand-muted dark:text-neutral-400">
          View your lesson information and
          booking status.
        </p>
      </header>

      <section
        aria-labelledby="lesson-schedule-heading"
        className="space-y-5 rounded-xl border border-brand-border bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900"
      >
        <h3
          id="lesson-schedule-heading"
          className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100"
        >
          Lesson schedule
        </h3>

        <dl className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-1">
            <dt className="text-sm text-brand-muted dark:text-neutral-400">
              Starts
            </dt>

            <dd className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
              {formatDateTime(
                lesson.startsAt,
                lesson.timeZone,
              )}
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="text-sm text-brand-muted dark:text-neutral-400">
              Ends
            </dt>

            <dd className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
              {formatDateTime(
                lesson.endsAt,
                lesson.timeZone,
              )}
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="text-sm text-brand-muted dark:text-neutral-400">
              Duration
            </dt>

            <dd className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
              {duration} minutes
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="text-sm text-brand-muted dark:text-neutral-400">
              Time zone
            </dt>

            <dd className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
              {lesson.timeZone}
            </dd>
          </div>
        </dl>
      </section>

      {lesson.booking?.assessment && (
        <section
          aria-labelledby="teacher-feedback-heading"
          className="space-y-4 rounded-xl border border-brand-border bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900"
        >
          <div className="space-y-1">
            <h3
              id="teacher-feedback-heading"
              className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100"
            >
              Teacher feedback
            </h3>
            <p className="text-xs text-brand-muted dark:text-neutral-400">
              Published {formatDateTime(lesson.booking.assessment.publishedAt!, lesson.timeZone)}
            </p>
          </div>
          {([
            ["Observations", lesson.booking.assessment.observations],
            ["Strengths", lesson.booking.assessment.strengths],
            ["Areas for improvement", lesson.booking.assessment.areasForImprovement],
            ["Pronunciation notes", lesson.booking.assessment.pronunciationNotes],
            ["Next steps", lesson.booking.assessment.nextSteps],
          ] as const).filter(([, value]) => Boolean(value)).map(([label, value]) => (
            <div key={label} className="space-y-1">
              <h4 className="text-sm font-semibold text-brand-deep-navy dark:text-neutral-100">
                {label}
              </h4>
              <p className="whitespace-pre-wrap text-sm leading-6 text-brand-text dark:text-neutral-300">
                {value}
              </p>
            </div>
          ))}
        </section>
      )}

      <section
        aria-labelledby="lesson-booking-heading"
        className="space-y-5 rounded-xl border border-brand-border bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900"
      >
        <h3
          id="lesson-booking-heading"
          className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100"
        >
          Your booking
        </h3>

        {lesson.status === "PUBLISHED" &&
          lesson.booking?.status === "CONFIRMED" && (
            <StudentMeetingAccess lessonId={lesson.id} />
          )}

        <dl className="space-y-4">
          <div className="space-y-1">
            <dt className="text-sm text-brand-muted dark:text-neutral-400">
              Status
            </dt>

            <dd className="text-sm font-semibold text-brand-deep-navy dark:text-neutral-100">
              {displayStatus}
            </dd>
          </div>

          {lesson.booking?.requestedAt && (
            <div className="space-y-1">
              <dt className="text-sm text-brand-muted dark:text-neutral-400">
                Requested on
              </dt>

              <dd className="text-sm text-brand-text dark:text-neutral-100">
                {formatDateTime(
                  lesson.booking.requestedAt,
                  lesson.timeZone,
                )}
              </dd>
            </div>
          )}

          {lesson.booking?.confirmedAt && (
            <div className="space-y-1">
              <dt className="text-sm text-brand-muted dark:text-neutral-400">
                Confirmed on
              </dt>

              <dd className="text-sm text-brand-text dark:text-neutral-100">
                {formatDateTime(
                  lesson.booking.confirmedAt,
                  lesson.timeZone,
                )}
              </dd>
            </div>
          )}

          {lesson.booking?.declinedAt && (
            <div className="space-y-1">
              <dt className="text-sm text-brand-muted dark:text-neutral-400">
                Declined on
              </dt>

              <dd className="text-sm text-brand-text dark:text-neutral-100">
                {formatDateTime(
                  lesson.booking.declinedAt,
                  lesson.timeZone,
                )}
              </dd>
            </div>
          )}

          {lesson.booking?.cancelledAt && (
            <div className="space-y-1">
              <dt className="text-sm text-brand-muted dark:text-neutral-400">
                Cancelled on
              </dt>

              <dd className="text-sm text-brand-text dark:text-neutral-100">
                {formatDateTime(
                  lesson.booking.cancelledAt,
                  lesson.timeZone,
                )}
              </dd>
            </div>
          )}

          {!lesson.booking &&
            lesson.status === "PUBLISHED" && (
              <div className="space-y-1">
                <dt className="text-sm text-brand-muted dark:text-neutral-400">
                  Available places
                </dt>

                <dd className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
                  {lesson.remainingCapacity}
                </dd>
              </div>
            )}
        </dl>

        {lesson.canRequestBooking && (
          <div className="max-w-sm space-y-3 border-t border-brand-border pt-5 dark:border-neutral-800">
            <RequestBookingButton
              lessonId={lesson.id}
            />

            <p className="text-xs text-brand-muted dark:text-neutral-400">
              Your booking is subject to
              teacher confirmation.
            </p>
          </div>
        )}

        {lesson.canCancelBooking &&
          lesson.booking?.status === "REQUESTED" && (
            <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-700 dark:bg-amber-950 dark:text-amber-300">
              Your teacher has received your booking
              request. Confirmation is pending.
            </p>
          )}

        {lesson.canCancelBooking &&
          lesson.booking && (
            <div className="space-y-3 border-t border-brand-border pt-5 dark:border-neutral-800">
              <h4 className="text-sm font-semibold text-brand-deep-navy dark:text-neutral-100">
                Manage booking
              </h4>

              <p className="text-sm text-brand-muted dark:text-neutral-400">
                You may cancel your booking before
                the lesson begins.
              </p>

              <div className="max-w-lg">
                <CancelBookingButton
                  bookingId={lesson.booking.id}
                />
              </div>
            </div>
          )}

        {lesson.booking?.status === "CANCELLED" && (
          <p className="rounded-md bg-brand-surface p-3 text-sm text-brand-text dark:bg-neutral-800 dark:text-neutral-300">
            This booking has been cancelled.
            The record remains in your lesson history.
          </p>
        )}
      </section>
    </div>
  );
}

export default function StudentLessonDetailsPage({
  params,
}: LessonDetailsPageProps) {
  return (
    <Suspense
      fallback={
        <p
          role="status"
          className="p-6 text-sm text-brand-muted dark:text-neutral-400"
        >
          Loading lesson details...
        </p>
      }
    >
      <StudentLessonDetailsContent
        params={params}
      />
    </Suspense>
  );
}
