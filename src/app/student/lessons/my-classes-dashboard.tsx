import { getAttendanceLabel } from "@/lib/booking/absence-review-policy";
import Link from "next/link";
import type { StudentLessonBooking } from "@/lib/booking/student-lesson-queries";
import { formatStudentClassSchedule, resolveStudentClassTimeZone } from "@/lib/students/student-dashboard-presentation";
import { AbsenceReviewLink } from "./[lessonId]/absence-acknowledgement";
import { StudentMeetingAccess } from "./[lessonId]/meeting-access";
import { studentCard, StudentStatus } from "../components/student-page-ui";

type Booking = StudentLessonBooking;

type Props = {
  studentName: string;
  teacherName: string | null;
  timeZone: string | null;
  nextClass: Booking | null;
  upcomingBookings: Booking[];
  completedBookings: Booking[];
  historicalBookings: Booking[];
};

const primaryAction = "inline-flex min-h-10 items-center justify-center rounded-lg bg-brand-deep-navy px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:bg-violet-700";
const secondaryAction = "inline-flex min-h-9 items-center justify-center rounded-lg px-3 py-2 text-xs font-semibold text-[#5141a5] hover:bg-[#eeebfa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-violet-200 dark:hover:bg-[#28213e]";

function ClassSchedule({ booking, timeZone }: { booking: Booking; timeZone: string | null }) {
  const schedule = formatStudentClassSchedule(booking.lesson, timeZone);
  return <p className="text-xs text-brand-muted dark:text-neutral-400">{schedule.date} · {schedule.startTime} – {schedule.endTime} · {schedule.zoneLabel}</p>;
}

function BookingStatus({ booking }: { booking: Booking }) {
  if (booking.expiredAt) return <StudentStatus>Expired</StudentStatus>;
  if (booking.status === "REQUESTED") return <StudentStatus tone="amber">Pending</StudentStatus>;
  if (booking.status === "CONFIRMED") return <StudentStatus tone="green">Confirmed</StudentStatus>;
  if (booking.status === "DECLINED") return <StudentStatus tone="red">Declined</StudentStatus>;
  return <StudentStatus>Cancelled</StudentStatus>;
}

function EmptyNextClass() {
  return (
    <section className="rounded-2xl border border-[#e6e1f5] bg-[#f1edff] px-5 py-8 text-center dark:border-violet-900 dark:bg-[#28213e] sm:px-8">
      <div aria-hidden="true" className="mx-auto flex size-10 items-center justify-center rounded-xl bg-white text-[#6650df] shadow-sm dark:bg-neutral-900 dark:text-violet-200">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>
      </div>
      <h3 className="mt-3 text-lg font-bold text-brand-deep-navy dark:text-neutral-100">Your next class starts here.</h3>
      <p className="mt-1 text-sm text-brand-muted dark:text-neutral-300">You don’t have any upcoming classes yet.</p>
      <Link href="/student/lessons/booking" className={primaryAction + " mt-4"}>Find an available time</Link>
    </section>
  );
}

function NextClassCard({ booking, teacherName, timeZone }: { booking: Booking; teacherName: string | null; timeZone: string | null }) {
  const schedule = formatStudentClassSchedule(booking.lesson, timeZone);
  return (
    <section aria-labelledby="next-class-heading" className="rounded-2xl border border-[#e6e1f5] bg-[#f1edff] p-4 dark:border-violet-900 dark:bg-[#28213e] sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wide text-[#6650df] dark:text-violet-200">Next live class</p>
        <StudentStatus tone="green">Confirmed</StudentStatus>
      </div>
      <div className="mt-2">
        <h3 id="next-class-heading" className="text-xl font-bold text-brand-deep-navy dark:text-neutral-100">{booking.lesson.title}</h3>
        <p className="mt-1 text-xs text-brand-muted dark:text-neutral-300">Individual lesson{teacherName ? " · " + teacherName : ""}</p>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-brand-muted dark:text-neutral-300">
        <span>{schedule.date}</span><span>{schedule.startTime} – {schedule.endTime}</span><span>{schedule.zoneLabel}</span>
      </div>
      <div className="mt-4">
        <StudentMeetingAccess lessonId={booking.lesson.id} />
        <AbsenceReviewLink lessonId={booking.lesson.id} status={booking.absenceReviewStatus}/>
      </div>
      <div className="mt-2 text-right"><Link href={`/student/lessons/${booking.lesson.id}`} className={secondaryAction}>Class details <span aria-hidden="true">›</span></Link></div>
    </section>
  );
}

