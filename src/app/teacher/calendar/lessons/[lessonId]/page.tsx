import { getAttendanceLabel } from "@/lib/booking/absence-review-policy";

import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAbsenceReasonLabel } from "@/lib/booking/absence-reasons";

import {
  getTeacherLessonDetails,
  getEligibleLessonStudents,
} from "@/lib/booking/lesson-queries";

import { LessonControls } from "./lesson-controls";
import { StudentAssignment } from "./student-assignment";
import { BookingRequestControls } from "./booking-request-controls";
import { MeetingControls } from "./meeting-controls";
import { LessonAttendanceControl } from "./lesson-attendance-control";

type LessonPageProps = {
  params: Promise<{
    lessonId: string;
  }>;
};

const statusLabels = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
};

const bookingStatusLabels = {
  REQUESTED: "Requested",
  CONFIRMED: "Confirmed",
  DECLINED: "Declined",
  CANCELLED: "Cancelled",
};

const statusClasses = {
  DRAFT: "bg-[#eeebfa] text-[#5141a5] dark:bg-violet-950 dark:text-violet-200",
  PUBLISHED: "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300",
  CANCELLED: "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",
  COMPLETED: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
};

const bookingStatusClasses = {
  REQUESTED: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  CONFIRMED: "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300",
  DECLINED: "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",
  CANCELLED: "bg-brand-surface text-brand-muted dark:bg-neutral-800 dark:text-neutral-300",
};

function formatLessonDate(value: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone,
  }).format(new Date(value));
}

