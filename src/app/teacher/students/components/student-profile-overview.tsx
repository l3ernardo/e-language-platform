import Link from "next/link";

import type { getStudent } from "@/lib/students/student-management";
import type { StudentClassesResult } from "@/lib/students/student-classes-service";
import type { StudentTeacherNoteEntry } from "@/lib/students/student-notes-service";
import type { TeacherAssignmentDto } from "@/modules/assignments/application/dto/assignment-dto";

import { StudentLearningEditor } from "./student-learning-editor";

type Student = NonNullable<Awaited<ReturnType<typeof getStudent>>>;

const cardClass = "min-w-0 space-y-3 rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900";

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" }).format(value);
}

function isOverdue(assignment: TeacherAssignmentDto, today: string) {
  return assignment.status === "ACTIVE" &&
    assignment.dueDate !== null &&
    assignment.progress.state !== "COMPLETED" &&
    assignment.dueDate.toISOString().slice(0, 10) < today;
}

export function StudentProfileOverview({ student, assignments, classes, notes }: {
  student: Student;
  assignments: readonly TeacherAssignmentDto[] | null;
  classes: StudentClassesResult | null;
  notes: readonly StudentTeacherNoteEntry[] | null;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const overdue = assignments?.filter(item => isOverdue(item, today)) ?? [];
  const latestNote = notes?.[0] ?? null;
  const basePath = `/teacher/students/${encodeURIComponent(student.id)}`;
  const metrics = [
    { label: "Classes completed", value: classes ? String(classes.counts.completed) : "—", detail: classes ? undefined : "Unable to load" },
    { label: "Upcoming classes", value: classes ? String(classes.counts.upcoming) : "—", detail: classes ? undefined : "Unable to load" },
    { label: "Attendance", value: "—", detail: "Not available yet" },
  ];

  return (
    <div className="space-y-5">
      <StudentLearningEditor key={`${student.id}:current-focus`} studentId={student.id} field="currentFocus" value={student.currentFocus} variant="banner" />

      <dl className="grid gap-3 @min-[36rem]:grid-cols-3">
        {metrics.map(metric => (
          <div key={metric.label} className="rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <dt className="text-sm text-brand-muted dark:text-neutral-400">{metric.label}</dt>
            <dd className="mt-2 text-3xl font-bold tracking-tight tabular-nums text-brand-deep-navy dark:text-neutral-100">{metric.value}</dd>
            {metric.detail && <p className="mt-1 text-xs text-brand-muted dark:text-neutral-400">{metric.detail}</p>}
          </div>
        ))}
      </dl>

      <section className={cardClass}>
        <h2 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">Needs your attention</h2>
        {assignments === null ? (
          <p role="alert" className="rounded-lg border border-neutral-200 p-4 text-sm text-red-700 dark:border-neutral-800 dark:text-red-300">Unable to load assignment follow-up information.</p>
        ) : overdue.length ? (
          <ul className="divide-y divide-brand-border rounded-xl border border-brand-border bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
            {overdue.map(item => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="break-words text-sm font-medium text-brand-deep-navy dark:text-neutral-100">{item.capsuleTitle}</p>
                  <p className="text-xs text-brand-muted dark:text-neutral-400">{item.progress.completionPercentage}% complete · Due {formatDate(item.dueDate!)}</p>
                </div>
                <Link href={`${basePath}/assignments/${encodeURIComponent(item.id)}`} className="text-sm font-medium text-brand-deep-navy underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100">Review assignment</Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-xl border border-dashed border-brand-border bg-brand-surface p-4 text-sm text-brand-muted dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400">No overdue learning assignments.</p>
        )}
        <p className="text-xs text-brand-muted dark:text-neutral-400">This list shows overdue, incomplete learning assignments only. It is not an overall learning-performance indicator.</p>
      </section>

      <div className="grid min-w-0 items-start gap-4 @min-[48rem]:grid-cols-2">
        <section className={cardClass}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">Upcoming assessments</h2>
            <Link href={`${basePath}?tab=assessments`} className="text-sm font-medium text-brand-deep-navy underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100">View assessments</Link>
          </div>
          <p className="text-sm text-brand-muted dark:text-neutral-400">Assessment scheduling is not available yet. Upcoming assessments will appear here when that capability is introduced.</p>
        </section>

        <section className={cardClass}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">Teacher’s latest note</h2>
            <Link href={`${basePath}?tab=notes`} className="text-sm font-medium text-brand-deep-navy underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100">View notes</Link>
          </div>
          {notes === null ? (
            <p role="alert" className="text-sm text-red-700 dark:text-red-300">Unable to load teacher notes.</p>
          ) : latestNote ? (
            <>
              <p className="whitespace-pre-wrap break-words text-sm text-brand-text dark:text-neutral-200">{latestNote.content}</p>
              <p className="text-xs text-brand-muted dark:text-neutral-400">{latestNote.author.name} · {formatDate(latestNote.updatedAt)}</p>
            </>
          ) : (
            <p className="text-sm text-brand-muted dark:text-neutral-400">No teacher notes recorded yet.</p>
          )}
          <p className="text-xs text-brand-muted dark:text-neutral-400">Private to the teacher; not visible to the student.</p>
        </section>

      </div>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-brand-border pt-3 text-xs text-brand-muted dark:border-neutral-800 dark:text-neutral-400">
        <span>2WE Hub · Student record</span>
        <span>Last updated: {formatDate(student.updatedAt)}</span>
      </footer>
    </div>
  );
}
