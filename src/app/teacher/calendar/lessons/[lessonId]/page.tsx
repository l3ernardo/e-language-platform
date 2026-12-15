
import Link from "next/link";
import { StatusBadge } from "@/app/components/ui/controls";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import {
  getTeacherLessonDetails,
  getEligibleLessonStudents,
} from "@/lib/booking/lesson-queries";

import { LessonControls } from "./lesson-controls";
import { StudentAssignment } from "./student-assignment";
import { BookingRequestControls } from "./booking-request-controls";
import { MeetingControls } from "./meeting-controls";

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

const lessonTones = { DRAFT: "neutral", PUBLISHED: "info", CANCELLED: "danger", COMPLETED: "neutral" } as const;

const bookingStatusLabels = {
  REQUESTED: "Requested",
  CONFIRMED: "Confirmed",
  DECLINED: "Declined",
  CANCELLED: "Cancelled",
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
    <div className="max-w-4xl space-y-6">
      <Link
        href="/teacher/calendar"
        className="text-sm text-neutral-500 hover:underline"
      >
        &larr; Back to calendar
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-workspace-border bg-workspace-surface p-6 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="space-y-2">
          <h2 className="text-2xl font-semibold tracking-tight">
            {lesson.title}
          </h2>

          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            {lesson.kind === "INDIVIDUAL"
              ? "Individual lesson"
              : "Group lesson"}
          </p>
        </div>

        <StatusBadge tone={lessonTones[lesson.status]}>
          {statusLabels[lesson.status]}
        </StatusBadge>
      </header>

      <section className="space-y-5 rounded-xl border border-workspace-border bg-workspace-surface p-6 dark:border-neutral-800 dark:bg-neutral-900">
        <h3 className="text-lg font-semibold">
          Lesson information
        </h3>

        <MeetingControls
          lessonId={lesson.id}
          status={lesson.status}
          meeting={lesson.meeting}
        />

        <dl className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-1">
            <dt className="text-sm text-neutral-500">Starts</dt>
            <dd className="text-sm font-medium">
              {formatLessonDate(lesson.startsAt, lesson.timeZone)}
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="text-sm text-neutral-500">Ends</dt>
            <dd className="text-sm font-medium">
              {formatLessonDate(lesson.endsAt, lesson.timeZone)}
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="text-sm text-neutral-500">Duration</dt>
            <dd className="text-sm font-medium">
              {duration} minutes
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="text-sm text-neutral-500">Time zone</dt>
            <dd className="text-sm font-medium">
              {lesson.timeZone}
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="text-sm text-neutral-500">Capacity</dt>
            <dd className="text-sm font-medium">
              {confirmedCount} / {lesson.capacity} confirmed
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="text-sm text-neutral-500">Available places</dt>
            <dd className="text-sm font-medium">
              {Math.max(0, lesson.capacity - confirmedCount)}
            </dd>
          </div>
        </dl>
      </section>

      <section className="space-y-4 rounded-xl border border-workspace-border bg-workspace-surface p-6 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-semibold">Participants</h3>

          <span className="text-sm text-neutral-500">
            {confirmedCount} / {lesson.capacity} confirmed · {pendingCount} pending
          </span>
        </div>

        {lesson.bookings.length === 0 ? (
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            No student bookings yet.
          </p>
        ) : (
          <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
            {lesson.bookings.map((booking) => (
              <li
                key={booking.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="text-sm font-medium">
                    {booking.student.name}
                  </p>

                  {booking.student.email && (
                    <p className="text-xs text-neutral-500">
                      {booking.student.email}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`inline-block rounded-md px-2.5 py-1 text-xs font-medium ${
                      booking.status === "CONFIRMED"
                        ? "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300"
                        : "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                    }`}
                  >
                    {bookingStatusLabels[booking.status]}
                  </span>

                  {isCompletedIndividualLesson &&
                    booking.status === "CONFIRMED" && (
                      <Link
                        href={`/teacher/class-assessments/${booking.id}`}
                        className="rounded-md border border-neutral-300 px-3 py-1.5 text-xs font-medium hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-800"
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
        <div role="status" className="p-6 text-sm text-neutral-500">
          Loading lesson...
        </div>
      }
    >
      <LessonDetailsContent {...props} />
    </Suspense>
  );
}
