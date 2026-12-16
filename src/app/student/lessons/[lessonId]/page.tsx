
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
        className="inline-flex text-sm font-medium text-neutral-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 dark:text-neutral-400"
      >
        &larr; Back to My Lessons
      </Link>

      <header className="space-y-2">
        <p className="text-sm text-neutral-500">
          {lesson.kind === "INDIVIDUAL"
            ? "Individual lesson"
            : "Group lesson"}
        </p>

        <h2 className="text-3xl font-semibold tracking-tight">
          {lesson.title}
        </h2>

        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          View your lesson information and
          booking status.
        </p>
      </header>

      <section
        aria-labelledby="lesson-schedule-heading"
        className="space-y-5 rounded-lg border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900"
      >
        <h3
          id="lesson-schedule-heading"
          className="text-lg font-semibold"
        >
          Lesson schedule
        </h3>

        <dl className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-1">
            <dt className="text-sm text-neutral-500">
              Starts
            </dt>

            <dd className="text-sm font-medium">
              {formatDateTime(
                lesson.startsAt,
                lesson.timeZone,
              )}
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="text-sm text-neutral-500">
              Ends
            </dt>

            <dd className="text-sm font-medium">
              {formatDateTime(
                lesson.endsAt,
                lesson.timeZone,
              )}
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="text-sm text-neutral-500">
              Duration
            </dt>

            <dd className="text-sm font-medium">
              {duration} minutes
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="text-sm text-neutral-500">
              Time zone
            </dt>

            <dd className="text-sm font-medium">
              {lesson.timeZone}
            </dd>
          </div>
        </dl>
      </section>

      {lesson.booking?.assessment && (
        <section
          aria-labelledby="teacher-feedback-heading"
          className="space-y-4 rounded-lg border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900"
        >
          <div className="space-y-1">
            <h3 id="teacher-feedback-heading" className="text-lg font-semibold">
              Teacher feedback
            </h3>
            <p className="text-xs text-neutral-500">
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
              <h4 className="text-sm font-semibold">{label}</h4>
              <p className="whitespace-pre-wrap text-sm leading-6 text-neutral-700 dark:text-neutral-300">{value}</p>
            </div>
          ))}
        </section>
      )}

      <section
        aria-labelledby="lesson-booking-heading"
        className="space-y-5 rounded-lg border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900"
      >
        <h3
          id="lesson-booking-heading"
          className="text-lg font-semibold"
        >
          Your booking
        </h3>

        {lesson.status === "PUBLISHED" &&
          lesson.booking?.status === "CONFIRMED" && (
            <StudentMeetingAccess lessonId={lesson.id} />
          )}

        <dl className="space-y-4">
          <div className="space-y-1">
            <dt className="text-sm text-neutral-500">
              Status
            </dt>

            <dd className="text-sm font-semibold">
              {displayStatus}
            </dd>
          </div>

          {lesson.booking?.requestedAt && (
            <div className="space-y-1">
              <dt className="text-sm text-neutral-500">
                Requested on
              </dt>

              <dd className="text-sm">
                {formatDateTime(
                  lesson.booking.requestedAt,
                  lesson.timeZone,
                )}
              </dd>
            </div>
          )}

          {lesson.booking?.confirmedAt && (
            <div className="space-y-1">
              <dt className="text-sm text-neutral-500">
                Confirmed on
              </dt>

              <dd className="text-sm">
                {formatDateTime(
                  lesson.booking.confirmedAt,
                  lesson.timeZone,
                )}
              </dd>
            </div>
          )}

          {lesson.booking?.declinedAt && (
            <div className="space-y-1">
              <dt className="text-sm text-neutral-500">
                Declined on
              </dt>

              <dd className="text-sm">
                {formatDateTime(
                  lesson.booking.declinedAt,
                  lesson.timeZone,
                )}
              </dd>
            </div>
          )}

          {lesson.booking?.cancelledAt && (
            <div className="space-y-1">
              <dt className="text-sm text-neutral-500">
                Cancelled on
              </dt>

              <dd className="text-sm">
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
                <dt className="text-sm text-neutral-500">
                  Available places
                </dt>

                <dd className="text-sm font-medium">
                  {lesson.remainingCapacity}
                </dd>
              </div>
            )}
        </dl>

        {lesson.canRequestBooking && (
          <div className="max-w-sm space-y-3 border-t border-neutral-200 pt-5 dark:border-neutral-800">
            <RequestBookingButton
              lessonId={lesson.id}
            />

            <p className="text-xs text-neutral-500">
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
            <div className="space-y-3 border-t border-neutral-200 pt-5 dark:border-neutral-800">
              <h4 className="text-sm font-semibold">
                Manage booking
              </h4>

              <p className="text-sm text-neutral-600 dark:text-neutral-400">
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
          <p className="rounded-md bg-neutral-100 p-3 text-sm text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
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
          className="p-6 text-sm text-neutral-500"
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
