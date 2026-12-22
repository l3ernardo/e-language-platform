import Link from "next/link";
import type { DashboardClass } from "@/lib/dashboard/todays-classes-query";

type TodaysClassesProps = {
  classes: DashboardClass[];
  timeZone: string | null;
};

function formatClassTime(value: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value));
}

const actionClass = "inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg bg-white px-3 py-2 text-xs font-bold text-brand-deep-navy hover:bg-[#f5f4fa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
const textLinkClass = "inline-flex min-h-9 items-center gap-1 rounded-md text-xs font-bold text-white underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

export function TodaysClasses({ classes, timeZone }: TodaysClassesProps) {
  return (
    <section aria-labelledby="todays-classes-heading" className="flex min-w-0 flex-col gap-3 rounded-xl border border-[#6650df] bg-[#6650df] p-4 text-white sm:p-[18px]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="todays-classes-heading" className="flex items-center gap-2 text-sm font-bold">
          <svg aria-hidden="true" focusable="false" className="size-5 shrink-0" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M7 3v4m10-4v4M3 10h18m-14 4h2m5 0h2m-9 4h2" />
          </svg>
          Today&apos;s classes
        </h2>
        {timeZone && <span className="rounded-full bg-[#4433a5] px-3 py-1 text-xs font-medium">{classes.length} {classes.length === 1 ? "class" : "classes"}</span>}
      </div>
      {!timeZone ? (
        <div className="space-y-1">
          <p className="text-sm leading-6">Configure your time zone to see today&apos;s classes.</p>
          <Link href="/teacher/calendar/availability" className={textLinkClass}>Configure availability <span aria-hidden="true">›</span></Link>
        </div>
      ) : classes.length === 0 ? (
        <p className="py-4 text-sm leading-6">No classes scheduled for today</p>
      ) : (
        <ul className="divide-y divide-white/30">
          {classes.map((lesson) => (
            <li key={lesson.id} className="flex flex-wrap items-center gap-3 py-3">
              <time dateTime={lesson.startsAt} className="shrink-0 rounded-lg bg-[#4433a5] px-3 py-2 text-sm font-bold tabular-nums">
                {formatClassTime(lesson.startsAt, timeZone)}
              </time>
              <div className="min-w-0 flex-1 space-y-1">
                <Link href={lesson.href} className="break-words text-base font-bold leading-snug hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">{lesson.title}</Link>
                <p className="break-words text-xs leading-5">
                  {lesson.studentNames.length > 0 && <>{lesson.studentNames.join(", ")} · </>}
                  {lesson.kind === "GROUP" ? "Group class" : "Individual class"} · {lesson.duration} min
                </p>
                {lesson.status === "COMPLETED" && <span className="inline-block rounded-full bg-[#e3f4e9] px-2 py-0.5 text-xs font-bold text-[#215d43]">Completed</span>}
              </div>
              {lesson.meetingUrl ? (
                <a href={lesson.meetingUrl} target="_blank" rel="noopener noreferrer" aria-label={`Join Meet for ${lesson.title} (opens in a new tab)`} className={actionClass}>Join Meet</a>
              ) : (
                <Link href={lesson.href} aria-label={`View class: ${lesson.title}`} className={actionClass}>View class <span aria-hidden="true">›</span></Link>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-auto"><Link href="/teacher/calendar" className={textLinkClass}>View calendar <span aria-hidden="true">›</span></Link></div>
    </section>
  );
}
