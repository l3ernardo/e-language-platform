
import Link from "next/link";

import type {
  AvailableStudentLesson,
  StudentLessonBooking,
} from "@/lib/booking/student-lesson-queries";

import { RequestBookingButton } from "./booking-controls";

type BookingListProps = {
  title: string;
  description?: string;
  bookings: StudentLessonBooking[];
  emptyMessage: string;
};

type AvailableLessonsProps = {
  lessons: AvailableStudentLesson[];
};

const bookingStatusLabels = {
  REQUESTED: "Awaiting teacher confirmation",
  CONFIRMED: "Confirmed",
  DECLINED: "Declined",
  CANCELLED: "Cancelled",
};

const bookingStatusStyles = {
  REQUESTED:
    "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",

  CONFIRMED:
    "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300",

  DECLINED:
    "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",

  CANCELLED:
    "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400",
};

function formatDate(
  value: string,
  timeZone: string,
) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone,
  }).format(new Date(value));
}

function formatTime(
  value: string,
  timeZone: string,
) {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).format(new Date(value));
}

function formatDuration(
  startsAt: string,
  endsAt: string,
) {
  const duration =
    (new Date(endsAt).getTime() -
      new Date(startsAt).getTime()) /
    60_000;

  return `${duration} minutes`;
}

function LessonDetailsLink({
  lessonId,
  lessonTitle,
}: {
  lessonId: string;
  lessonTitle: string;
}) {
  return (
    <Link
      href={`/student/lessons/${lessonId}`}
      aria-label={`View details for ${lessonTitle}`}
      className="inline-flex w-full items-center justify-center rounded-md border border-brand-deep-navy px-4 py-2.5 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
    >
      View details
    </Link>
  );
}

export function BookingList({
  title,
  description,
  bookings,
  emptyMessage,
}: BookingListProps) {
  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h3 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
          {title}
        </h3>

        {description && (
          <p className="text-sm text-brand-muted dark:text-neutral-400">
            {description}
          </p>
        )}
      </div>

      {bookings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-brand-border bg-brand-surface p-6 dark:border-neutral-700 dark:bg-neutral-900">
          <p className="text-sm text-brand-muted dark:text-neutral-400">
            {emptyMessage}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {bookings.map((booking) => {
            const lesson = booking.lesson;

            const isLessonCancelled =
              lesson.status === "CANCELLED";

            const isLessonCompleted =
              lesson.status === "COMPLETED" &&
              booking.status === "CONFIRMED";

            return (
              <article
                key={booking.id}
                className="space-y-4 rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
              >
                <div className="space-y-1">
                  <p className="text-xs font-medium text-brand-muted dark:text-neutral-400">
                    {formatDate(
                      lesson.startsAt,
                      lesson.timeZone,
                    )}
                  </p>

                  <h4 className="font-semibold text-brand-deep-navy dark:text-neutral-100">
                    {lesson.title}
                  </h4>

                  <p className="text-sm text-brand-muted dark:text-neutral-400">
                    {lesson.kind === "INDIVIDUAL"
                      ? "Individual lesson"
                      : "Group lesson"}
                  </p>
                </div>

                <div className="space-y-1">
                  <p className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
                    {formatTime(
                      lesson.startsAt,
                      lesson.timeZone,
                    )}
                    {" – "}
                    {formatTime(
                      lesson.endsAt,
                      lesson.timeZone,
                    )}
                  </p>

                  <p className="text-xs text-brand-muted dark:text-neutral-400">
                    {formatDuration(
                      lesson.startsAt,
                      lesson.endsAt,
                    )}
                    {" · "}
                    {lesson.timeZone}
                  </p>
                </div>

                <div className="space-y-3 border-t border-brand-border pt-3 dark:border-neutral-800">
                  {isLessonCancelled ? (
                    <span className="rounded-md bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 dark:bg-red-950 dark:text-red-300">
                      Lesson cancelled
                    </span>
                  ) : isLessonCompleted ? (
                    <span className="rounded-md bg-brand-surface px-2.5 py-1 text-xs font-medium text-brand-deep-navy dark:bg-neutral-800 dark:text-neutral-100">
                      Completed
                    </span>
                  ) : (
                    <span
                      className={`inline-block rounded-md px-2.5 py-1 text-xs font-medium ${bookingStatusStyles[booking.status]}`}
                    >
                      {
                        bookingStatusLabels[
                          booking.status
                        ]
                      }
                    </span>
                  )}

                  <LessonDetailsLink
                    lessonId={lesson.id}
                    lessonTitle={lesson.title}
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function AvailableLessons({
  lessons,
}: AvailableLessonsProps) {
  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h3 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
          Available lessons
        </h3>

        <p className="text-sm text-brand-muted dark:text-neutral-400">
          Discover upcoming lessons published by
          your teacher.
        </p>
      </div>

      {lessons.length === 0 ? (
        <div className="rounded-xl border border-dashed border-brand-border bg-brand-surface p-6 dark:border-neutral-700 dark:bg-neutral-900">
          <p className="text-sm text-brand-muted dark:text-neutral-400">
            There are no available lessons at
            the moment.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {lessons.map((lesson) => (
            <article
              key={lesson.id}
              className="space-y-4 rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
            >
              <div className="space-y-1">
                <p className="text-xs font-medium text-brand-muted dark:text-neutral-400">
                  {formatDate(
                    lesson.startsAt,
                    lesson.timeZone,
                  )}
                </p>

                <h4 className="font-semibold text-brand-deep-navy dark:text-neutral-100">
                  {lesson.title}
                </h4>

                <p className="text-sm text-brand-muted dark:text-neutral-400">
                  {lesson.kind === "INDIVIDUAL"
                    ? "Individual lesson"
                    : "Group lesson"}
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
                  {formatTime(
                    lesson.startsAt,
                    lesson.timeZone,
                  )}
                  {" – "}
                  {formatTime(
                    lesson.endsAt,
                    lesson.timeZone,
                  )}
                </p>

                <p className="text-xs text-brand-muted dark:text-neutral-400">
                  {formatDuration(
                    lesson.startsAt,
                    lesson.endsAt,
                  )}
                  {" · "}
                  {lesson.timeZone}
                </p>
              </div>

              <div className="space-y-3 border-t border-brand-border pt-3 dark:border-neutral-800">
                <span className="inline-block rounded-md bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700 dark:bg-green-950 dark:text-green-300">
                  Requests open
                </span>

                {lesson.remainingCapacity > 0 && (
                  <RequestBookingButton
                    lessonId={lesson.id}
                  />
                )}

                <LessonDetailsLink
                  lessonId={lesson.id}
                  lessonTitle={lesson.title}
                />

                <p className="text-xs leading-5 text-brand-muted dark:text-neutral-400">
                  Your booking is subject to
                  teacher confirmation.
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