async function LessonDetailsContent({
  params,
}: LessonPageProps) {
  const { lessonId } = await params;

  const lesson = await getTeacherLessonDetails(lessonId);

  if (!lesson) {
    notFound();
  }

  const confirmedCount = lesson.bookings.filter(
    (booking) => booking.status === "CONFIRMED",
  ).length;

  const pendingCount = lesson.bookings.filter(
    (booking) => booking.status === "REQUESTED",
  ).length;

  const duration =
    (new Date(lesson.endsAt).getTime() -
      new Date(lesson.startsAt).getTime()) /
    60_000;

  const canAssignStudents =
    lesson.status === "PUBLISHED" &&
    new Date(lesson.startsAt) > new Date();

  const isCompletedIndividualLesson =
    lesson.kind === "INDIVIDUAL" &&
    new Date(lesson.endsAt) < new Date();

  const excludedStudentIds = new Set(
    lesson.bookings
      .filter((booking) => booking.status !== "REQUESTED")
      .map((booking) => booking.studentId),
  );

  const eligibleStudents = canAssignStudents
    ? (await getEligibleLessonStudents()).filter(
        (student) => !excludedStudentIds.has(student.id),
      )
    : [];

  return (
    <div className="@container min-w-0 max-w-5xl space-y-5">
      <Link
        href="/teacher/calendar"
        className="text-sm font-medium text-brand-deep-navy hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100"
      >
        &larr; Back to calendar
      </Link>

      <header className="flex min-w-0 flex-wrap items-start justify-between gap-4 rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="min-w-0 space-y-2">
          <h1 className="break-words text-3xl font-bold tracking-tight text-brand-deep-navy dark:text-neutral-100">
            {lesson.title}
          </h1>

          <p className="text-sm text-brand-muted dark:text-neutral-400">
            {lesson.kind === "INDIVIDUAL"
              ? "Individual lesson"
              : "Group lesson"}
          </p>
        </div>

        <span className={`rounded-full px-3 py-1.5 text-xs font-medium ${statusClasses[lesson.status]}`}>
          {statusLabels[lesson.status]}
        </span>
      </header>

      <section className="space-y-5 rounded-xl border border-brand-border bg-white p-4 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900">
        <h3 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
          Lesson information
        </h3>

        <MeetingControls
          lessonId={lesson.id}
          status={lesson.status}
          meeting={lesson.meeting}
        />

        <dl className="grid gap-3 @min-[34rem]:grid-cols-2 @min-[54rem]:grid-cols-3">
          <div className="min-w-0 space-y-1 rounded-lg bg-[#f5f4fa] p-3 dark:bg-neutral-800/60">
            <dt className="text-sm text-brand-muted dark:text-neutral-400">Starts</dt>
            <dd className="break-words text-sm font-semibold text-brand-text dark:text-neutral-200">
              {formatLessonDate(lesson.startsAt, lesson.timeZone)}
            </dd>
          </div>

          <div className="min-w-0 space-y-1 rounded-lg bg-[#f5f4fa] p-3 dark:bg-neutral-800/60">
            <dt className="text-sm text-brand-muted dark:text-neutral-400">Ends</dt>
            <dd className="break-words text-sm font-semibold text-brand-text dark:text-neutral-200">
              {formatLessonDate(lesson.endsAt, lesson.timeZone)}
            </dd>
          </div>

          <div className="min-w-0 space-y-1 rounded-lg bg-[#f5f4fa] p-3 dark:bg-neutral-800/60">
            <dt className="text-sm text-brand-muted dark:text-neutral-400">Duration</dt>
            <dd className="break-words text-sm font-semibold text-brand-text dark:text-neutral-200">
              {duration} minutes
            </dd>
          </div>

          <div className="min-w-0 space-y-1 rounded-lg bg-[#f5f4fa] p-3 dark:bg-neutral-800/60">
            <dt className="text-sm text-brand-muted dark:text-neutral-400">Time zone</dt>
            <dd className="break-words text-sm font-semibold text-brand-text dark:text-neutral-200">
              {lesson.timeZone}
            </dd>
          </div>

          <div className="min-w-0 space-y-1 rounded-lg bg-[#f5f4fa] p-3 dark:bg-neutral-800/60">
            <dt className="text-sm text-brand-muted dark:text-neutral-400">Capacity</dt>
            <dd className="break-words text-sm font-semibold text-brand-text dark:text-neutral-200">
              {confirmedCount} / {lesson.capacity} confirmed
            </dd>
          </div>

          <div className="min-w-0 space-y-1 rounded-lg bg-[#f5f4fa] p-3 dark:bg-neutral-800/60">
            <dt className="text-sm text-brand-muted dark:text-neutral-400">Available places</dt>
            <dd className="break-words text-sm font-semibold text-brand-text dark:text-neutral-200">
              {Math.max(0, lesson.capacity - confirmedCount)}
            </dd>
          </div>
        </dl>
      </section>

      <section className="space-y-4 rounded-xl border border-brand-border bg-white p-4 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">Participants</h3>

          <span className="text-sm text-brand-muted dark:text-neutral-400">
            {confirmedCount} / {lesson.capacity} confirmed · {pendingCount} pending
          </span>
        </div>

        {lesson.bookings.length === 0 ? (
          <p className="text-sm text-brand-muted dark:text-neutral-400">
            No student bookings yet.
          </p>
        ) : (
          <ul className="divide-y divide-brand-border dark:divide-neutral-800">
            {lesson.bookings.map((booking) => (
              <li
                key={booking.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
                    {booking.student.name}
                  </p>

                  {booking.student.email && (
                    <p className="text-xs text-brand-muted dark:text-neutral-400">
                      {booking.student.email}
                    </p>
                  )}
                  {booking.absenceNotifiedAt && (
                    <div className="mt-1 max-w-xl space-y-1 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                      <p className="font-semibold">{booking.absenceReviewVersion > 0 ? "Absence review completed" : "Absence reported · Subject to review"}</p>
                      <p>Reported on {formatLessonDate(booking.absenceNotifiedAt, lesson.timeZone)}.</p>
                      {getAbsenceReasonLabel(booking.absenceReason) && <p>Reason: {getAbsenceReasonLabel(booking.absenceReason)}</p>}
                      {booking.absenceDetails && <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{booking.absenceDetails}</p>}
                    </div>
                  )}
                  {booking.status === "DECLINED" && booking.declineReason && (
                    <p className="mt-1 max-w-xl text-xs text-brand-muted dark:text-neutral-400">
                      Reason: {booking.declineReason}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${bookingStatusClasses[booking.status]}`}
                  >
                    {bookingStatusLabels[booking.status]}
                  </span>

                  {isCompletedIndividualLesson && booking.status === "CONFIRMED" && (booking.absenceReviewVersion > 0 || booking.attendanceStatus === "EXCUSED_ABSENCE" ? (
                    <p className="text-sm font-medium text-brand-muted">Attendance: {getAttendanceLabel(booking.attendanceStatus)}</p>
                  ) : (
                    <LessonAttendanceControl
                      bookingId={booking.id}
                      initialStatus={booking.attendanceStatus}
                    />
                  ))}

                  {isCompletedIndividualLesson &&
                    booking.status === "CONFIRMED" && (
                      <Link
                        href={`/teacher/class-assessments/${booking.id}`}
                        className="min-h-9 rounded-lg border border-brand-border px-3 py-1.5 text-xs font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
                      >
                        Class assessment
                      </Link>
                    )}

                  {booking.status === "REQUESTED" &&
                    lesson.status === "PUBLISHED" && (
                      <BookingRequestControls
                        bookingId={booking.id}
                        studentName={booking.student.name}
                        canConfirm={
                          canAssignStudents &&
                          confirmedCount < lesson.capacity
                        }
                      />
                    )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {canAssignStudents && (
        <StudentAssignment
          key={`${lesson.id}:${lesson.revision}:${lesson.bookings.map((booking) => `${booking.id}:${booking.status}`).join(",")}`}
          lessonId={lesson.id}
          revision={lesson.revision}
          capacity={lesson.capacity}
          confirmedCount={confirmedCount}
          students={eligibleStudents}
        />
      )}

      <LessonControls
        key={`${lesson.id}:${lesson.revision}`}
        lessonId={lesson.id}
        revision={lesson.revision}
        status={lesson.status}
      />
    </div>
  );
}

export default function LessonDetailsPage(props: LessonPageProps) {
  return (
    <Suspense
      fallback={
        <div role="status" className="p-6 text-sm text-brand-muted dark:text-neutral-400">
          Loading lesson...
        </div>
      }
    >
      <LessonDetailsContent {...props} />
    </Suspense>
  );
}
