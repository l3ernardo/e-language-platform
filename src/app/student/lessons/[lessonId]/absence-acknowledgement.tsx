import Link from "next/link";
import type { AbsenceReviewStatus } from "@/lib/booking/absence-review-policy";
import { StudentStatus, studentFocus, studentFocusRing, studentFocusText } from "../../components/student-page-ui";
import { BookingScreen, BookingNotice, bookingPrimaryAction } from "./booking-management-ui";

function ReviewStatus({ status }: { status: Exclude<AbsenceReviewStatus, "NOT_REPORTED"> }) {
  return status === "UNDER_REVIEW"
    ? <StudentStatus tone="amber">Under review</StudentStatus>
    : status === "REVIEW_COMPLETED" ? <StudentStatus tone="green">Review completed</StudentStatus>
    : <StudentStatus>Review unavailable</StudentStatus>;
}

export function AbsenceReviewLink({ lessonId, status }: { lessonId: string; status: AbsenceReviewStatus }) {
  if (status === "NOT_REPORTED") return null;
  return <Link href={`/student/lessons/${lessonId}/manage/absence`} className={"inline-flex items-center gap-2 rounded-lg hover:underline " + studentFocusRing} aria-label={status === "UNDER_REVIEW" ? "View absence report: Under review" : status === "REVIEW_COMPLETED" ? "View absence review: Review completed" : "View absence report: Review unavailable"}>
    <ReviewStatus status={status}/>
  </Link>;
}

export function AbsenceAcknowledgement() {
  return <BookingScreen title="Absence notified">
    <section className={studentFocus + " space-y-2 leading-relaxed " + studentFocusText}>
      <h2 className="font-bold">Thank you for letting us know.</h2>
      <p className="text-sm">Your teacher can see your report. Your absence will be reviewed and you can check the outcome in My Classes.</p>
    </section>
    <ReviewStatus status="UNDER_REVIEW"/>
    <Link href="/student/lessons" className={bookingPrimaryAction}>Back to My Classes</Link>
  </BookingScreen>;
}


export function AbsenceReviewUnavailable() {
  return <BookingScreen title="Absence notified">
    <ReviewStatus status="REVIEW_UNAVAILABLE"/>
    <BookingNotice title="Review unavailable" tone="amber">
      <p>Your absence report is recorded, but this booking is not eligible for an absence review. Contact your teacher if you have questions about the outcome.</p>
    </BookingNotice>
    <Link href="/student/lessons" className={bookingPrimaryAction}>Back to My Classes</Link>
  </BookingScreen>;
}
