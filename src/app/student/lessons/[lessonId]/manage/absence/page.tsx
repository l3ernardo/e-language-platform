import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getStudentLessonDetails } from "@/lib/booking/student-lesson-queries";
import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";
import { NotifyAbsenceForm } from "../../booking-management-controls";
import { AbsenceReviewOutcomeScreen } from "../../absence-review-outcome";
import { AbsenceAcknowledgement, AbsenceReviewUnavailable } from "../../absence-acknowledgement";
import { BookingClassSummary, BookingNotice, BookingScreen, bookingSecondaryAction } from "../../booking-management-ui";

type Props = { params: Promise<{ lessonId: string }> };

async function NotifyAbsenceContent({ params }: Props) {
  const { lessonId } = await params;
  const { student } = await requireStudentWorkspaceAccess();
  const lesson = await getStudentLessonDetails(lessonId);
  if (!lesson?.booking) notFound();
  const booking = lesson.booking;
  if (booking.absenceReviewStatus === "REVIEW_COMPLETED") return <AbsenceReviewOutcomeScreen lesson={lesson} outcome={booking.absenceReviewOutcome} studentTimeZone={student.timeZone}/>;
  if (booking.absenceReviewStatus === "UNDER_REVIEW") return <AbsenceAcknowledgement/>;
  if (booking.absenceReviewStatus === "REVIEW_UNAVAILABLE") return <AbsenceReviewUnavailable/>;
  const manageHref = `/student/lessons/${lesson.id}/manage`;

  return <BookingScreen title="Notify absence">
    <BookingClassSummary lesson={lesson} studentTimeZone={student.timeZone}/>
    {lesson.canNotifyAbsence ? <>
      <BookingNotice title="Cancellation deadline has passed" tone="amber">
        <p>{lesson.kind === "INDIVIDUAL" ? "This class may be counted as used. Your teacher will review the circumstances." : "Your teacher can see your absence report. Contact your teacher about the outcome."}</p>
      </BookingNotice>
      <NotifyAbsenceForm bookingId={booking.id} backHref={manageHref}/>
    </> : <>
      <BookingNotice title="Absence notification unavailable" tone="amber"><p>{lesson.canCancelBooking ? "You can still cancel this class within the cancellation period." : "This booking is not eligible for an absence report."}</p></BookingNotice>
      <Link href={manageHref} className={bookingSecondaryAction}>Back to booking</Link>
    </>}
  </BookingScreen>;
}

export default function NotifyAbsencePage({ params }: Props) {
  return <Suspense fallback={<p role="status" className="text-sm text-brand-muted">Loading absence notification...</p>}><NotifyAbsenceContent params={params}/></Suspense>;
}
