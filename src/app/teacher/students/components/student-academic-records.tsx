import Link from "next/link";
import { summarizeLearningRecords } from "@/lib/assignments/summarize-learning-records";

import type {
  ManagedStudent,
} from "@/lib/students/student-management";

import type {
  TeacherAssignmentDto,
} from "@/modules/assignments/application/dto/assignment-dto";

import type {
  StudentClassesResult,
} from "@/lib/students/student-classes-service";

import type {
  StudentStatusHistoryEntry,
} from "@/lib/students/student-status-service";

import {
  StudentStatusHistory,
} from "./student-status-history";

const cardClass =
  "min-w-0 space-y-4 rounded-lg border " +
  "border-neutral-200 p-5 dark:border-neutral-800";

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(value);
}

export function StudentAcademicRecords({
  student,
  assignments,
  classes,
  history,
}: {
  student: ManagedStudent;

  assignments:
    readonly TeacherAssignmentDto[] | null;

  classes: StudentClassesResult | null;

  history:
    readonly StudentStatusHistoryEntry[];
}) {
  const basePath =
    `/teacher/students/${encodeURIComponent(student.id)}`;

  const learning = assignments === null ? null : summarizeLearningRecords(assignments);
  const completedAssignments = learning?.completed ?? null;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="text-lg font-semibold">
          Academic Records
        </h2>

        <p className="text-sm text-neutral-500">
          Registered academic information and
          recorded learning history.
        </p>
      </header>

      <section className={cardClass}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold">
            Current academic information
          </h3>

          <Link
            href={`${basePath}?tab=details#academic-fields-heading`}
            className="text-sm font-medium underline"
          >
            Edit academic information
          </Link>
        </div>

        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-neutral-500">
              Learning language
            </dt>

            <dd className="mt-1 font-medium">
              {student.learningLanguage ||
                "Not recorded"}
            </dd>
          </div>

          <div>
            <dt className="text-neutral-500">
              Registered proficiency level
            </dt>

            <dd className="mt-1 font-medium">
              {student.proficiencyLevel ||
                "Not recorded"}
            </dd>
          </div>

          <div>
            <dt className="text-neutral-500">
              Registered since
            </dt>

            <dd className="mt-1">
              {formatDate(student.createdAt)}
            </dd>
          </div>
        </dl>

        <div className="space-y-2 border-t border-neutral-200 pt-4 dark:border-neutral-800">
          <h4 className="text-sm font-medium">
            Learning goals
          </h4>

          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
            {student.learningGoals ||
              "No learning goals recorded yet."}
          </p>
        </div>

        <p className="text-xs text-neutral-500">
          The registered level is a teacher-entered
          profile value, not a verified assessment
          result.
        </p>
      </section>

      <section className={cardClass}>
        <h3 className="font-semibold">Learning progress</h3>
        {learning === null ? (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">Unable to load learning records.</p>
        ) : (
          <>
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                ["To do", learning.toDo],
                ["In progress", learning.inProgress],
                ["Completed (active)", learning.completedActive],
                ["Revoked", learning.revoked],
              ].map(([label, value]) => (
                <div key={label} className="rounded-md border border-neutral-200 p-3 dark:border-neutral-800">
                  <dt className="text-xs text-neutral-500">{label}</dt>
                  <dd className="mt-1 text-2xl font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="text-xs text-neutral-500">Progress is based on recorded resource completions, not a proficiency assessment. Historical completions remain available after revocation.</p>
          </>
        )}
        <Link href={`${basePath}?tab=progress`} className="text-sm font-medium underline">View assigned learning</Link>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className={cardClass}>
          <h3 className="font-semibold">
            Completed learning assignments
          </h3>

          {completedAssignments === null ? (
            <p
              role="alert"
              className="text-sm text-red-600 dark:text-red-400"
            >
              Unable to load learning records.
            </p>
          ) : (
            <>
              <p className="text-3xl font-semibold">
                {completedAssignments.length}
              </p>

              {completedAssignments.length === 0 ? (
                <p className="text-sm text-neutral-500">
                  No completed assignments
                  recorded yet.
                </p>
              ) : (
                <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
                  {completedAssignments
                    .slice(0, 5)
                    .map((assignment) => (
                      <li
                        key={assignment.id}
                        className="space-y-1 py-3"
                      >
                        <Link
                          href={`${basePath}/assignments/${encodeURIComponent(assignment.id)}`}
                          className="break-words text-sm font-medium hover:underline"
                        >
                          {assignment.capsuleTitle}
                        </Link>

                        <p className="text-xs text-neutral-500">
                          Version {assignment.capsuleVersionNumber} · {assignment.progress.completedAt
                            ? formatDate(
                                assignment.progress
                                  .completedAt,
                              )
                            : "Completion date not recorded"}

                          {assignment.status ===
                            "REVOKED" &&
                            " · Revoked assignment"}
                        </p>
                      </li>
                    ))}
                </ul>
              )}

              <Link
                href={`${basePath}?tab=progress`}
                className="text-sm font-medium underline"
              >
                View learning history
              </Link>
            </>
          )}
        </section>

        <section className={cardClass}>
          <h3 className="font-semibold">
            Completed classes
          </h3>

          {classes === null ? (
            <p
              role="alert"
              className="text-sm text-red-600 dark:text-red-400"
            >
              Unable to load class records.
            </p>
          ) : (
            <>
              <p className="text-3xl font-semibold">
                {classes.counts.completed}
              </p>

              <p className="text-sm text-neutral-500">
                Classes recorded as completed
                with confirmed bookings.
              </p>

              <Link
                href={`${basePath}?tab=classes`}
                className="text-sm font-medium underline"
              >
                View class history
              </Link>
            </>
          )}
        </section>
      </div>

      <section className={cardClass}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 className="font-semibold">
              Assessments and feedback
            </h3>
            <p className="text-sm text-neutral-500">
              Review published class feedback and teacher assessment status.
            </p>
          </div>
          <Link
            href={`${basePath}?tab=assessments`}
            className="text-sm font-medium underline"
          >
            View assessments
          </Link>
        </div>
      </section>

      <StudentStatusHistory
        entries={[...history]}
      />
    </div>
  );
}