function UpcomingList({ bookings, timeZone }: { bookings: Booking[]; timeZone: string | null }) {
  if (bookings.length === 0) {
    return <div className={studentCard}><p className="text-sm text-brand-muted dark:text-neutral-400">Your scheduled classes will appear here.</p></div>;
  }
  return <ul className="space-y-2">{bookings.map((booking) => (
    <li key={booking.id} className={studentCard + " flex flex-wrap items-center gap-3"}>
      <div aria-hidden="true" className="flex size-11 shrink-0 flex-col items-center justify-center rounded-lg bg-[#f5f4fa] text-brand-deep-navy dark:bg-neutral-800 dark:text-neutral-100">
        <span className="text-[10px] font-semibold uppercase">{new Intl.DateTimeFormat("en", {month:"short",timeZone:resolveStudentClassTimeZone(booking.lesson.timeZone,timeZone).timeZone}).format(new Date(booking.lesson.startsAt))}</span>
        <span className="text-lg font-bold leading-tight">{new Intl.DateTimeFormat("en", {day:"numeric",timeZone:resolveStudentClassTimeZone(booking.lesson.timeZone,timeZone).timeZone}).format(new Date(booking.lesson.startsAt))}</span>
      </div>
      <div className="min-w-0 flex-1">
        <h4 className="break-words text-sm font-bold text-brand-deep-navy dark:text-neutral-100">{booking.lesson.title}</h4>
        <ClassSchedule booking={booking} timeZone={timeZone}/>
        <AbsenceReviewLink lessonId={booking.lesson.id} status={booking.absenceReviewStatus}/>
      </div>
      <div className="flex items-center gap-2"><BookingStatus booking={booking}/><Link href={`/student/lessons/${booking.lesson.id}`} className={secondaryAction}>Details</Link></div>
    </li>
  ))}</ul>;
}

function ActivityMetrics({ completed }: { completed: Booking[] }) {
  const attended = completed.filter((booking) => booking.attendanceStatus === "ATTENDED").length;
  const missed = completed.filter((booking) => booking.attendanceStatus === "MISSED").length;
  const excused = completed.filter((booking) => booking.attendanceStatus === "EXCUSED_ABSENCE").length;
  const unrecorded = completed.filter((booking) => booking.attendanceStatus === "NOT_RECORDED").length;
  const metrics = [{label:"Classes held",value:completed.length,tone:"default"},{label:"Attended",value:attended,tone:"green"},{label:"Missed",value:missed,tone:"default"},{label:"Excused absences",value:excused,tone:"default"}] as const;
  return <div className="space-y-2"><dl className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">{metrics.map((metric) => (
    <div key={metric.label} className={studentCard + " min-w-0 px-3 py-3 text-center sm:px-4"}>
      <dd className={"text-2xl font-bold tabular-nums " + (metric.tone === "green" ? "text-[#28734f] dark:text-emerald-300" : "text-brand-deep-navy dark:text-neutral-100")}>{metric.value}</dd>
      <dt className="mt-1 break-words text-[11px] leading-4 text-brand-muted dark:text-neutral-400 sm:text-xs">{metric.label}</dt>
    </div>
  ))}</dl>{unrecorded > 0 && <p className="text-xs text-brand-muted dark:text-neutral-400">Attendance not recorded: {unrecorded}</p>}</div>;
}

function ClassHistory({ bookings, timeZone }: { bookings: Booking[]; timeZone: string | null }) {
  if (bookings.length === 0) {
    return <div className={studentCard}><p className="text-sm text-brand-muted dark:text-neutral-400">Past classes, materials and feedback will appear here.</p></div>;
  }
  return <ul className="space-y-2">{bookings.map((booking) => (
    <li key={booking.id} className={studentCard + " flex flex-wrap items-center justify-between gap-3"}>
      <div className="min-w-0 flex-1">
        <h4 className="break-words text-sm font-bold text-brand-deep-navy dark:text-neutral-100">{booking.lesson.title}</h4>
        <ClassSchedule booking={booking} timeZone={timeZone}/>
        <AbsenceReviewLink lessonId={booking.lesson.id} status={booking.absenceReviewStatus}/>
        {booking.status === "CONFIRMED" && <p className="mt-1 text-xs text-brand-muted dark:text-neutral-400">Attendance: {getAttendanceLabel(booking.attendanceStatus)}</p>}
      </div>
      <div className="flex items-center gap-2"><BookingStatus booking={booking}/><Link href={`/student/lessons/${booking.lesson.id}`} className={secondaryAction}>View details <span aria-hidden="true">›</span></Link></div>
    </li>
  ))}</ul>;
}

export function MyClassesDashboard({ studentName, teacherName, timeZone, nextClass, upcomingBookings, completedBookings, historicalBookings }: Props) {
  const displayName = studentName.trim().split(/\s+/)[0] || "there";
  return (
    <main className="mx-auto min-w-0 max-w-5xl space-y-5 sm:space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-brand-deep-navy dark:text-neutral-100 sm:text-[30px]">My Classes</h1>
          <p className="text-sm text-brand-muted dark:text-neutral-400">Make time for meaningful connections, {displayName}.</p>
        </div>
        <Link href="/student/lessons/booking" className={primaryAction + " w-full sm:w-auto"}>+ Book a class</Link>
      </header>

      {nextClass ? <NextClassCard booking={nextClass} teacherName={teacherName} timeZone={timeZone}/> : <EmptyNextClass/>}

      <section aria-labelledby="upcoming-heading" className="space-y-3">
        <h2 id="upcoming-heading" className="text-base font-bold text-brand-deep-navy dark:text-neutral-100">Upcoming Classes</h2>
        <UpcomingList bookings={upcomingBookings} timeZone={timeZone}/>
      </section>

      <section aria-labelledby="activity-heading" className="space-y-3">
        <h2 id="activity-heading" className="text-base font-bold text-brand-deep-navy dark:text-neutral-100">Your Class Activity</h2>
        <ActivityMetrics completed={completedBookings}/>
      </section>

      <section aria-labelledby="history-heading" className="space-y-3">
        <h2 id="history-heading" className="text-base font-bold text-brand-deep-navy dark:text-neutral-100">Class History</h2>
        <ClassHistory bookings={historicalBookings} timeZone={timeZone}/>
      </section>
    </main>
  );
}
