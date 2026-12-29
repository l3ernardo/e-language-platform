import { expirePendingBookingRequestsForTeacher } from "@/lib/booking/booking-expiry";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";
import { formatStudentClassSchedule, resolveStudentClassTimeZone } from "@/lib/students/student-dashboard-presentation";
import { getStudentLessonDetails } from "@/lib/booking/student-lesson-queries";
import { RequestBookingButton } from "../booking-controls";
import { studentCard, StudentStatus, studentFocusRing } from "../../components/student-page-ui";
import { StudentMeetingAccess } from "./meeting-access";
import { bookingSecondaryAction, canOpenBookingManagement } from "./booking-management-ui";

type LessonDetailsPageProps = { params: Promise<{ lessonId: string }> };

const bookingStatusLabels = {
  REQUESTED: "Awaiting teacher confirmation",
  CONFIRMED: "Confirmed",
  DECLINED: "Declined",
  CANCELLED: "Cancelled",
};

function formatDateTime(value: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeStyle: "short", timeZone }).format(new Date(value));
}

async function StudentLessonDetailsContent({ params }: LessonDetailsPageProps) {
  const { lessonId } = await params;
  const { student } = await requireStudentWorkspaceAccess();
  if (student.teacherId) await expirePendingBookingRequestsForTeacher(student.teacherId);
  const lesson = await getStudentLessonDetails(lessonId);
  if (!lesson) notFound();

  const booking = lesson.booking;
  const { timeZone } = resolveStudentClassTimeZone(lesson.timeZone, student.timeZone);
  const schedule = formatStudentClassSchedule(lesson, student.timeZone);
  const displayStatus = booking?.expiredAt ? "Expired" : booking?.status === "CANCELLED" ? "Cancelled"
    : lesson.status === "CANCELLED" ? "Lesson cancelled"
    : lesson.status === "COMPLETED" && booking?.status === "CONFIRMED" ? "Completed"
    : booking ? bookingStatusLabels[booking.status] : "Not booked";
  const statusTone = displayStatus === "Confirmed" || displayStatus === "Completed" ? "green"
    : displayStatus === "Awaiting teacher confirmation" ? "amber"
    : displayStatus === "Declined" || displayStatus === "Lesson cancelled" || displayStatus === "Cancelled" ? "red" : "neutral";
  const teacherInitials = lesson.teacher.name.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]?.toUpperCase()).join("") || "T";
  const bookingEvents = [
    ["Requested on", booking?.requestedAt],
    ["Confirmed on", booking?.confirmedAt],
    ["Declined on", booking?.declinedAt],
    [booking?.expiredAt ? "Expired on" : "Cancelled on", booking?.cancelledAt],
  ] as const;

  return (
    <div className="mx-auto min-w-0 max-w-3xl space-y-5 sm:space-y-6">
      <Link href="/student/lessons" className={bookingSecondaryAction + " -ml-4"}>‹ My Classes</Link>
      <h1 className="text-2xl font-bold tracking-tight text-brand-deep-navy sm:text-[32px] dark:text-neutral-100">Class Details</h1>

      <section aria-labelledby="class-title" className="space-y-4">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-muted dark:text-neutral-400">{lesson.kind === "INDIVIDUAL" ? "Individual class" : "Group class"}</p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="class-title" className="min-w-0 break-words [overflow-wrap:anywhere] text-xl font-bold tracking-tight text-brand-deep-navy sm:text-2xl dark:text-neutral-100">{lesson.title}</h2>
            <StudentStatus tone={statusTone}>{displayStatus}</StudentStatus>
          </div>
        </header>

        <div className="flex min-w-0 items-center gap-3">
          <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-[#eeebfa] text-sm font-bold text-[#5141a5] dark:bg-violet-950 dark:text-violet-200">{teacherInitials}</span>
          <div className="min-w-0">
            <p className="break-words text-sm font-semibold text-brand-deep-navy dark:text-neutral-100">{lesson.teacher.name}</p>
            <p className="text-xs text-brand-muted dark:text-neutral-400">Your teacher</p>
          </div>
        </div>

        <p className="text-sm text-brand-deep-navy dark:text-neutral-100">{schedule.date} · {schedule.startTime} – {schedule.endTime} · {schedule.zoneLabel}</p>
        {lesson.status === "PUBLISHED" && booking?.status === "CONFIRMED" && <StudentMeetingAccess lessonId={lesson.id} compact/>}

        {lesson.canRequestBooking && <div className={studentCard + " space-y-3"}>
          <p className="text-sm">Available places: {lesson.remainingCapacity}</p>
          <RequestBookingButton lessonId={lesson.id}/>
          <p className="text-xs text-brand-muted dark:text-neutral-400">Your booking is subject to teacher confirmation.</p>
        </div>}
        {booking?.status === "REQUESTED" && <p className="rounded-lg bg-[#fbf0d8] p-4 text-sm text-[#79510e] dark:bg-amber-950 dark:text-amber-200">Your request is awaiting teacher confirmation.</p>}
        {booking?.absenceNotifiedAt && <p className="rounded-lg bg-[#fbf0d8] p-4 text-sm text-[#79510e] dark:bg-amber-950 dark:text-amber-200">Absence reported · Subject to review.</p>}
        {booking?.status === "CANCELLED" && <p className="rounded-lg bg-brand-surface p-4 text-sm text-brand-muted dark:bg-neutral-800 dark:text-neutral-300">{booking.expiredAt ? "This request expired before teacher confirmation." : "This booking has been cancelled."} The record remains in your class history.</p>}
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

      {booking && bookingEvents.some(([, value]) => Boolean(value)) && (
        <details className={studentCard + " space-y-3"}>
          <summary className={"cursor-pointer text-sm font-semibold " + studentFocusRing}>Booking history</summary>
          <dl className="grid gap-3 sm:grid-cols-2">
            {bookingEvents.filter(([, value]) => Boolean(value)).map(([label, value]) => (
              <div key={label} className="space-y-1">
                <dt className="text-xs text-brand-muted dark:text-neutral-400">{label}</dt>
                <dd className="text-sm">{formatDateTime(value!, timeZone)}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}

      {booking?.requestedAt && (
        <div className="text-center">
          <Link href={`/student/lessons/booking/receipt/${lesson.id}`} className={bookingSecondaryAction}>View booking receipt</Link>
        </div>
      )}

      {canOpenBookingManagement(lesson) && (
        <div className="border-t border-brand-border pt-3 text-center dark:border-neutral-800">
          <Link href={`/student/lessons/${lesson.id}/manage`} className={bookingSecondaryAction}>
            {booking?.status === "CANCELLED" ? "View cancellation receipt" : "Manage booking"}
          </Link>
        </div>
      )}
    </div>
  );
}

export default function StudentLessonDetailsPage({ params }: LessonDetailsPageProps) {
  return (
    <Suspense fallback={<p role="status" className="p-6 text-sm text-brand-muted dark:text-neutral-400">Loading lesson details...</p>}>
      <StudentLessonDetailsContent params={params}/>
    </Suspense>
  );
}
