import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getStudentLessonDetails } from "@/lib/booking/student-lesson-queries";
import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";
import { studentCard, StudentStatus } from "../../../components/student-page-ui";
import { ManageBookingCancellation, NotifyAbsenceButton } from "../booking-management-controls";

type Props = { params: Promise<{ lessonId: string }> };

function formatDate(value: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", timeZone }).format(new Date(value));
}

async function ManageBookingContent({ params }: Props) {
  const { lessonId } = await params;
  const { student } = await requireStudentWorkspaceAccess();
  const lesson = await getStudentLessonDetails(lessonId);
  if (!lesson?.booking) notFound();

  const booking = lesson.booking;
  const canManage = booking.status === "CONFIRMED" || booking.status === "REQUESTED";
  const cancellationOpen = lesson.canCancelBooking;
  const absenceAlreadyNotified = Boolean(booking.absenceNotifiedAt);
  const lateWindow = booking.status === "CONFIRMED" && lesson.status === "PUBLISHED" && new Date(lesson.startsAt).getTime() > Date.now() && new Date(lesson.startsAt).getTime() - Date.now() < 24 * 60 * 60_000;

  return <main className="mx-auto max-w-3xl space-y-5">
    <Link href={`/student/lessons/${lesson.id}`} className="text-sm font-semibold text-[#5141a5] hover:underline dark:text-violet-200">‹ Class details</Link>
    <header className="space-y-2">
      <p className="text-xs font-bold uppercase tracking-wide text-[#6650df]">My Classes</p>
      <h1 className="text-2xl font-bold text-brand-deep-navy dark:text-neutral-100 sm:text-3xl">Manage booking</h1>
      <StudentStatus tone={booking.status === "CONFIRMED" ? "green" : booking.status === "REQUESTED" ? "amber" : "neutral"}>{booking.status === "CONFIRMED" ? "Confirmed" : booking.status === "REQUESTED" ? "Pending approval" : booking.status}</StudentStatus>
    </header>
    <section className={studentCard + " space-y-2"}>
      <h2 className="text-lg font-bold text-brand-deep-navy dark:text-neutral-100">{lesson.title}</h2>
      <p className="text-sm text-brand-muted dark:text-neutral-400">{lesson.teacher.name}</p>
      <p className="text-sm text-brand-muted dark:text-neutral-400">{formatDate(lesson.startsAt, lesson.timeZone)}</p>
      <p className="text-xs text-brand-muted dark:text-neutral-400">{lesson.timeZone}</p>
    </section>
    {cancellationOpen && canManage ? <section className="space-y-4 rounded-xl border border-[#cce8d8] bg-[#e8f6ee] p-5 dark:border-emerald-900 dark:bg-emerald-950/50">
      <div className="space-y-1"><h2 className="font-bold text-[#215d43] dark:text-emerald-200">Within cancellation period</h2><p className="text-sm text-[#286448] dark:text-emerald-300">You can cancel this class until 24 hours before it starts.</p></div>
      <ManageBookingCancellation bookingId={booking.id}/>
    </section> : null}
    {lateWindow ? <section className="space-y-4 rounded-xl border border-[#f0dfb4] bg-[#fff6df] p-5 dark:border-amber-900 dark:bg-amber-950/50">
      <div className="space-y-1"><h2 className="font-bold text-[#79510e] dark:text-amber-200">Cancellation deadline has passed</h2><p className="text-sm text-[#79510e] dark:text-amber-300">You can still let your teacher know. This class may be counted as missed, subject to review.</p></div>
      {absenceAlreadyNotified ? <p role="status" className="rounded-lg bg-white/70 p-3 text-sm text-[#79510e] dark:bg-neutral-900 dark:text-amber-200">You notified your teacher on {formatDate(booking.absenceNotifiedAt!, student.timeZone || lesson.timeZone)}.</p> : lesson.canNotifyAbsence ? <NotifyAbsenceButton bookingId={booking.id}/> : <p className="text-sm text-[#79510e] dark:text-amber-300">Your teacher has already been notified.</p>}
    </section> : null}
    {!cancellationOpen && !lateWindow && <section className={studentCard}>
      <p className="text-sm text-brand-muted dark:text-neutral-400">{booking.status === "CANCELLED" ? "This booking has been cancelled." : booking.status === "REQUESTED" ? "Your booking request is awaiting teacher confirmation." : "This booking can no longer be changed."}</p>
    </section>}
    <div className="text-center"><Link href={`/student/lessons/${lesson.id}`} className="text-sm font-semibold text-[#5141a5] hover:underline dark:text-violet-200">Back to class details</Link></div>
  </main>;
}

export default function ManageBookingPage({ params }: Props) {
  return <Suspense fallback={<p role="status" className="text-sm text-brand-muted">Loading booking...</p>}><ManageBookingContent params={params}/></Suspense>;
}
