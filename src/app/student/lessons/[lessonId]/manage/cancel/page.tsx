import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getStudentLessonDetails } from "@/lib/booking/student-lesson-queries";
import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";
import { StudentStatus } from "../../../../components/student-page-ui";
import { ConfirmClassCancellation } from "../../booking-management-controls";
import { BookingClassSummary, BookingNotice, BookingScreen, bookingPrimaryAction, bookingSecondaryAction, formatCancellationDeadline } from "../../booking-management-ui";

type Props = { params: Promise<{ lessonId: string }> };

async function CancelClassContent({ params }: Props) {
  const { lessonId } = await params;
  const { student } = await requireStudentWorkspaceAccess();
  const lesson = await getStudentLessonDetails(lessonId);
  if (!lesson?.booking) notFound();

  const booking = lesson.booking;
  const manageHref = `/student/lessons/${lesson.id}/manage`;
  if (booking.status === "CANCELLED" && booking.cancelledByStudent) {
    return <BookingScreen title="Class cancelled">
      <BookingNotice title="Your class has been cancelled." tone="green">
        <p>Your teacher can see your cancellation. You can book another class, subject to availability.</p>
      </BookingNotice>
      <StudentStatus tone="green">Class not used</StudentStatus>
      <Link href="/student/lessons/booking" className={bookingPrimaryAction}>Book another class</Link>
    </BookingScreen>;
  }

  return <BookingScreen title="Cancel your class?">
    <BookingClassSummary lesson={lesson} studentTimeZone={student.timeZone}/>
    {lesson.canCancelBooking ? <>
      <BookingNotice title="Within cancellation period" tone="green">
        <p>This class will not count as used. You can request another class at a convenient time.</p>
        <p>Cancel by {formatCancellationDeadline(lesson, student.timeZone)}.</p>
      </BookingNotice>
      <ConfirmClassCancellation bookingId={booking.id} backHref={manageHref}/>
    </> : <>
      <BookingNotice title="Cancellation unavailable" tone="amber"><p>This booking can no longer be cancelled by you.</p></BookingNotice>
      <Link href={manageHref} className={bookingSecondaryAction}>Back to booking</Link>
    </>}
  </BookingScreen>;
}

export default function CancelClassPage({ params }: Props) {
  return <Suspense fallback={<p role="status" className="text-sm text-brand-muted">Loading cancellation...</p>}><CancelClassContent params={params}/></Suspense>;
}
