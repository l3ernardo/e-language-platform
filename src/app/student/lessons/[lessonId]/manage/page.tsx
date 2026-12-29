import { expirePendingBookingRequestsForTeacher } from "@/lib/booking/booking-expiry";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getStudentLessonDetails } from "@/lib/booking/student-lesson-queries";
import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";
import { studentCard, StudentStatus } from "../../../components/student-page-ui";
import {
  BookingScreen, BookingClassSummary, BookingNotice, bookingPrimaryAction,
  bookingCancelAction, bookingSecondaryAction, formatCancellationDeadline,
} from "../booking-management-ui";

type Props = { params: Promise<{ lessonId: string }> };

async function ManageBookingContent({ params }: Props) {
  const { lessonId } = await params;
  const { student } = await requireStudentWorkspaceAccess();
  if (student.teacherId) await expirePendingBookingRequestsForTeacher(student.teacherId);
  const lesson = await getStudentLessonDetails(lessonId);
  if (!lesson?.booking) notFound();

  const booking = lesson.booking;
  const basePath = `/student/lessons/${lesson.id}`;
  const status = booking.expiredAt ? "Expired" : booking.status === "REQUESTED" ? "Pending approval"
    : booking.status === "CONFIRMED" ? "Confirmed"
    : booking.status === "CANCELLED" ? "Cancelled" : "Declined";

  return <BookingScreen title="Manage booking">
    <StudentStatus tone={booking.status === "CONFIRMED" ? "green" : booking.status === "REQUESTED" ? "amber" : booking.status === "DECLINED" ? "red" : "neutral"}>{status}</StudentStatus>
    <BookingClassSummary lesson={lesson} studentTimeZone={student.timeZone}/>
    {lesson.canCancelBooking ? <>
      <BookingNotice title="Within cancellation period" tone="green">
        <p>You can cancel this class until {formatCancellationDeadline(lesson, student.timeZone)}.</p>
      </BookingNotice>
      <Link href={basePath + "/manage/cancel"} className={bookingCancelAction}>Cancel class</Link>
    </> : lesson.canNotifyAbsence ? <>
      <BookingNotice title="Cancellation deadline has passed" tone="amber">
        <p>{lesson.kind === "INDIVIDUAL" ? "You can still let your teacher know. This class may be counted as used, subject to review." : "You can still let your teacher know. Contact your teacher about the outcome."}</p>
      </BookingNotice>
      <Link href={basePath + "/manage/absence"} className={bookingPrimaryAction}>Notify absence</Link>
    </> : booking.absenceReviewStatus !== "NOT_REPORTED" ? <>
      <BookingNotice title={booking.absenceReviewStatus === "UNDER_REVIEW" ? "Absence under review" : booking.absenceReviewStatus === "REVIEW_COMPLETED" ? "Absence review completed" : "Absence review unavailable"} tone={booking.absenceReviewStatus === "REVIEW_COMPLETED" ? "green" : "amber"}>
        <p>{booking.absenceReviewStatus === "UNDER_REVIEW" ? "Your absence report is available to your teacher for review." : booking.absenceReviewStatus === "REVIEW_COMPLETED" ? "Your teacher has completed the review." : "Your absence report is recorded, but this booking is not eligible for an absence review."}</p>
      </BookingNotice>
      <Link href={basePath + "/manage/absence"} className={bookingPrimaryAction}>{booking.absenceReviewStatus === "REVIEW_COMPLETED" ? "View absence review" : "View absence report"}</Link>
      {booking.status === "CANCELLED" && booking.cancelledByStudent && <Link href={basePath + "/manage/cancel"} className={bookingSecondaryAction}>View cancellation receipt</Link>}
    </> : booking.status === "CANCELLED" && booking.cancelledByStudent ? <>
      <BookingNotice title="Your class has been cancelled" tone="green"><p>Your cancellation is recorded.</p></BookingNotice>
      <Link href={basePath + "/manage/cancel"} className={bookingPrimaryAction}>View cancellation receipt</Link>
    </> : <section className={studentCard}>
      <p className="text-sm text-brand-muted dark:text-neutral-400">{booking.expiredAt ? "This request expired before teacher confirmation." : booking.status === "CANCELLED" ? "This booking has been cancelled." : booking.status === "REQUESTED" ? "Your booking request is awaiting teacher confirmation. The cancellation deadline has passed." : "This booking can no longer be changed."}</p>
    </section>}
    <div className="text-center"><Link href={basePath} className={bookingSecondaryAction}>Back to class</Link></div>
  </BookingScreen>;
}

export default function ManageBookingPage({ params }: Props) {
  return <Suspense fallback={<p role="status" className="text-sm text-brand-muted">Loading booking...</p>}><ManageBookingContent params={params}/></Suspense>;
}
