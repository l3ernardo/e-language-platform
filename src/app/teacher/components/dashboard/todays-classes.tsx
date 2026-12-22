import Link from "next/link";

import type {
  DashboardClass,
} from "@/lib/dashboard/todays-classes-query";

type TodaysClassesProps = {
  classes: DashboardClass[];
  timeZone: string | null;
};

function formatClassTime(
  value: string,
  timeZone: string,
): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value));
}

export function TodaysClasses({
  classes,
  timeZone,
}: TodaysClassesProps) {
  return (
    <section
      aria-labelledby="todays-classes-heading"
      className="min-w-0 rounded-xl border border-brand-border bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="todays-classes-heading"
          className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100"
        >
          Today&apos;s classes
        </h2>

        <Link
          href="/teacher/calendar"
          className="text-sm font-medium text-brand-deep-navy underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100"
        >
          View calendar →
        </Link>
      </div>

      {!timeZone ? (
        <div className="mt-6 space-y-3">
          <p className="text-sm text-brand-muted dark:text-neutral-400">
            Configure your time zone to see
            today&apos;s classes.
          </p>

          <Link
            href="/teacher/calendar/availability"
            className="text-sm font-medium text-brand-deep-navy underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100"
          >
            Configure availability
          </Link>
        </div>
      ) : classes.length === 0 ? (
        <p className="mt-6 text-sm text-brand-muted dark:text-neutral-400">
          No classes scheduled for today
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-brand-border dark:divide-neutral-800">
          {classes.map((lesson) => (
            <li
              key={lesson.id}
              className="flex flex-wrap items-center gap-4 py-4"
            >
              <div className="shrink-0 rounded-lg bg-brand-surface px-3 py-2 text-sm font-semibold tabular-nums text-brand-deep-navy dark:bg-neutral-800 dark:text-neutral-100">
                {formatClassTime(
                  lesson.startsAt,
                  timeZone,
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <Link
                  href={lesson.href}
                  className="break-words text-sm font-semibold text-brand-deep-navy hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100"
                >
                  {lesson.title}
                </Link>

                <p className="text-xs text-brand-muted dark:text-neutral-400">
                  {lesson.kind === "GROUP"
                    ? "Group class"
                    : "Individual class"}
                  {" · "}
                  {lesson.duration} min
                </p>

                {lesson.studentNames.length > 0 && (
                  <p className="break-words text-xs text-brand-muted dark:text-neutral-400">
                    {lesson.studentNames.join(", ")}
                  </p>
                )}

                {lesson.status === "COMPLETED" && (
                  <p className="text-xs font-medium text-green-700 dark:text-green-300">
                    Completed
                  </p>
                )}
              </div>

              {lesson.meetingUrl && (
                <a
                  href={lesson.meetingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Join Meet for ${lesson.title} (opens in a new tab)`}
                  className="shrink-0 rounded-md border border-brand-deep-navy px-3 py-2 text-xs font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
                >
                  Join Meet
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}