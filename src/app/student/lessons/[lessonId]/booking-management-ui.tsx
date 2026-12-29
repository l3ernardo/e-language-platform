import Link from "next/link";
import type { ReactNode } from "react";
import { STUDENT_CANCELLATION_NOTICE_MS } from "@/lib/booking/booking-policy";
import type { StudentLessonDetails } from "@/lib/booking/student-lesson-queries";
import { formatStudentClassSchedule, resolveStudentClassTimeZone } from "@/lib/students/student-dashboard-presentation";
import { studentCard, studentFocusRing } from "../../components/student-page-ui";

export const bookingPrimaryAction = "inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-brand-deep-navy px-4 py-3 text-center text-sm font-semibold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-violet-700 " + studentFocusRing;
export const bookingSecondaryAction = "inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 text-center text-sm font-semibold text-[#5141a5] hover:underline dark:text-violet-200 " + studentFocusRing;
export const bookingCancelAction = "inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-red-600 bg-white px-4 py-3 text-center text-sm font-semibold text-red-700 hover:bg-red-50 dark:border-red-400 dark:bg-neutral-900 dark:text-red-300 dark:hover:bg-red-950 " + studentFocusRing;
export const bookingConfirmCancelAction = "inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-red-700 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50 " + studentFocusRing;

export function BookingScreen({ title, children }: { title: string; children: ReactNode }) {
  return <div className="mx-auto min-w-0 max-w-xl space-y-5 sm:space-y-6">
    <Link href="/student/lessons" className={bookingSecondaryAction + " -ml-4"}>‹ My Classes</Link>
    <h1 className="break-words text-2xl font-bold tracking-tight text-brand-deep-navy sm:text-3xl dark:text-neutral-100">{title}</h1>
    {children}
  </div>;
}

export function BookingClassSummary({ lesson, studentTimeZone }: { lesson: StudentLessonDetails; studentTimeZone: string | null }) {
  const schedule = formatStudentClassSchedule(lesson, studentTimeZone);
  return <section aria-label="Class summary" className={studentCard + " space-y-1"}>
    <h2 className="break-words text-lg font-bold">{lesson.title}</h2>
    <p className="text-sm text-brand-muted dark:text-neutral-400">{lesson.teacher.name}</p>
    <p className="text-sm font-medium">{schedule.date} · {schedule.startTime} – {schedule.endTime}</p>
    <p className="text-xs text-brand-muted dark:text-neutral-400">{schedule.zoneLabel}</p>
  </section>;
}

export function BookingNotice({ title, tone, children }: { title: string; tone: "green" | "amber"; children: ReactNode }) {
  const colours = tone === "green"
    ? "bg-[#e3f4e9] text-[#215d43] dark:bg-emerald-950 dark:text-emerald-200"
    : "bg-[#fbf0d8] text-[#79510e] dark:bg-amber-950 dark:text-amber-200";
  return <section className={"min-w-0 space-y-2 rounded-xl p-4 leading-relaxed sm:p-5 " + colours}>
    <h2 className="font-bold">{title}</h2>
    <div className="space-y-2 text-sm">{children}</div>
  </section>;
}

export function formatCancellationDeadline(lesson: Pick<StudentLessonDetails, "startsAt" | "timeZone">, studentTimeZone: string | null) {
  const { timeZone, local } = resolveStudentClassTimeZone(lesson.timeZone, studentTimeZone);
  const deadline = new Date(new Date(lesson.startsAt).getTime() - STUDENT_CANCELLATION_NOTICE_MS);
  const formatted = new Intl.DateTimeFormat("en-US", { timeZone, month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" }).format(deadline);
  return formatted + (local ? " (local time)" : "");
}

export function formatBookingDate(value: string, lessonTimeZone: string, studentTimeZone: string | null) {
  const { timeZone } = resolveStudentClassTimeZone(lessonTimeZone, studentTimeZone);
  return new Intl.DateTimeFormat("en-US", { timeZone, dateStyle: "long", timeStyle: "short" }).format(new Date(value));
}

export function canOpenBookingManagement(lesson: Pick<StudentLessonDetails, "canCancelBooking" | "canNotifyAbsence" | "booking">) {
  return Boolean(lesson.booking && (lesson.canCancelBooking || lesson.canNotifyAbsence || lesson.booking.absenceNotifiedAt || (lesson.booking.status === "CANCELLED" && lesson.booking.cancelledByStudent)));
}
