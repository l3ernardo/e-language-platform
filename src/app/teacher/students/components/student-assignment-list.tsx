import Link from "next/link";

import type {
  TeacherAssignmentDto,
} from "@/modules/assignments/application/dto/assignment-dto";

import {
  LEARNING_CYCLE_STAGE_LABELS,
} from "@/lib/content/content-catalog";

const progressLabels = {
  NOT_STARTED: "Not started",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
} as const;

export function StudentAssignmentList({
  studentId,
  assignments,
}: {
  studentId: string;
  assignments:
    readonly TeacherAssignmentDto[];
}) {
  if (assignments.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-brand-border bg-brand-surface p-5 text-sm text-brand-muted dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400">
        No Learning Capsule assignments have been created for this student.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {assignments.map((assignment) => {
        const percentage = Math.min(
          100,
          Math.max(0, assignment.progress.completionPercentage),
        );

        return (
          <li
            key={assignment.id}
            className="rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <h3 className="break-words font-semibold text-brand-deep-navy dark:text-neutral-100">
                  {assignment.capsuleTitle}
                </h3>
                <p className="text-xs text-brand-muted dark:text-neutral-400">
                  Pinned version {assignment.capsuleVersionNumber}
                </p>
              </div>

              <span
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  assignment.status === "ACTIVE"
                    ? "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300"
                    : "bg-brand-surface text-brand-muted dark:bg-neutral-800 dark:text-neutral-300"
                }`}
              >
                {assignment.status === "ACTIVE" ? "Active" : "Revoked"}
              </span>
            </div>

            <div className="mt-4 flex items-center gap-3">
              <div
                role="progressbar"
                aria-label={`${assignment.capsuleTitle} completion`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percentage}
                className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-brand-border dark:bg-neutral-700"
              >
                <div
                  className="h-full rounded-full bg-brand-violet"
                  style={{ width: `${percentage}%` }}
                />
              </div>
              <p className="shrink-0 text-right text-sm tabular-nums">
                <span className="font-semibold">{percentage}%</span>
                <span className="text-brand-muted dark:text-neutral-400">
                  {" "}· {assignment.progress.completedResourceCount}/
                  {assignment.progress.requiredResourceCount}
                </span>
              </p>
            </div>

            <p className="mt-2 text-xs text-brand-muted dark:text-neutral-400">
              {progressLabels[assignment.progress.state]}
            </p>

            {assignment.learningCycleStages.length > 0 && (
              <p className="mt-3 text-xs text-brand-muted dark:text-neutral-400">
                Learning Cycle:{" "}
                {assignment.learningCycleStages
                  .map((stage) => LEARNING_CYCLE_STAGE_LABELS[stage])
                  .join(", ")}
              </p>
            )}

            <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <p>
                <span className="text-brand-muted dark:text-neutral-400">Assigned:</span>{" "}
                {assignment.assignedAt.toLocaleDateString("en-GB", {
                  timeZone: "UTC",
                })}
              </p>
              <p>
                <span className="text-brand-muted dark:text-neutral-400">Due:</span>{" "}
                {assignment.dueDate
                  ? assignment.dueDate.toLocaleDateString("en-GB", {
                      timeZone: "UTC",
                    })
                  : "No due date"}
              </p>
            </div>

            <Link
              href={`/teacher/students/${encodeURIComponent(studentId)}/assignments/${encodeURIComponent(assignment.id)}`}
              className="mt-4 inline-flex min-h-10 items-center justify-center rounded-lg border border-brand-border px-3 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
            >
              View assignment
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
