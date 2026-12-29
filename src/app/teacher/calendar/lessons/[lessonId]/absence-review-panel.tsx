import { getAbsenceReasonLabel } from "@/lib/booking/absence-reasons";
import { getAbsenceReviewStatus, getAttendanceLabel, getClassAccountingLabel, isAbsenceReviewEligible } from "@/lib/booking/absence-review-policy";
import type { TeacherLessonDetails } from "@/lib/booking/lesson-queries";
import { AbsenceReviewForm, type InitialAbsenceDecision } from "./absence-review-form";

type Booking = TeacherLessonDetails["bookings"][number];
type Lesson = Pick<TeacherLessonDetails, "kind" | "status" | "endsAt" | "timeZone">;

function formatDate(value: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone }).format(new Date(value));
}

export function AbsenceReviewPanel({ booking, lesson, now }: { booking: Booking; lesson: Lesson; now: Date }) {
  if (!booking.absenceNotifiedAt) return null;
  const reviewStatus = getAbsenceReviewStatus({ ...booking, lesson });
  const completed = reviewStatus === "REVIEW_COMPLETED";
  const eligible = isAbsenceReviewEligible({ ...booking, lesson: { ...lesson, endsAt: new Date(lesson.endsAt) } }, now);
  const latest = booking.absenceReviews.find(review => review.revision === booking.absenceReviewVersion);
  const initial: InitialAbsenceDecision | null = latest
    && latest.attendanceStatus === booking.attendanceStatus
    && latest.classAccountingStatus === booking.classAccountingStatus
    && (latest.attendanceStatus === "MISSED" || latest.attendanceStatus === "EXCUSED_ABSENCE")
    && (latest.classAccountingStatus === "USED" || latest.classAccountingStatus === "NOT_USED")
    ? { attendanceStatus: latest.attendanceStatus, classAccountingStatus: latest.classAccountingStatus, studentMessage: latest.studentMessage }
    : null;
  const reason = getAbsenceReasonLabel(booking.absenceReason);

  return <section aria-label="Absence review" className="w-full min-w-0 space-y-4 rounded-xl border border-brand-border bg-[#f5f4fa] p-4 text-brand-deep-navy dark:border-neutral-700 dark:bg-neutral-800/60 dark:text-neutral-100">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h4 className="font-semibold">Absence review</h4>
      <span className={"rounded-full px-3 py-1 text-xs font-medium " + (completed ? "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300" : reviewStatus === "UNDER_REVIEW" ? "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200" : "bg-brand-surface text-brand-muted dark:bg-neutral-800 dark:text-neutral-300")}>{completed ? "Review completed" : reviewStatus === "UNDER_REVIEW" ? "Under review" : "Review unavailable"}</span>
    </header>
    <div className="space-y-1 rounded-lg bg-white p-3 text-sm dark:bg-neutral-900">
      <p className="font-semibold">Student’s absence report</p>
      <p className="text-xs text-brand-muted dark:text-neutral-400">Reported on {formatDate(booking.absenceNotifiedAt, lesson.timeZone)}.</p>
      {reason && <p>Reason: {reason}</p>}
      {booking.absenceDetails && <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{booking.absenceDetails}</p>}
    </div>
    {completed && <div className="space-y-3">
      <dl className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-lg bg-white p-3 dark:bg-neutral-900"><dt className="text-xs text-brand-muted dark:text-neutral-400">Attendance</dt><dd className="font-semibold">{getAttendanceLabel(booking.attendanceStatus)}</dd></div>
        <div className="rounded-lg bg-white p-3 dark:bg-neutral-900"><dt className="text-xs text-brand-muted dark:text-neutral-400">Class accounting</dt><dd className="font-semibold">{getClassAccountingLabel(booking.classAccountingStatus)}</dd></div>
      </dl>
      {latest?.studentMessage && <div className="rounded-lg bg-white p-3 text-sm dark:bg-neutral-900"><p className="font-semibold">Message to student</p><p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{latest.studentMessage}</p></div>}
      <details className="rounded-lg border border-brand-border p-3 dark:border-neutral-700">
        <summary className="cursor-pointer text-sm font-semibold">Review history ({booking.absenceReviews.length})</summary>
        <ol className="mt-3 space-y-2">
          {booking.absenceReviews.map(review => <li key={review.revision} className="rounded-lg bg-white p-3 text-sm dark:bg-neutral-900">
            <p className="font-semibold">Revision {review.revision}{review.revision === booking.absenceReviewVersion ? " · Current" : ""}</p>
            <p className="text-xs text-brand-muted dark:text-neutral-400">{formatDate(review.reviewedAt, lesson.timeZone)} · {review.reviewedBy.name}</p>
            <p>{getAttendanceLabel(review.attendanceStatus)} · {getClassAccountingLabel(review.classAccountingStatus)}</p>
            {review.studentMessage && <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{review.studentMessage}</p>}
          </li>)}
        </ol>
      </details>
    </div>}
    {completed && !initial ? <p role="alert" className="text-sm text-red-700 dark:text-red-300">The review history is inconsistent. Refresh and contact support before changing the decision.</p>
      : !eligible ? <p className="text-sm text-brand-muted dark:text-neutral-400">{booking.status === "CONFIRMED" && lesson.kind === "INDIVIDUAL" && (lesson.status === "PUBLISHED" || lesson.status === "COMPLETED") && new Date(lesson.endsAt) > now ? "Final review opens after the scheduled class ends. Refresh this page after the class." : "This booking is no longer eligible for an absence review."}</p>
      : completed ? <details className="rounded-lg border border-brand-border p-3 dark:border-neutral-700">
        <summary className="cursor-pointer text-sm font-semibold">Correct review</summary>
        <AbsenceReviewForm key={booking.absenceReviewVersion} bookingId={booking.id} expectedVersion={booking.absenceReviewVersion} initial={initial}/>
      </details>
      : <AbsenceReviewForm key={booking.absenceReviewVersion} bookingId={booking.id} expectedVersion={0} initial={null}/>}
  </section>;
}
