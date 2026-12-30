import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { getTeacherLessonDetails } from "@/lib/booking/lesson-queries";
import { googleMeetUrlSchema } from "@/lib/validations/meeting.schema";

type ClassWorkspacePageProps = {
  params: Promise<{ lessonId: string }>;
};

const lessonStatus = {
  DRAFT: "Draft",
  PUBLISHED: "Confirmed",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
} as const;

const bookingStatus = {
  REQUESTED: "Booking requested",
  CONFIRMED: "Confirmed",
  DECLINED: "Declined",
  CANCELLED: "Cancelled",
} as const;

function formatClassDate(value: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  }).format(new Date(value));
}

async function ClassWorkspaceContent({ params }: ClassWorkspacePageProps) {
  const { lessonId } = await params;
  const lesson = await getTeacherLessonDetails(lessonId);

  if (!lesson) notFound();

  const confirmedBookings = lesson.bookings.filter(
    (booking) => booking.status === "CONFIRMED",
  );
  const meetingUrlResult = googleMeetUrlSchema.safeParse(
    lesson.meeting?.meetingUrl,
  );
  const liveMeetingUrl =
    lesson.status === "PUBLISHED" &&
    new Date(lesson.endsAt).getTime() > Date.now() &&
    meetingUrlResult.success
      ? meetingUrlResult.data
      : null;

  return (
    <div className="@container min-w-0 space-y-5">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-brand-muted dark:text-neutral-400">
        <Link href="/teacher" className="hover:underline">Dashboard</Link>
        <span aria-hidden="true">/</span>
        <Link href="/teacher/calendar" className="hover:underline">Calendar</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page" className="font-medium text-brand-deep-navy dark:text-neutral-100">Class Workspace</span>
      </nav>

      <section className="rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-violet">
              {lesson.kind === "GROUP" ? "Group lesson" : "Individual lesson"}
            </p>
            <h1 className="break-words text-2xl font-bold tracking-tight text-brand-deep-navy dark:text-neutral-100 sm:text-3xl">
              {lesson.title}
            </h1>
            <p className="text-sm text-brand-muted dark:text-neutral-400">
              {formatClassDate(lesson.startsAt, lesson.timeZone)} · {Math.round((new Date(lesson.endsAt).getTime() - new Date(lesson.startsAt).getTime()) / 60000)} minutes
            </p>
            <p className="text-sm">
              {confirmedBookings.length === 0
                ? "No confirmed learners yet"
                : confirmedBookings.map((booking) => booking.student.name).join(", ")}
            </p>
          </div>
          <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${lesson.status === "CANCELLED" ? "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300" : lesson.status === "COMPLETED" ? "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300" : "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300"}`}>
            {lessonStatus[lesson.status]}
          </span>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          {liveMeetingUrl ? (
            <a
              href={liveMeetingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-violet px-5 py-2.5 text-sm font-semibold text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
            >
              Join live class
            </a>
          ) : (
            <p className="self-center text-sm text-brand-muted dark:text-neutral-400">
              {lesson.status === "COMPLETED"
                ? "This class has been completed."
                : lesson.status === "CANCELLED"
                  ? "This class was cancelled."
                  : "A live meeting link will appear here when it is available."}
            </p>
          )}
          <Link
            href={`/teacher/calendar/lessons/${lesson.id}`}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-brand-border px-4 py-2.5 text-sm font-semibold text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
          >
            Manage class details
          </Link>
        </div>
      </section>

      <div className="grid min-w-0 gap-4 @min-[52rem]:grid-cols-[minmax(0,1.15fr)_minmax(17rem,0.85fr)]">
        <div className="min-w-0 space-y-4">
          <section className="rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-brand-deep-navy dark:text-neutral-100">Class Plan</h2>
              <span className="text-xs text-brand-muted dark:text-neutral-400">Teacher-only</span>
            </div>
            <div className="mt-3 rounded-lg bg-brand-surface p-4 dark:bg-neutral-800/60">
              <p className="text-sm font-semibold text-brand-deep-navy dark:text-neutral-100">Lesson-plan associations are not exposed by the current lesson record.</p>
              <p className="mt-1 text-sm leading-6 text-brand-muted dark:text-neutral-400">
                This workspace does not create or copy planning documents. Use the existing Content Library to access and manage authorized teaching content.
              </p>
              <Link href="/teacher/content" className="mt-3 inline-flex min-h-9 items-center text-sm font-semibold text-brand-violet hover:underline">
                Open Content Library <span aria-hidden="true">›</span>
              </Link>
            </div>
          </section>

          <section className="rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900 sm:p-5">
            <h2 className="text-lg font-bold text-brand-deep-navy dark:text-neutral-100">Teaching Resources</h2>
            <div className="mt-3 rounded-lg bg-brand-surface p-4 dark:bg-neutral-800/60">
              <p className="text-sm font-semibold text-brand-deep-navy dark:text-neutral-100">No linked resources found</p>
              <p className="mt-1 text-sm leading-6 text-brand-muted dark:text-neutral-400">
                The current lesson record does not expose linked resource associations. Existing authorized resources remain available in the Content Library.
              </p>
              <Link href="/teacher/content" className="mt-3 inline-flex min-h-9 items-center text-sm font-semibold text-brand-violet hover:underline">
                View Content Library <span aria-hidden="true">›</span>
              </Link>
            </div>
          </section>
        </div>

        <div className="min-w-0 space-y-4">
          <section className="rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900 sm:p-5">
            <h2 className="text-lg font-bold text-brand-deep-navy dark:text-neutral-100">Student Preparation</h2>
            {lesson.bookings.length === 0 ? (
              <p className="mt-3 text-sm text-brand-muted dark:text-neutral-400">No learner bookings are associated with this class.</p>
            ) : (
              <ul className="mt-3 divide-y divide-brand-border dark:divide-neutral-800">
                {lesson.bookings.map((booking) => (
                  <li key={booking.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div className="min-w-0">
                      <Link href={`/teacher/students/${booking.student.id}`} className="text-sm font-semibold text-brand-deep-navy hover:underline dark:text-neutral-100">
                        {booking.student.name}
                      </Link>
                      <p className="mt-1 text-xs text-brand-muted dark:text-neutral-400">{bookingStatus[booking.status]}</p>
                    </div>
                    <Link href={`/teacher/students/${booking.student.id}`} className="text-xs font-semibold text-brand-violet hover:underline">
                      Student profile
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs leading-5 text-brand-muted dark:text-neutral-400">
              Booking status is shown from the existing lesson record. It is not a self-study completion or proficiency assessment.
            </p>
          </section>

          {lesson.status === "COMPLETED" && (
            <section className="rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900 sm:p-5">
              <h2 className="text-lg font-bold text-brand-deep-navy dark:text-neutral-100">After class · Class Feedback</h2>
              {confirmedBookings.length === 0 ? (
                <p className="mt-3 text-sm text-brand-muted dark:text-neutral-400">No confirmed learner booking is available for feedback.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {confirmedBookings.map((booking) => (
                    <li key={booking.id} className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm text-brand-deep-navy dark:text-neutral-100">{booking.student.name}</span>
                      <Link href={`/teacher/class-assessments/${booking.id}`} className="text-xs font-semibold text-brand-violet hover:underline">
                        Review feedback <span aria-hidden="true">›</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ClassWorkspacePage(props: ClassWorkspacePageProps) {
  return (
    <Suspense fallback={<p role="status" className="p-6 text-sm text-brand-muted dark:text-neutral-400">Loading class workspace...</p>}>
      <ClassWorkspaceContent {...props} />
    </Suspense>
  );
}
