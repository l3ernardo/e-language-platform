
import type {
  StudentStatusHistoryEntry,
} from "@/lib/students/student-status-service";

import {
  STATUS_LABELS,
  STATUS_REASON_LABELS,
  type AcademicStatus,
} from "@/lib/students/student-status-domain";

type StudentStatusHistoryProps = {
  entries: StudentStatusHistoryEntry[];
};

const statusClasses: Record<AcademicStatus, string> = {
  ACTIVE:
    "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",

  INACTIVE:
    "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",

  ARCHIVED:
    "bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
};

function StatusLabel({
  status,
}: {
  status: AcademicStatus;
}) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusClasses[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(date);
}

export function StudentStatusHistory({
  entries,
}: StudentStatusHistoryProps) {
  return (
    <section
      aria-labelledby="academic-history-heading"
      className="space-y-5 rounded-xl border border-brand-border bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="space-y-1">
        <h2
          id="academic-history-heading"
          className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100"
        >
          Academic status history
        </h2>

        <p className="text-sm text-brand-muted dark:text-neutral-400">
          A chronological record of registration
          and academic status changes.
        </p>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-brand-border bg-brand-surface p-5 dark:border-neutral-700 dark:bg-neutral-900">
          <p className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
            No recorded status changes
          </p>

          <p className="mt-1 text-sm text-brand-muted dark:text-neutral-400">
            Academic status changes will appear
            here as they are recorded. Historical
            changes made before status tracking
            was introduced are not available.
          </p>
        </div>
      ) : (
        <>
          <p className="text-xs text-brand-muted dark:text-neutral-400">
            {entries.length}{" "}
            {entries.length === 1
              ? "record"
              : "records"}
            {" · Most recent first · Times in UTC"}
          </p>

          <ol className="space-y-5 border-l border-brand-border pl-5 dark:border-neutral-700">
            {entries.map((entry) => (
              <li
                key={entry.id}
                className="relative space-y-3 pb-2"
              >
                <span
                  aria-hidden="true"
                  className="absolute -left-[25px] top-2 h-2.5 w-2.5 rounded-full border-2 border-white bg-brand-violet dark:border-neutral-900"
                />

                <div className="space-y-2">
                  {entry.previousStatus === null ? (
                    <>
                      <p className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
                        Student registered
                      </p>

                      <StatusLabel
                        status={entry.newStatus}
                      />
                    </>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusLabel
                        status={entry.previousStatus}
                      />

                      <span
                        aria-hidden="true"
                        className="text-brand-muted dark:text-neutral-400"
                      >
                        →
                      </span>

                      <span className="sr-only">
                        changed to
                      </span>

                      <StatusLabel
                        status={entry.newStatus}
                      />
                    </div>
                  )}

                  <p className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
                    {entry.reason
                      ? STATUS_REASON_LABELS[
                          entry.reason
                        ]
                      : "Reason not recorded"}
                  </p>
                </div>

                <div className="space-y-1 text-xs text-brand-muted dark:text-neutral-400">
                  <p>
                    <time
                      dateTime={
                        entry.changedAt.toISOString()
                      }
                    >
                      {formatDateTime(
                        entry.changedAt,
                      )}
                      {" UTC"}
                    </time>
                  </p>

                  <p>
                    Recorded by{" "}
                    <span className="font-medium text-brand-deep-navy dark:text-neutral-100">
                      {entry.changedBy.name}
                    </span>
                  </p>
                </div>

                {entry.expectedReturnDate && (
                  <div className="rounded-md bg-brand-surface p-3 text-sm text-brand-text dark:bg-neutral-800 dark:text-neutral-200">
                    <p className="text-xs font-medium text-brand-muted dark:text-neutral-400">
                      Expected return date
                    </p>

                    <time
                      dateTime={
                        entry.expectedReturnDate
                          .toISOString()
                          .slice(0, 10)
                      }
                    >
                      {formatDate(
                        entry.expectedReturnDate,
                      )}
                    </time>
                  </div>
                )}

                {entry.observation && (
                  <div className="rounded-md bg-brand-surface p-3 dark:bg-neutral-800">
                    <p className="text-xs font-medium text-brand-muted dark:text-neutral-400">
                      Observation
                    </p>

                    <p className="mt-1 whitespace-pre-wrap break-words text-sm text-brand-text dark:text-neutral-200">
                      {entry.observation}
                    </p>
                  </div>
                )}
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
