import { expirePendingBookingRequestsForTeacher } from "@/lib/booking/booking-expiry";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";
import { getStudentLessonDetails } from "@/lib/booking/student-lesson-queries";
import { BookingReceipt } from "../../booking-review-ui";

type Props = { params: Promise<{ lessonId: string }> };

async function BookingReceiptContent({ params }: Props) {
  const { lessonId } = await params;
  const { student } = await requireStudentWorkspaceAccess();
  if (student.teacherId) await expirePendingBookingRequestsForTeacher(student.teacherId);
  const lesson = await getStudentLessonDetails(lessonId);
  // A published lesson visible to an unbooked student is not a request receipt.
  if (!lesson?.booking?.requestedAt) notFound();

  const status = lesson.booking.expiredAt ? "EXPIRED" : lesson.status === "CANCELLED" ? "CANCELLED" : lesson.booking.status;
  return <BookingReceipt status={status} summary={{
    teacherName: lesson.teacher.name,
    startsAt: lesson.startsAt,
    endsAt: lesson.endsAt,
    timeZone: lesson.timeZone,
    studentTimeZone: student.timeZone,
  }}/>;
}

export default function BookingReceiptPage({ params }: Props) {
  return <Suspense fallback={<p role="status" className="text-sm text-brand-muted">Loading booking receipt...</p>}><BookingReceiptContent params={params}/></Suspense>;
}
