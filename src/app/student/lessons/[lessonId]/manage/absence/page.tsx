import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getStudentLessonDetails } from "@/lib/booking/student-lesson-queries";
import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";
import { NotifyAbsenceForm } from "../../booking-management-controls";
import { BookingClassSummary, BookingNotice, BookingScreen, bookingSecondaryAction, formatBookingDate } from "../../booking-management-ui";

type Props = { params: Promise<{ lessonId: string }> };

async function NotifyAbsenceContent({ params }: Props) {
  const { lessonId } = await params;
  const { student } = await requireStudentWorkspaceAccess();
  const lesson = await getStudentLessonDetails(lessonId);
  if (!lesson?.booking) notFound();
  const booking = lesson.booking;
  const manageHref = `/student/lessons/${lesson.id}/manage`;

  return <BookingScreen title="Notify absence">
    <BookingClassSummary lesson={lesson} studentTimeZone={student.timeZone}/>
    {booking.absenceNotifiedAt ? <>
      <BookingNotice title="Absence reported" tone="green">
        <p>Your absence was recorded on {formatBookingDate(booking.absenceNotifiedAt, lesson.timeZone, student.timeZone)} and is available to your teacher. The circumstances are subject to review.</p>
      </BookingNotice>
      <Link href={manageHref} className={bookingSecondaryAction}>Back to booking</Link>
    </> : lesson.canNotifyAbsence ? <>
      <BookingNotice title="Cancellation deadline has passed" tone="amber">
        <p>This class may be counted as used. Your teacher will review the circumstances.</p>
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
