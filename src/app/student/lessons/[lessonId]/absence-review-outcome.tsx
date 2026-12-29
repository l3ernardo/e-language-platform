import Link from "next/link";
import { getAttendanceLabel, getClassAccountingLabel } from "@/lib/booking/absence-review-policy";
import type { StudentAbsenceReviewOutcome, StudentLessonDetails } from "@/lib/booking/student-lesson-queries";
import { StudentStatus, studentCard, studentFocus, studentFocusText } from "../../components/student-page-ui";
import { BookingClassSummary, BookingScreen, BookingNotice, bookingPrimaryAction } from "./booking-management-ui";

export function AbsenceReviewOutcomeScreen({ lesson, outcome, studentTimeZone }: {
  lesson: StudentLessonDetails;
  outcome: StudentAbsenceReviewOutcome | null;
  studentTimeZone: string | null;
}) {
  const notUsed = outcome?.classAccountingStatus === "NOT_USED";

  return <BookingScreen title="Absence review">
    <StudentStatus tone="green">Review completed</StudentStatus>
    <BookingClassSummary lesson={lesson} studentTimeZone={studentTimeZone}/>
    {outcome ? <>
      <section aria-label="Review decisions" className={studentCard}>
        <dl className="space-y-4">
          <div className="space-y-1">
            <dt className="text-xs font-semibold uppercase tracking-wide text-brand-muted dark:text-neutral-400">Attendance</dt>
            <dd className="text-base font-bold">{getAttendanceLabel(outcome.attendanceStatus)}</dd>
          </div>
          <div className="space-y-1">
            <dt className="text-xs font-semibold uppercase tracking-wide text-brand-muted dark:text-neutral-400">Class accounting</dt>
            <dd><StudentStatus tone={notUsed ? "green" : "neutral"}>{getClassAccountingLabel(outcome.classAccountingStatus)}</StudentStatus></dd>
          </div>
        </dl>
      </section>
      <section className={"min-w-0 space-y-2 rounded-xl p-4 leading-relaxed sm:p-5 " + (notUsed ? "bg-[#e3f4e9] text-[#215d43] dark:bg-emerald-950 dark:text-emerald-200" : studentFocus + " " + studentFocusText)}>
        <h2 className="font-bold">Review outcome</h2>
        <p className="text-sm">{outcome.attendanceStatus === "EXCUSED_ABSENCE" ? "Your absence has been excused." : "Your attendance has been recorded as absent."} {notUsed ? "This class will not count as used." : "Following our review, this class has been counted as used."}</p>
        {outcome.studentMessage && <div className="space-y-1 border-t border-current/20 pt-3">
          <h3 className="text-sm font-semibold">Message from your teacher</h3>
          <p className="whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{outcome.studentMessage}</p>
        </div>}
      </section>
      {notUsed && <Link href="/student/lessons/booking" className={bookingPrimaryAction}>Book another class</Link>}
    </> : <BookingNotice title="Review outcome unavailable" tone="amber">
      <p>Your review is complete, but the outcome is temporarily unavailable. Refresh the page or contact your teacher.</p>
    </BookingNotice>}
  </BookingScreen>;
}
