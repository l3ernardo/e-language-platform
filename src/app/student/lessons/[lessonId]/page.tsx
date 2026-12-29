
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";
import { resolveStudentClassTimeZone } from "@/lib/students/student-dashboard-presentation";

import {
  getStudentLessonDetails,
} from "@/lib/booking/student-lesson-queries";

import {
  RequestBookingButton,
} from "../booking-controls";

import { studentCard, StudentStatus, studentFocusRing } from "../../components/student-page-ui";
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
  const { student } = await requireStudentWorkspaceAccess();

  const lesson =
    await getStudentLessonDetails(lessonId);

  if (!lesson) {
    notFound();
  }

  const { timeZone, local } = resolveStudentClassTimeZone(lesson.timeZone, student.timeZone);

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
    <div className="min-w-0 max-w-5xl space-y-5 sm:space-y-6">
      <Link
        href="/student/lessons"
        className={"inline-flex min-h-11 items-center rounded-md text-sm font-semibold text-[#5141a5] hover:underline dark:text-violet-200 " + studentFocusRing}
      >
        &larr; Back to My Classes
      </Link>

      <header className="space-y-2">
        <p className="text-sm text-brand-muted dark:text-neutral-400">
          {lesson.kind === "INDIVIDUAL"
            ? "Individual lesson"
            : "Group lesson"}
        </p>

        <h2 className="break-words [overflow-wrap:anywhere] text-2xl font-bold tracking-tight text-brand-deep-navy sm:text-[32px] dark:text-neutral-100">
          {lesson.title}
        </h2>

        <p className="text-sm text-brand-muted dark:text-neutral-400">
          View your lesson information and
          booking status.
        </p>
      </header>

      <section
        aria-labelledby="lesson-schedule-heading"
        className={studentCard + " space-y-5"}
      >
        <h3
          id="lesson-schedule-heading"
          className="text-lg font-bold text-brand-deep-navy dark:text-neutral-100"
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
                timeZone,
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
                timeZone,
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
              {local ? "Local time (" + timeZone + ")" : timeZone}
            </dd>
          </div>
        </dl>
      </section>

      {lesson.booking?.assessment && (
        <section
          aria-labelledby="teacher-feedback-heading"
          className={studentCard + " space-y-4 scroll-mt-24"}
        >
          <div className="space-y-1">
            <h3
              id="teacher-feedback-heading"
              className="scroll-mt-24 text-lg font-bold text-brand-deep-navy dark:text-neutral-100"
            >
              Teacher feedback
            </h3>
            <p className="text-xs text-brand-muted dark:text-neutral-400">
              Published {formatDateTime(lesson.booking.assessment.publishedAt!, timeZone)}
            </p>
          </div>
          {([
            ["Observations", lesson.booking.assessment.observations],
            ["Strengths", lesson.booking.assessment.strengths],
            ["Areas for improvement", lesson.booking.assessment.areasForImprovement],
            ["Pronunciation notes", lesson.booking.assessment.pronunciationNotes],
            ["Next steps", lesson.booking.assessment.nextSteps],
          ] as const).filter(([, value]) => Boolean(value)).map(([label, value]) => (
            <div key={label} className={"min-w-0 space-y-1 rounded-lg p-4 " + (label === "Strengths" ? "bg-[#e3f4e9] text-[#215d43] dark:bg-emerald-950 dark:text-emerald-200" : label === "Areas for improvement" ? "bg-[#fbf0d8] text-[#79510e] dark:bg-amber-950 dark:text-amber-200" : label === "Next steps" ? "bg-[#eeebfa] text-[#5141a5] dark:bg-[#28213e] dark:text-violet-200" : "bg-[#f5f4fa] dark:bg-neutral-800")}>
              <h4 className="text-sm font-bold">{label}</h4>
              <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm leading-6">{value}</p>
            </div>
          ))}
        </section>
      )}

      <section aria-labelledby="lesson-teacher-heading" className={studentCard + " space-y-3"}>
        <h3 id="lesson-teacher-heading" className="text-lg font-bold text-brand-deep-navy dark:text-neutral-100">Your teacher</h3>
        <div className="flex items-center gap-3">
          {lesson.teacher.image ? <img src={lesson.teacher.image} alt="" className="size-11 rounded-full object-cover" /> : <div aria-hidden="true" className="flex size-11 items-center justify-center rounded-full bg-[#eeebfa] text-sm font-bold text-[#5141a5] dark:bg-violet-950 dark:text-violet-200">{lesson.teacher.name.slice(0, 1).toUpperCase()}</div>}
          <p className="text-sm font-semibold text-brand-deep-navy dark:text-neutral-100">{lesson.teacher.name}</p>
        </div>
      </section>

      <section
        aria-labelledby="lesson-booking-heading"
        className={studentCard + " space-y-5"}
      >
        <h3
          id="lesson-booking-heading"
          className="text-lg font-bold text-brand-deep-navy dark:text-neutral-100"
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

            <dd><StudentStatus tone={displayStatus === "Confirmed" || displayStatus === "Completed" ? "green" : displayStatus === "Awaiting teacher confirmation" ? "amber" : displayStatus === "Declined" || displayStatus === "Lesson cancelled" ? "red" : "neutral"}>{displayStatus}</StudentStatus></dd>
          </div>

          {lesson.booking?.requestedAt && (
            <div className="space-y-1">
              <dt className="text-sm text-brand-muted dark:text-neutral-400">
                Requested on
              </dt>

              <dd className="text-sm text-brand-text dark:text-neutral-100">
                {formatDateTime(
                  lesson.booking.requestedAt,
                  timeZone,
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
                  timeZone,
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
                  timeZone,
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
                  timeZone,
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
                Review the cancellation deadline or notify your teacher if you cannot attend.
              </p>

              <Link
                href={`/student/lessons/${lesson.id}/manage`}
                className="inline-flex min-h-10 w-full max-w-sm items-center justify-center rounded-lg bg-brand-deep-navy px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
              >
                Manage booking
              </Link>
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
