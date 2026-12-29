import { getBookingConfirmationDeadline } from "@/lib/booking/booking-policy";
import Link from "next/link";
import type { ReactNode } from "react";
import { formatStudentClassSchedule, resolveStudentClassTimeZone } from "@/lib/students/student-dashboard-presentation";
import { studentCard, studentFocusRing, StudentStatus } from "../../components/student-page-ui";

export const bookingPrimary = "inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-brand-deep-navy px-4 py-3 text-center text-sm font-semibold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-violet-700 " + studentFocusRing;
export const bookingSecondary = "inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 text-center text-sm font-semibold text-[#5141a5] hover:underline dark:text-violet-200 " + studentFocusRing;

export type BookingSummary = {
  teacherName: string;
  startsAt: string;
  endsAt: string;
  timeZone: string;
  studentTimeZone: string | null;
};

export function BookingStep({ title, children }: { title: string; children: ReactNode }) {
  return <div className="mx-auto min-w-0 max-w-xl space-y-5 sm:space-y-6">
    <Link href="/student/lessons" className={bookingSecondary + " -ml-4"}>‹ My Classes</Link>
    <h1 className="break-words text-2xl font-bold tracking-tight text-brand-deep-navy sm:text-3xl dark:text-neutral-100">{title}</h1>
    {children}
  </div>;
}

export function BookingTeacher({ teacherName }: { teacherName: string }) {
  const initials = teacherName.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]?.toUpperCase()).join("") || "T";
  return <div className="flex min-w-0 items-center gap-3">
    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-[#eeebfa] text-xs font-bold text-[#5141a5] dark:bg-violet-950 dark:text-violet-200">{initials}</span>
    <p className="break-words text-sm font-semibold text-brand-deep-navy dark:text-neutral-100">{teacherName}</p>
  </div>;
}

export function BookingRequestSummary({ summary }: { summary: BookingSummary }) {
  const schedule = formatStudentClassSchedule(summary, summary.studentTimeZone);
  const durationMinutes = (new Date(summary.endsAt).getTime() - new Date(summary.startsAt).getTime()) / 60_000;
  return <section aria-label="Class summary" className={studentCard + " space-y-1"}>
    <h2 className="text-base font-bold">{schedule.date}</h2>
    <p className="text-sm text-brand-muted dark:text-neutral-400">{schedule.startTime} – {schedule.endTime} · {schedule.zoneLabel}</p>
    <p className="break-words text-xs text-brand-muted dark:text-neutral-400">{durationMinutes} minutes · {summary.teacherName}</p>
  </section>;
}

export function formatConfirmationTarget(summary: BookingSummary) {
  const { timeZone } = resolveStudentClassTimeZone(summary.timeZone, summary.studentTimeZone);
  const target = getBookingConfirmationDeadline(new Date(summary.startsAt));
  return new Intl.DateTimeFormat("en-US", {
    timeZone, month: "long", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short",
  }).format(target);
}

export function BookingConfirmationNotice({ summary }: { summary: BookingSummary }) {
  return <section className="space-y-2 rounded-xl bg-[#eeebfa] p-4 text-[#5141a5] dark:bg-[#28213e] dark:text-violet-200">
    <h2 className="text-sm font-bold">Confirmation expected by</h2>
    <p className="text-sm leading-6">{formatConfirmationTarget(summary)} · If your teacher has not confirmed by then, your request will expire.</p>
  </section>;
}

type ReceiptStatus = "REQUESTED" | "CONFIRMED" | "DECLINED" | "CANCELLED" | "EXPIRED";
export function BookingReceipt({ summary, status }: { summary: BookingSummary; status: ReceiptStatus }) {
  const display = {
    REQUESTED: { title: "Request sent!", label: "Awaiting confirmation", tone: "amber", message: "Your booking request is awaiting teacher confirmation. You can check its status in My Classes." },
    CONFIRMED: { title: "Class confirmed", label: "Confirmed", tone: "green", message: "Your teacher has confirmed your class." },
    DECLINED: { title: "Request declined", label: "Declined", tone: "red", message: "Your teacher has declined this request. You can find another available time in My Classes." },
    EXPIRED: { title: "Request expired", label: "Expired", tone: "neutral", message: "Your teacher did not confirm before the deadline. You can request another class." },
    CANCELLED: { title: "Class cancelled", label: "Cancelled", tone: "neutral", message: "This booking is no longer active." },
  } as const;
  const state = display[status];
  return <BookingStep title={state.title}>
    <StudentStatus tone={state.tone}>{state.label}</StudentStatus>
    <p className="text-sm leading-6 text-brand-muted dark:text-neutral-400">{state.message}</p>
    <BookingRequestSummary summary={summary}/>
    {status === "REQUESTED" && <BookingConfirmationNotice summary={summary}/>}
    <Link href="/student/lessons" className={bookingPrimary}>Back to My Classes</Link>
  </BookingStep>;
}
