import Link from "next/link";

import type {
  StudentClassEntry,
  StudentClassesResult,
} from "@/lib/students/student-classes-service";

const cardClass =
  "min-w-0 space-y-4 rounded-lg border " +
  "border-neutral-200 p-5 dark:border-neutral-800";

const linkClass =
  "inline-flex min-h-10 items-center justify-center " +
  "rounded-md border border-neutral-300 px-4 py-2 " +
  "text-sm font-medium hover:bg-neutral-100 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 " +
  "dark:border-neutral-700 dark:hover:bg-neutral-800";

const lessonStatusLabels = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
} as const;

const bookingStatusLabels = {
  REQUESTED: "Awaiting confirmation",
  CONFIRMED: "Confirmed",
  DECLINED: "Declined",
  CANCELLED: "Cancelled",
} as const;

function formatDateTime(
  value: Date,
  timeZone: string,
) {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone,
    }).format(value);
  } catch {
    return value.toISOString();
  }
}

function ClassStatus({
  item,
}: {
  item: StudentClassEntry;
}) {
  const cancelled =
    item.status === "CANCELLED" ||
    item.bookingStatus === "CANCELLED";

  const completed =
    item.status === "COMPLETED" &&
    item.bookingStatus === "CONFIRMED";

  const label = cancelled
    ? "Cancelled"
    : completed
      ? "Completed"
      : bookingStatusLabels[
          item.bookingStatus
        ];

  const styles = cancelled
    ? "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300"
    : completed
      ? "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300"
      : item.bookingStatus === "REQUESTED"
        ? "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
        : "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300";

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${styles}`}
    >
      {label}
    </span>
  );
}

function ClassList({
  classes,
  emptyMessage,
}: {
  classes: readonly StudentClassEntry[];
  emptyMessage: string;
}) {
  if (classes.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-neutral-300 p-4 text-sm text-neutral-500 dark:border-neutral-700">
        {emptyMessage}
      </p>
    );
  }

  return (
    <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
      {classes.map((item) => (
        <li
          key={item.id}
          className="space-y-3 py-4 first:pt-0 last:pb-0"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <h3 className="break-words text-sm font-semibold">
                {item.title}
              </h3>

              <p className="text-xs text-neutral-500">
                {item.kind === "GROUP"
                  ? "Group class"
                  : "Individual class"}
              </p>
            </div>

            <ClassStatus item={item} />
          </div>

          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-neutral-500">
                Starts
              </dt>

              <dd>
                <time
                  dateTime={
                    item.startsAt.toISOString()
                  }
                >
                  {formatDateTime(
                    item.startsAt,
                    item.timeZone,
                  )}
                </time>
              </dd>
            </div>

            <div>
              <dt className="text-xs text-neutral-500">
                Ends
              </dt>

              <dd>
                <time
                  dateTime={
                    item.endsAt.toISOString()
                  }
                >
                  {formatDateTime(
                    item.endsAt,
                    item.timeZone,
                  )}
                </time>
              </dd>
            </div>

            <div>
              <dt className="text-xs text-neutral-500">
                Duration
              </dt>

              <dd>
                {item.durationMinutes} minutes
              </dd>
            </div>

            <div>
              <dt className="text-xs text-neutral-500">
                Time zone
              </dt>

              <dd className="break-words">
                {item.timeZone}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-neutral-500">
                Class status
              </dt>

              <dd>
                {lessonStatusLabels[item.status]}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-neutral-500">
                Booking status
              </dt>

              <dd>
                {
                  bookingStatusLabels[
                    item.bookingStatus
                  ]
                }
              </dd>
            </div>
          </dl>
        </li>
      ))}
    </ul>
  );
}

export function StudentClassCounters({
  result,
}: {
  result: StudentClassesResult;
}) {
  const metrics = [
    {
      label: "Completed classes",
      value: result.counts.completed,
    },
    {
      label: "Upcoming classes",
      value: result.counts.upcoming,
    },
    {
      label: "Pending bookings",
      value: result.counts.pending,
    },
  ];

  return (
    <dl className="grid gap-3 sm:grid-cols-3">
      {metrics.map((metric) => (
        <div
          key={metric.label}
          className="rounded-lg border border-neutral-200 p-4 dark:border-neutral-800"
        >
          <dt className="text-sm text-neutral-500">
            {metric.label}
          </dt>

          <dd className="mt-2 text-3xl font-semibold tabular-nums">
            {metric.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function StudentClassOverview({
  studentId,
  result,
}: {
  studentId: string;
  result: StudentClassesResult;
}) {
  const classesPath =
    `/teacher/students/${encodeURIComponent(studentId)}?tab=classes`;

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">
          Class overview
        </h2>

        <Link
          href={classesPath}
          className={linkClass}
        >
          View all classes
        </Link>
      </div>

      <StudentClassCounters result={result} />

      <div className="grid gap-4 xl:grid-cols-2">
        <section className={cardClass}>
          <h3 className="font-semibold">
            Upcoming classes
          </h3>

          <ClassList
            classes={result.upcoming.slice(0, 3)}
            emptyMessage="No upcoming confirmed classes."
          />
        </section>

        <section className={cardClass}>
          <h3 className="font-semibold">
            Recent classes
          </h3>

          <ClassList
            classes={result.past.slice(0, 3)}
            emptyMessage="No past classes recorded yet."
          />
        </section>
      </div>
    </section>
  );
}

export function StudentClasses({
  result,
}: {
  result: StudentClassesResult;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">
            Classes
          </h2>

          <p className="text-sm text-neutral-500">
            Scheduled classes and booking history.
          </p>
        </div>

        <Link
          href="/teacher/calendar"
          className={linkClass}
        >
          View calendar
        </Link>
      </div>

      <StudentClassCounters result={result} />

      <section className={cardClass}>
        <h3 className="font-semibold">
          Upcoming confirmed classes
        </h3>

        <ClassList
          classes={result.upcoming}
          emptyMessage="No upcoming confirmed classes."
        />
      </section>

      <section className={cardClass}>
        <h3 className="font-semibold">
          Past classes
        </h3>

        <ClassList
          classes={result.past}
          emptyMessage="No past classes recorded yet."
        />
      </section>

      {result.other.length > 0 && (
        <section className={cardClass}>
          <h3 className="font-semibold">
            Other classes and bookings
          </h3>

          <ClassList
            classes={result.other}
            emptyMessage="No other bookings."
          />
        </section>
      )}

      <p className="text-xs text-neutral-500">
        Completed classes are based on recorded
        class and booking status. These counts
        do not represent verified attendance.
      </p>
    </div>
  );
}