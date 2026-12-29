import type { AvailableStudentLesson, StudentLessonBooking } from "@/lib/booking/student-lesson-queries";
import { formatStudentClassSchedule, resolveStudentClassTimeZone } from "@/lib/students/student-dashboard-presentation";
import { StudentEmpty, StudentLink, StudentSection, StudentStatus, studentCard } from "../components/student-page-ui";
import { RequestBookingButton } from "./booking-controls";

type BookingListProps = {
  title: string;
  description?: string;
  bookings: StudentLessonBooking[];
  emptyMessage: string;
  timeZone: string | null;
  now: Date;
  id?: string;
};

type AvailableLessonsProps = { lessons: AvailableStudentLesson[]; timeZone: string | null };

const bookingStatus = {
  REQUESTED: { label: "Awaiting teacher confirmation", tone: "amber" },
  CONFIRMED: { label: "Confirmed", tone: "green" },
  DECLINED: { label: "Declined", tone: "red" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
} as const;

function LessonIdentity({ lesson, studentTimeZone }: { lesson: StudentLessonBooking["lesson"] | AvailableStudentLesson; studentTimeZone: string | null }) {
  const schedule = formatStudentClassSchedule(lesson, studentTimeZone);
  const { timeZone } = resolveStudentClassTimeZone(lesson.timeZone, studentTimeZone);
  const start = new Date(lesson.startsAt);
  const end = new Date(lesson.endsAt);
  const date = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone }).format(start);
  const duration = (end.getTime() - start.getTime()) / 60_000;
  return (
    <div className="flex min-w-0 flex-1 items-start gap-3">
      <div aria-hidden="true" className="flex w-16 shrink-0 flex-col items-center rounded-lg bg-[#eeebfa] px-2 py-2 text-[#5141a5] dark:bg-[#28213e] dark:text-violet-200">
        <span className="text-xs font-semibold uppercase">{new Intl.DateTimeFormat("en-US", { month: "short", timeZone }).format(start)}</span>
        <span className="text-2xl leading-tight font-bold tabular-nums">{new Intl.DateTimeFormat("en-US", { day: "numeric", timeZone }).format(start)}</span>
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <h4 className="break-words [overflow-wrap:anywhere] text-base font-bold">{lesson.title}</h4>
        <p className="text-xs text-brand-muted dark:text-neutral-400">{date} · {lesson.kind === "INDIVIDUAL" ? "Individual lesson" : "Group lesson"}</p>
        <p className="break-words text-sm font-medium"><time dateTime={lesson.startsAt}>{schedule.startTime}</time> – <time dateTime={lesson.endsAt}>{schedule.endTime}</time></p>
        <p className="text-xs text-brand-muted dark:text-neutral-400">{duration} minutes · {schedule.zoneLabel === "Local time" ? "Local time (" + timeZone + ")" : timeZone}</p>
      </div>
    </div>
  );
}

function LessonDetailsLink({ lessonId, lessonTitle }: { lessonId: string; lessonTitle: string }) {
  return <StudentLink href={`/student/lessons/${lessonId}`} label={`View details for ${lessonTitle}`}>View details</StudentLink>;
}

export function BookingList({ title, description, bookings, emptyMessage, timeZone, now, id }: BookingListProps) {
  return (
    <StudentSection title={title} description={description} id={id}>
      {bookings.length === 0 ? <StudentEmpty title={emptyMessage} /> : (
        <ul className="grid gap-3">
          {bookings.map(booking => {
            const lesson = booking.lesson;
            const isCompleted = booking.status === "CONFIRMED" &&
              (lesson.status === "COMPLETED" || (lesson.status === "PUBLISHED" && Date.parse(lesson.endsAt) <= now.getTime()));
            const status = booking.status === "DECLINED" ? bookingStatus.DECLINED
              : booking.status === "CANCELLED" ? bookingStatus.CANCELLED
              : lesson.status === "CANCELLED" ? { label: "Lesson cancelled", tone: "red" as const }
              : isCompleted ? { label: "Completed", tone: "green" as const }
              : bookingStatus[booking.status];
            return (
              <li key={booking.id} className={studentCard + " flex flex-wrap items-center gap-3"}>
                <div className="min-w-0 flex-1">
                  <LessonIdentity lesson={lesson} studentTimeZone={timeZone} />
                  {isCompleted ? (
                    <p className="mt-2 text-xs text-brand-muted dark:text-neutral-400">
                      Attendance: {booking.attendanceStatus === "ATTENDED" ? "Attended" : booking.attendanceStatus === "MISSED" ? "Missed" : "Not recorded yet"}
                    </p>
                  ) : null}
                </div>
                <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-end">
                  <StudentStatus tone={status.tone}>{status.label}</StudentStatus>
                  <LessonDetailsLink lessonId={lesson.id} lessonTitle={lesson.title} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </StudentSection>
  );
}

export function AvailableLessons({ lessons, timeZone }: AvailableLessonsProps) {
  return (
    <StudentSection title="Published lessons" description="Lessons your teacher has published directly. You can also request a time from the teacher's availability." id="available-lessons">
      {lessons.length === 0 ? <>
          <StudentEmpty title="There are no published lessons at the moment." />
          <StudentLink href="/student/lessons/booking" label="Browse available booking times">Browse available times</StudentLink>
        </> : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {lessons.map(lesson => (
            <li key={lesson.id} className={studentCard + " flex flex-col gap-3"}>
              <LessonIdentity lesson={lesson} studentTimeZone={timeZone} />
              <div className="mt-auto space-y-2 border-t border-brand-border pt-3 dark:border-neutral-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StudentStatus tone="green">Requests open</StudentStatus>
                  <LessonDetailsLink lessonId={lesson.id} lessonTitle={lesson.title} />
                </div>
                {lesson.remainingCapacity > 0 && <RequestBookingButton lessonId={lesson.id} />}
                <p className="text-xs leading-5 text-brand-muted dark:text-neutral-400">Your booking is subject to teacher confirmation.</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </StudentSection>
  );
}
