import Link from "next/link";
import { getStudentClassAssessments } from "@/lib/booking/teacher-class-assessment-service";

type Entries = NonNullable<Awaited<ReturnType<typeof getStudentClassAssessments>>>;

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(value);
}

const futureReportTypes = [
  "Progress Assessment",
  "Progress Review",
  "Final Assessment",
  "Learning Report",
] as const;

export function StudentClassAssessments({ entries }: { entries: Entries }) {
  return (
    <div className="space-y-4">
      <section aria-labelledby="class-feedback-heading" className="min-w-0 space-y-3 rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
        <h2 id="class-feedback-heading" className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
          Class Feedback
        </h2>

        {entries.length === 0 ? (
          <p className="rounded-xl border border-dashed border-brand-border bg-brand-surface p-5 text-sm text-brand-muted dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400">
            No completed individual lessons are available for feedback yet.
          </p>
        ) : (
          <ul className="space-y-2">
            {entries.map((entry) => {
              const status = !entry.assessment
                ? "Not started"
                : entry.assessment.publishedAt
                  ? "Published"
                  : "Ready for review";
              const statusClass = status === "Published"
                ? "bg-green-50 text-green-800 dark:bg-green-950 dark:text-green-300"
                : status === "Ready for review"
                  ? "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                  : "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300";

              return (
                <li
                  key={entry.bookingId}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-border bg-white px-4 py-3 shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
                >
                  <div className="min-w-0 space-y-1">
                    <h3 className="break-words text-sm font-semibold text-brand-deep-navy dark:text-neutral-100">
                      {entry.lesson.title}
                    </h3>
                    <p className="text-xs text-brand-muted dark:text-neutral-400">
                      {formatDate(entry.lesson.startsAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusClass}`}>
                      {status}
                    </span>
                    <Link
                      href={`/teacher/class-assessments/${entry.bookingId}`}
                      aria-label={`${entry.assessment ? "Review" : "Create"} feedback for ${entry.lesson.title}`}
                      className="text-sm font-medium text-brand-deep-navy underline underline-offset-4 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100"
                    >
                      {entry.assessment ? "Review" : "Create"}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="learning-snapshots-heading" className="min-w-0 space-y-3 rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="space-y-1">
          <h2 id="learning-snapshots-heading" className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
            Learning Snapshots
          </h2>
          <p className="text-sm text-brand-muted dark:text-neutral-400">
            A consolidated view of validated learning evidence across lessons.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-brand-border bg-brand-surface p-4 dark:border-neutral-700 dark:bg-neutral-900">
          <div className="space-y-1">
            <p className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">Learning Snapshot</p>
            <p className="text-sm text-brand-muted dark:text-neutral-400">
              Snapshot generation and validation are coming soon.
            </p>
          </div>
          <span className="rounded-md bg-neutral-100 px-3 py-2 text-xs font-medium text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
            Coming soon
          </span>
        </div>
      </section>

      <section aria-labelledby="course-assessments-heading" className="min-w-0 space-y-3 rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="space-y-1">
          <h2 id="course-assessments-heading" className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
            Course Assessments &amp; Reports
          </h2>
          <p className="text-sm text-brand-muted dark:text-neutral-400">
            Formal course-level assessments and reports.
          </p>
        </div>

        <ul className="divide-y divide-brand-border dark:divide-neutral-800">
          {futureReportTypes.map((item) => (
            <li key={item} className="flex items-center justify-between gap-3 py-3 text-sm">
              <span className="font-medium text-brand-deep-navy dark:text-neutral-100">{item}</span>
              <span className="shrink-0 text-xs text-brand-muted dark:text-neutral-400">
                Coming soon
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
