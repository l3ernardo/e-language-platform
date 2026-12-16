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
    <div className="space-y-7">
      <section aria-labelledby="class-feedback-heading" className="space-y-3">
        <h2 id="class-feedback-heading" className="text-lg font-semibold">
          Class Feedback
        </h2>

        {entries.length === 0 ? (
          <p className="rounded-lg border border-dashed border-neutral-300 p-5 text-sm text-neutral-500 dark:border-neutral-700">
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
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-neutral-200 bg-white px-4 py-3 shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
                >
                  <div className="min-w-0 space-y-1">
                    <h3 className="break-words text-sm font-semibold">
                      {entry.lesson.title}
                    </h3>
                    <p className="text-xs text-neutral-500">
                      {formatDate(entry.lesson.startsAt)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusClass}`}>
                      {status}
                    </span>
                    <Link
                      href={`/teacher/class-assessments/${entry.bookingId}`}
                      aria-label={`${entry.assessment ? "Review" : "Create"} feedback for ${entry.lesson.title}`}
                      className="text-sm font-medium text-neutral-700 underline underline-offset-4 hover:text-neutral-950 dark:text-neutral-300 dark:hover:text-white"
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

      <section aria-labelledby="learning-snapshots-heading" className="space-y-3 border-t border-neutral-200 pt-6 dark:border-neutral-800">
        <div className="space-y-1">
          <h2 id="learning-snapshots-heading" className="text-lg font-semibold">
            Learning Snapshots
          </h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            A consolidated view of validated learning evidence across lessons.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-neutral-300 p-4 dark:border-neutral-700">
          <div className="space-y-1">
            <p className="text-sm font-medium">Learning Snapshot</p>
            <p className="text-sm text-neutral-500">
              Snapshot generation and validation are coming soon.
            </p>
          </div>
          <span className="rounded-md bg-neutral-100 px-3 py-2 text-xs font-medium text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
            Coming soon
          </span>
        </div>
      </section>

      <section aria-labelledby="course-assessments-heading" className="space-y-3 border-t border-neutral-200 pt-6 dark:border-neutral-800">
        <div className="space-y-1">
          <h2 id="course-assessments-heading" className="text-lg font-semibold">
            Course Assessments &amp; Reports
          </h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Formal course-level assessments and reports.
          </p>
        </div>

        <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
          {futureReportTypes.map((item) => (
            <li key={item} className="flex items-center justify-between gap-3 py-3 text-sm">
              <span className="font-medium">{item}</span>
              <span className="shrink-0 text-xs text-neutral-500">
                Coming soon
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
