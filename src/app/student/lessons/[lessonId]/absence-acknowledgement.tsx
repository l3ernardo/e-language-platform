import Link from "next/link";
import type { AbsenceReviewStatus } from "@/lib/booking/absence-review-policy";
import { StudentStatus, studentFocus, studentFocusRing, studentFocusText } from "../../components/student-page-ui";
import { BookingScreen, bookingPrimaryAction } from "./booking-management-ui";

function ReviewStatus({ status }: { status: Exclude<AbsenceReviewStatus, "NOT_REPORTED"> }) {
  return status === "UNDER_REVIEW"
    ? <StudentStatus tone="amber">Under review</StudentStatus>
    : <StudentStatus tone="green">Review completed</StudentStatus>;
}

export function AbsenceReviewLink({ lessonId, status }: { lessonId: string; status: AbsenceReviewStatus }) {
  if (status === "NOT_REPORTED") return null;
  return <Link href={`/student/lessons/${lessonId}/manage/absence`} className={"inline-flex items-center gap-2 rounded-lg hover:underline " + studentFocusRing} aria-label={status === "UNDER_REVIEW" ? "View absence report: Under review" : "View absence review: Review completed"}>
    <ReviewStatus status={status}/>
  </Link>;
}

export function AbsenceAcknowledgement({ status }: { status: Exclude<AbsenceReviewStatus, "NOT_REPORTED"> }) {
  const pending = status === "UNDER_REVIEW";
  return <BookingScreen title={pending ? "Absence notified" : "Absence review"}>
    <section className={studentFocus + " space-y-2 leading-relaxed " + studentFocusText}>
      <h2 className="font-bold">{pending ? "Thank you for letting us know." : "Your absence has been reviewed."}</h2>
      <p className="text-sm">{pending ? "Your teacher can see your report. Your absence will be reviewed and you can check the outcome in My Classes." : "Your teacher has completed the review."}</p>
    </section>
    <ReviewStatus status={status}/>
    <Link href="/student/lessons" className={bookingPrimaryAction}>Back to My Classes</Link>
  </BookingScreen>;
}
