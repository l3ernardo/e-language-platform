import Link from "next/link";
import { getStudentClassAssessments } from "@/lib/booking/teacher-class-assessment-service";

type Entries = NonNullable<Awaited<ReturnType<typeof getStudentClassAssessments>>>;

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(value);
}

export function StudentClassAssessments({ entries }: { entries: Entries }) {
  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">Class Feedback</h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Review and publish feedback from completed individual lessons.
          </p>
        </div>

        {entries.length === 0 ? (
          <p className="rounded-lg border border-dashed border-neutral-300 p-5 text-sm text-neutral-500 dark:border-neutral-700">
            No completed individual lessons are available for feedback yet.
          </p>
        ) : (
          <ul className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
            {entries.map((entry) => {
              const status = !entry.assessment
                ? "Not started"
                : entry.assessment.publishedAt
                  ? "Published"
                  : "Ready for review";

              return (
                <li key={entry.bookingId} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0 space-y-1">
                    <h3 className="font-medium">{entry.lesson.title}</h3>
                    <p className="text-sm text-neutral-500">
                      {formatDate(entry.lesson.startsAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      status === "Published"
                        ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300"
                        : "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                    }`}>
                      {status}
                    </span>
                    <Link
                      href={`/teacher/class-assessments/${entry.bookingId}`}
                      className="inline-flex min-h-9 items-center rounded-md border border-neutral-300 px-3 text-sm font-medium hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-800"
                    >
                      {entry.assessment ? "Review feedback" : "Create feedback"}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="space-y-3 border-t border-neutral-200 pt-6 dark:border-neutral-800">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">Learning Snapshots</h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Learning Snapshots are part of a product capability currently in development.
          </p>
        </div>
        <div className="rounded-lg border border-dashed border-neutral-300 p-5 dark:border-neutral-700">
          <p className="text-sm font-medium">Coming soon</p>
          <p className="mt-1 text-sm text-neutral-500">
            Snapshot creation and reporting will become available when the product workflow is ready.
          </p>
        </div>
      </section>

      <section className="space-y-3 border-t border-neutral-200 pt-6 dark:border-neutral-800">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">Course Assessments &amp; Reports</h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Formal course assessment workflows are not available yet.
          </p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {["Progress Assessment", "Progress Review", "Final Assessment", "Learning Report"].map((item) => (
            <li key={item} className="rounded-lg border border-neutral-200 p-4 text-sm text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
              {item} <span className="ml-2 text-xs text-neutral-500">Coming soon</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
